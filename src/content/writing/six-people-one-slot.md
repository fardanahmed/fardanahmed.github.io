---
title: Six people, one slot
description: How one unique index on quarter hours stops double booking in MongoDB when sessions have different lengths, and the test that sends six bookings at once.
date: 2026-12-24
project: till-paid
---

A tutor has one free hour on Monday at five. Six students open the booking page and press the button at the same moment. One of them should get the hour, and the other five should be told it has gone.

This article shows how I made the database decide that in [Till Paid](https://till-paid.vercel.app/) (called NexusHQ in its first days), my booking app for tutors who are paid by bank transfer. It runs on MongoDB, and the sessions have different lengths, which is the part most answers to this question leave out.

## The same fault, first in the sign-up

Before the bookings, the same kind of fault was in my sign-up code. Every tutor gets a page address made from their name. The code looked the name up and then created the account:

```ts
const slug = base.length < 3 || await User.exists({ slug: base }) ? `${base}-${randomBytes(3).toString('hex')}` : base;
```

[The fix on GitHub](https://github.com/fardanahmed/till-paid-api/commit/fa17f1ddf36c513a08b9142c26438a0e50bbfd51)

Two people with the same name who signed up at the same moment both passed the check, because neither account existed yet. Then both tried to take the same address. The database refused the second one, and my code told that person their email was already registered, which was not true.

Looking first and writing second always leaves a gap between the two steps. The fix was to stop trusting the look. The code now creates the account, and when the database refuses the address, it tries again with a random ending.

Bookings have the same gap, and it costs more there. Two students who both paid for one hour is a worse day than two tutors who wanted one address.

## Why a unique index on the start time is not enough

The usual advice is a unique index on tutor and start time. The database then refuses the second booking for Monday at five.

That works while every session has the same length and they all start on the same grid, for example every full hour. In Till Paid a tutor can offer a one-hour lesson and a 30-minute first call. A lesson from 5:00 to 6:00 and a call from 5:30 to 6:00 start at different times, so that index lets both in.

PostgreSQL has a tool for this, the exclusion constraint, which can refuse two rows whose time ranges overlap. MongoDB has nothing like it.

## Quarter hours

MongoDB can keep a value unique across documents, and that also holds for values inside an array. So I turn every booking into the quarter hours it covers:

```ts
// The quarter hours a session covers. A unique index on these makes double booking impossible.
export const ticks = (start: number, minutes: number): number[] =>
  Array.from({ length: minutes / STEP_MIN }, (_, i) => start / (STEP_MIN * MIN) + i);
```

[src/lib/slots.ts, lines 32 to 34](https://github.com/fardanahmed/till-paid-api/blob/b0f687c378c04bc10e7006e1ea60ab353c486aa4/src/lib/slots.ts#L32-L34)

`STEP_MIN` is 15. A tick is the number of quarter hours since 1970, so a one-hour lesson is four numbers in a row and a 30-minute call is two. The lesson at 5:00 and the call at 5:30 share two of those numbers.

Then one index does the work:

```ts
// The database refuses a second live booking that shares any quarter hour with another one.
bookingSchema.index({ coach: 1, ticks: 1 }, { unique: true, partialFilterExpression: { active: true } });
```

[src/models/Booking.ts, lines 24 and 25](https://github.com/fardanahmed/till-paid-api/blob/b0f687c378c04bc10e7006e1ea60ab353c486aa4/src/models/Booking.ts#L24-L25)

An index on an array field gets one entry per value. With `unique: true`, no two bookings of the same tutor can hold the same quarter hour. It does not matter how long each one is or where it starts.

The `partialFilterExpression` keeps the rule to live bookings. A booking that was cancelled, or a hold that ran out without payment, has `active: false`. It drops out of the index, and the time is free again.

## The route can stay simple

The booking route still looks at the free times first, so that most people get a friendly answer early. It does not depend on that look. The insert is what decides:

```ts
try {
  const booking = await Booking.create({
    coach: coach._id, token: randomBytes(18).toString('base64url'), title: type.title, minutes: type.minutes, price: type.price,
    currency: coach.currency, start: new Date(start), ticks: ticks(start, type.minutes), status: paid ? 'held' : 'confirmed',
    holdUntil: paid ? new Date(Math.min(Date.now() + coach.holdHours * HOUR, start)) : null, client: { name, email, phone }
  });
  res.status(201).json({ token: booking.token });
} catch (err) {
  if (!isDuplicate(err)) throw err;
  res.status(409).json({ message: 'That time has just been taken. Pick another one.' });
}
```

[src/routes/booking.ts, lines 86 to 96](https://github.com/fardanahmed/till-paid-api/blob/b0f687c378c04bc10e7006e1ea60ab353c486aa4/src/routes/booking.ts#L86-L96)

`isDuplicate` checks for MongoDB's error code 11000, the one a unique index gives. The route needs no lock and no transaction, and no second request can slip in between two steps, because the insert is one step.

## The test with six

```ts
it('never sells the same time twice, even to two people at the same moment', async () => {
  const c = await coach();
  const [start] = await slots(c.slug, c.hour);
  const results = await Promise.all(Array.from({ length: 6 }, (_, i) => book(c.slug, c.hour, start!, `p${i}@example.com`)));
  expect(results.map((r) => r.status).sort()).toEqual([201, 409, 409, 409, 409, 409]);
  // A shorter session inside the same hour is refused too.
  expect(await slots(c.slug, c.call)).not.toContain(start);
  expect((await book(c.slug, c.call, start!)).status).toBe(409);
});
```

[tests/booking.test.ts, lines 53 to 61](https://github.com/fardanahmed/till-paid-api/blob/b0f687c378c04bc10e7006e1ea60ab353c486aa4/tests/booking.test.ts#L53-L61)

Six requests for one hour go out together. One comes back with 201 and five with 409. Then a 30-minute call is tried inside the booked hour, and it is refused as well. The test runs against a real MongoDB in memory, so the index it checks is the one from the model file.

## What it costs

- Times sit on a 15-minute grid. A session has to be a multiple of 15 minutes, and the API refuses any other length.
- A long session stores more numbers. A four-hour block is 16 of them, which is small.
- A unique index on an array compares documents with each other. It does not stop one document from holding the same number twice. That can't happen here, because `ticks` builds a run of different numbers.
- The index must exist before the first booking. If it is missing, nothing fails, and nothing is protected either. The test above is what tells me it is there.

Till Paid has been online since December 2026 and no tutor uses it yet, so this has been proven by tests and not by a busy Monday. The [API code](https://github.com/fardanahmed/till-paid-api) is on GitHub, and [the Till Paid page on this site](https://fardanahmed.github.io/projects/till-paid/) has a button that books all six.
