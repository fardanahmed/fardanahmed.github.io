---
title: Prevent double booking in PostgreSQL
description: Nine ways to stop two bookings for one room, tried 500 times with ten people at the same moment. Four of them let two people in. The rule to copy.
date: 2027-03-30
project: no-double-booking
---

This rule stops it, whatever the program does:

```sql
        ALTER TABLE bookings ADD CONSTRAINT one_at_a_time
        EXCLUDE USING gist (room WITH =, tstzrange(starts, ends) WITH &&)
```

[ways.py, lines 76 and 77](https://github.com/fardanahmed/no-double-booking/blob/fa47a932e1a9b623bab7a91387d6a73325d22714/ways.py#L76-L77)

It says: no two rows may have the same room and times that overlap. It needs an extension that comes with PostgreSQL, once for each database: `CREATE EXTENSION btree_gist`.

Most programs do something else. They look whether the room is free, and then they save. I wanted to know how often that goes wrong, so I let ten people ask for the same room at the same moment, 500 times, in nine ways.

## What came out

| Way | Two people in one room, of 500 |
|---|---|
| Look first, then save | 497 |
| Both in one statement | 496 |
| Look first, `REPEATABLE READ` | 500 |
| Unique index on the start time | 500 |
| Lock the room, then look | 0 |
| Look first, `SERIALIZABLE` | 0 |
| Unique quarter hours | 0 |
| Exclusion constraint | 0 |
| `WITHOUT OVERLAPS` | 0 |

This is PostgreSQL 19. Version 18 says the same. [The test](https://github.com/fardanahmed/no-double-booking) is public, and you can run it yourself.

Ten people at exactly the same moment is much harder than a normal day. On a normal day you get fewer doubles. You still get them, and they are hard to find, because nothing looks wrong in the code.

## Why looking first goes wrong

```python
    if db.execute(TAKEN, wish).fetchone():
        return False
    db.execute(SAVE, wish)
    return True
```

[ways.py, lines 21 to 24](https://github.com/fardanahmed/no-double-booking/blob/fa47a932e1a9b623bab7a91387d6a73325d22714/ways.py#L21-L24)

Two people ask at the same moment. Both look, and both see a free room, because nobody has saved yet. Then both save. A transaction around it doesn't help: PostgreSQL doesn't show you what somebody else has not finished saving.

A popular answer is to put both steps into one statement:

```sql
        INSERT INTO bookings (room, starts, ends)
        SELECT %(room)s, %(starts)s, %(ends)s
        WHERE NOT EXISTS ({TAKEN})
```

[ways.py, lines 29 to 31](https://github.com/fardanahmed/no-double-booking/blob/fa47a932e1a9b623bab7a91387d6a73325d22714/ways.py#L29-L31)

It looks like one step. Inside it is still a look and then a save, and two of these statements can run side by side. It let two people in 496 times.

`REPEATABLE READ` sounds stricter, and it is, but about something else: you see the same data during your whole transaction. The other person's booking is exactly what you don't see.

A unique index on room and start time stops two bookings that both start at 10:00. It has nothing to say about 10:00 and 10:15.

## Ways that work, with some care

**Lock the room, then look.** `SELECT … FOR UPDATE` on the row of the room makes the second person wait until the first is done. It works as long as every program that saves a booking does it. One import script that forgets, and you are back at the start.

**`SERIALIZABLE`.** PostgreSQL notices that two transactions got in each other's way and stops one of them. Your program has to start that one again. In my test that happened 4,017 times in 500 rounds. Without this loop the person only sees an error.

**Unique quarter hours.** Save one row for each quarter of an hour, with a unique index on room and quarter. That works in any database with unique indexes. It fits when all bookings start on the quarter. My [booking API](https://github.com/fardanahmed/nexushq-backend) does it like this, in MongoDB.

## The rule in the database

The exclusion constraint was as fast as the others: 0.69 milliseconds for one booking with 100,000 in the table, against 0.83 for looking first. The program gets short too. It saves, and counts whether a row went in:

```python
    return db.execute(f'{SAVE} ON CONFLICT DO NOTHING', wish).rowcount == 1
```

[ways.py, line 41](https://github.com/fardanahmed/no-double-booking/blob/fa47a932e1a9b623bab7a91387d6a73325d22714/ways.py#L41)

Zero means that the room is taken. `DO UPDATE` doesn't work with this kind of rule.

Since PostgreSQL 18 there is a shorter way to write it:

```sql
        ALTER TABLE bookings
        ADD COLUMN during tstzrange GENERATED ALWAYS AS (tstzrange(starts, ends)) STORED,
        ADD CONSTRAINT one_at_a_time UNIQUE (room, during WITHOUT OVERLAPS)
```

[ways.py, lines 80 to 82](https://github.com/fardanahmed/no-double-booking/blob/fa47a932e1a9b623bab7a91387d6a73325d22714/ways.py#L80-L82)

It needs the time as one column, and the same extension. I would still take the first one, because it can leave rows out. A cancelled booking should not block the room.

## Cancelled bookings and whole days

My [leave-request service](https://fardanahmed.github.io/projects/spent-once/) has the same problem with days in place of hours. Nobody can have leave twice on one day, but a rejected request must not count:

```sql
        CONSTRAINT "one_leave_a_day" EXCLUDE USING gist (
          "employeeId" WITH =,
          daterange("startDate", "endDate", '[]') WITH &&
        ) WHERE (status <> 'REJECTED')
```

[The table of Spent Once, lines 21 to 24](https://github.com/fardanahmed/spent-once/blob/151034a3bc77ef3b43b30bdc4b6270ffc18fead3/src/migrations/1798156800000-tables.ts#L21-L24)

The `'[]'` is easy to miss. Without it, the end does not belong to the range. That is right for hours: one meeting ends at 11:00 and the next one starts at 11:00. It is wrong for days, where the last day of leave is a day of leave.

## If your table already has doubles

Then PostgreSQL refuses to add the rule. This shows how many rooms have a problem:

```sql
        SELECT count(DISTINCT a.room) FROM bookings a JOIN bookings b
        ON a.room = b.room AND a.ctid < b.ctid AND a.starts < b.ends AND a.ends > b.starts
```

[ways.py, lines 115 and 116](https://github.com/fardanahmed/no-double-booking/blob/fa47a932e1a9b623bab7a91387d6a73325d22714/ways.py#L115-L116)

Take `a.*, b.*` in place of the count and you see the pairs. Somebody has to decide which of the two stays. No rule can do that for you.

## What I didn't test

Program and database ran on one machine at GitHub, so the milliseconds are good for comparing and for nothing else. I didn't try more than one database server, or a connection pool in between.
