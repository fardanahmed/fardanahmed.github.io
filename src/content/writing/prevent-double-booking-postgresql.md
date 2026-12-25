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

[ways.py, lines 77 and 78](https://github.com/fardanahmed/no-double-booking/blob/99bb3223aa16f77a316c98866d4a0ea2cb1fc563/ways.py#L77-L78)

It says: no two rows may have the same room and times that overlap. It needs an extension that comes with PostgreSQL, once for each database: `CREATE EXTENSION btree_gist`. My table looks like this:

```sql
CREATE TABLE bookings (
  room int NOT NULL,
  starts timestamptz NOT NULL,
  ends timestamptz NOT NULL,
  CHECK (starts < ends)
)
```

[ways.py, lines 9 to 14](https://github.com/fardanahmed/no-double-booking/blob/99bb3223aa16f77a316c98866d4a0ea2cb1fc563/ways.py#L9-L14)

The `NOT NULL` matters, because the rule doesn't look at a row without a room. If your times are `timestamp` without a time zone, write `tsrange` in the rule.

Most programs do something else. They check whether the room is free, and then they save. I wanted to know how often that goes wrong, so I let ten people ask for the same room at the same moment, 500 times, in nine ways.

## What came out

| Way | Two people in one room, of 500 |
|---|---|
| Look first, then save | 497 |
| Both in one statement | 480 |
| Look first, `REPEATABLE READ` | 497 |
| Unique index on the start time | 500 |
| Lock the room, then look | 0 |
| Look first, `SERIALIZABLE` | 0 |
| Unique quarter hours | 0 |
| Exclusion constraint | 0 |
| `WITHOUT OVERLAPS` | 0 |

This is PostgreSQL 19. On version 18 the same four let two people in. [The test](https://github.com/fardanahmed/no-double-booking) is public, and you can run it yourself.

Ten people at exactly the same moment is much harder than a normal day, so read nothing into 480 against 500. A normal day brings fewer doubles. The gap is still there, and a double is hard to explain afterwards, because the code looks right.

## Why looking first goes wrong

```python
if db.execute(TAKEN, wish).fetchone():
    return False
db.execute(SAVE, wish)
return True
```

[ways.py, lines 22 to 25](https://github.com/fardanahmed/no-double-booking/blob/99bb3223aa16f77a316c98866d4a0ea2cb1fc563/ways.py#L22-L25)

`TAKEN` asks for a booking that overlaps, and `SAVE` is a plain `INSERT`.

Now two people ask at the same moment. Both look, and both see a free room, because nobody has saved yet. Then both save. A transaction around it doesn't help: PostgreSQL doesn't show you what somebody else has not finished saving.

A popular answer is to put both steps into one statement:

```sql
INSERT INTO bookings (room, starts, ends)
SELECT %(room)s, %(starts)s, %(ends)s
WHERE NOT EXISTS ({TAKEN})
```

[ways.py, lines 30 to 32](https://github.com/fardanahmed/no-double-booking/blob/99bb3223aa16f77a316c98866d4a0ea2cb1fc563/ways.py#L30-L32)

It looks like one step. Inside it is still a look and then a save, and two of these statements can run side by side. It let two people in 480 times.

`REPEATABLE READ` shows you the same data during your whole transaction. The other person's booking is not in it.

A unique index on room and start time stops two bookings that both start at 10:00. It has nothing to say about 10:00 and 10:15.

## Ways that work, with some care

**Lock the room, then look.** `SELECT … FOR UPDATE` on the row of the room makes the second person wait until the first is done. The lock, the look and the save belong in one transaction, at `READ COMMITTED`, which is the default. At `REPEATABLE READ` the second person waits and then still doesn't see the booking. And every program that saves a booking has to do it. One import script that doesn't is enough for a double booking.

**`SERIALIZABLE`.** PostgreSQL notices that two transactions got in each other's way and stops one of them. Your program has to start that one again. In my test that happened 3,354 times in 500 rounds. This too only works when every program that saves a booking uses it.

**Unique quarter hours.** Save one row for each quarter of an hour, with a unique index on room and quarter. That works in any database with unique indexes. It fits when all bookings start on the quarter. My [booking API](https://github.com/fardanahmed/nexushq-backend) does it like this, in MongoDB.

## The rule in the database

It is not slower than looking first: 0.99 milliseconds for one booking against 1.26, with 100,000 bookings in the table. And the program gets short. It saves, and counts whether a row went in:

```python
return db.execute(f'{SAVE} ON CONFLICT DO NOTHING', wish).rowcount == 1
```

[ways.py, line 42](https://github.com/fardanahmed/no-double-booking/blob/99bb3223aa16f77a316c98866d4a0ea2cb1fc563/ways.py#L42)

Zero means that the room is taken, as long as the table has no other rule that can refuse a row. `DO UPDATE` doesn't work with this kind of rule.

Don't leave out the `ON CONFLICT DO NOTHING`. A plain `INSERT` is safe too, and you get an error with the code `23P01` when the room is taken. But when my ten people came together, each waited for another one, and none could go on. PostgreSQL ends such a deadlock by stopping one of them, with the code `40P01`. A round took 2.5 seconds in place of 6 milliseconds, and about every fourth request was stopped like this.

Since PostgreSQL 18 there is a shorter way to write it:

```sql
ALTER TABLE bookings
ADD COLUMN during tstzrange GENERATED ALWAYS AS (tstzrange(starts, ends)) STORED,
ADD CONSTRAINT one_at_a_time UNIQUE (room, during WITHOUT OVERLAPS)
```

[ways.py, lines 81 to 83](https://github.com/fardanahmed/no-double-booking/blob/99bb3223aa16f77a316c98866d4a0ea2cb1fc563/ways.py#L81-L83)

It needs the time as one column, and the same extension. I would still take the exclusion constraint, because it can leave rows out. A cancelled booking should not block the room.

## Cancelled bookings and whole days

My [leave-request service](https://fardanahmed.github.io/projects/spent-once/) has the same problem with days in place of hours. Nobody can have leave twice on one day, but a rejected request must not count. The last line does that:

```sql
CONSTRAINT "one_leave_a_day" EXCLUDE USING gist (
  "employeeId" WITH =,
  daterange("startDate", "endDate", '[]') WITH &&
) WHERE (status <> 'REJECTED')
```

[The table of Spent Once, lines 21 to 24](https://github.com/fardanahmed/spent-once/blob/151034a3bc77ef3b43b30bdc4b6270ffc18fead3/src/migrations/1798156800000-tables.ts#L21-L24)

For bookings it would be `WHERE (status <> 'cancelled')`.

The `'[]'` is easy to miss. Without it, the end does not belong to the range. That is right for hours: one meeting ends at 11:00 and the next one starts at 11:00. It is wrong for days. Somebody on leave from Monday to Friday is also away on Friday.

## Adding it to a table in use

PostgreSQL checks all rows first and locks the table for that time. With 100,000 bookings that took about two seconds. While it runs, nobody can book or even read the bookings, so do it at a quiet hour.

If the table already has doubles, PostgreSQL refuses to add the rule. This shows how many rooms have a problem:

```sql
SELECT count(DISTINCT a.room) FROM bookings a JOIN bookings b
ON a.room = b.room AND a.ctid < b.ctid AND a.starts < b.ends AND a.ends > b.starts
```

[ways.py, lines 116 and 117](https://github.com/fardanahmed/no-double-booking/blob/99bb3223aa16f77a316c98866d4a0ea2cb1fc563/ways.py#L116-L117)

Take `a.*, b.*` in place of the count and you see the pairs. Somebody has to decide which of the two stays. No rule can do that for you.

## What I didn't test

Program and database ran on one machine at GitHub, so the milliseconds are good for comparing and for nothing else. The time for one booking is for one person alone. I didn't measure how many bookings a second each way can take when many people book different rooms.
