---
title: What to do when the answer never arrives
description: The HR system booked the leave and hung up before it answered. Why "error" and "approved" are both guesses, and the status, retry and test I use instead.
date: 2026-12-24
project: spent-once
---

Your service asks another system to do something that must not happen twice. It books two days of leave, or takes a payment, or reserves a seat. The other system does it, and the connection drops before the answer reaches you.

You now hold a request and no answer. This article is about what to save at that moment, what to show the person, and how to test it. The code comes from [Spent Once](https://github.com/fardanahmed/spent-once), a small leave-request service I wrote in NestJS.

## The version that got it wrong

Spent Once began as a take-home assignment in May 2026. The leave balance lives in an HR system, and my service asks that system to book the days. The first version handled a failed call like this:

```ts
} catch (error) {
  // 3. Update Request Status to SYSTEM_ERROR
  this.logger.error(
    `AUDIT: SYSTEM ERROR during HCM validation for employee ${employeeId}`,
    error instanceof Error ? error.stack : String(error),
  );
  request.status = RequestStatus.SYSTEM_ERROR;
  request.rejectionReason = 'HCM System Unavailable';
  await this.requestRepository.save(request);
}
```

[The first version on GitHub](https://github.com/fardanahmed/spent-once/blob/5670fabcedd478178a95422bde2186ce795d0bd4/src/time-off-request/time-off-request.service.ts#L75-L84)

The call failed, so the request was marked as failed, and the balance on my side stayed as it was.

The mistake is in the word "unavailable". That catch block runs when the HR system is down. It also runs when the HR system booked the days and the line dropped a moment later. From my side the two cases look the same, because in both there is no answer. In the first case nothing was booked. In the second, two days are gone from the person's balance.

The person sees an error and sends the request again. Now the days are taken twice for one leave.

Calling it approved is no better. Sometimes nothing was booked, and the person takes leave that the HR system has no record of. Both statuses are guesses.

## Save that you don't know

The rewrite has a status for this case, `UNCLEAR`. The client that talks to the HR system returns only a clear answer and throws on everything else:

```ts
if (response.ok && body?.booked === true) return { booked: true };
if (response.status === 422 && typeof body?.reason === 'string') {
  return { booked: false, reason: body.reason };
}
throw new Error(`Unclear answer from the HR system: ${response.status}`);
```

[src/hr/hr-client.ts, lines 34 to 38](https://github.com/fardanahmed/spent-once/blob/bf03d4ae6f9b3b4cf251e2e67d377baeabc7782f/src/hr/hr-client.ts#L34-L38)

A dropped line ends there. So does an answer that takes longer than two seconds, a 500 with a page of HTML, and a 200 that says "ok" without saying "booked". The service catches all of them in one place:

```ts
} catch (error) {
  status = 'UNCLEAR';
  this.logger.warn(`No clear answer for ${id}: ${String(error)}`);
}
```

[src/requests/requests.service.ts, lines 94 to 97](https://github.com/fardanahmed/spent-once/blob/bf03d4ae6f9b3b4cf251e2e67d377baeabc7782f/src/requests/requests.service.ts#L94-L97)

While a request is unclear, its days are held. The person sees them as waiting and can't ask for the same dates again until there is an answer.

## Ask again with the same reference

An unclear request has to end as a yes or a no. Every 30 seconds a job asks the HR system again about each open one. After an hour without an answer it asks once an hour, and the request is marked: a person has to look.

Asking again is safe because of one detail. The HR system gets the request's id as a reference, and it books each reference once. When the same reference arrives a second time, it answers for the booking it already made. Payment APIs call this an idempotency key.

```ts
const answer = await this.hr.book({
  reference: id,
  employeeId,
  locationId,
  days,
});
```

[src/requests/requests.service.ts, lines 86 to 91](https://github.com/fardanahmed/spent-once/blob/bf03d4ae6f9b3b4cf251e2e67d377baeabc7782f/src/requests/requests.service.ts#L86-L91)

The id comes from the sender, not from my server. If the server made the id, a second press of the send button would look like a new request. With an id from the sender, ten copies of one request are one row and one booking.

The write that settles a request only touches one that is still open:

```ts
await this.requests.update(
  { id, status: In(OPEN) },
  {
    status,
    reason,
    tries: () => 'tries + 1',
    settledAt: status === 'UNCLEAR' ? null : Date.now(),
  },
);
```

[src/requests/requests.service.ts, lines 98 to 106](https://github.com/fardanahmed/spent-once/blob/bf03d4ae6f9b3b4cf251e2e67d377baeabc7782f/src/requests/requests.service.ts#L98-L106)

This has one condition. The HR system must book each reference only once. If yours can't, put a small adapter in front of it that looks the reference up first.

## A test that really cuts the line

A mock that throws an error can't show this fault, because a mock that throws has booked nothing. The fault needs a system that writes first and then goes quiet.

So the tests start the service and a pretend HR system, and the two talk over real HTTP. The pretend one has a mode called `hangs-up`:

```ts
const reason = this.write(booking);
if (this.mode === 'hangs-up') return res.destroy();
```

[src/hr/demo-hr.controller.ts, lines 59 and 60](https://github.com/fardanahmed/spent-once/blob/bf03d4ae6f9b3b4cf251e2e67d377baeabc7782f/src/hr/demo-hr.controller.ts#L59-L60)

It writes the booking and then destroys the socket. The service's `fetch` fails the way it does when a real connection drops. This is the test:

```ts
it('says so, holds the days, and settles later without booking twice', async () => {
  await hr('hangs-up');
  const sent = leave();
  const { body } = await post('/requests', sent);
  expect(body.status).toBe('UNCLEAR');
  expect(await available()).toMatchObject({ available: 10, waiting: 2 });

  await hr('answers');
  expect((await post('/requests/settle')).body).toEqual({
    asked: 1,
    settled: 1,
  });
  expect((await call(`/requests/${sent.id}`)).body).toMatchObject({
    status: 'APPROVED',
    tries: 2,
  });
  const book = await hrBook();
  expect(book.bookings).toHaveLength(1);
  expect(book.balances[0].days).toBe(10);
  expect(await available()).toMatchObject({ available: 10, waiting: 0 });
});
```

[test/app.spec.ts, lines 91 to 111](https://github.com/fardanahmed/spent-once/blob/bf03d4ae6f9b3b4cf251e2e67d377baeabc7782f/test/app.spec.ts#L91-L111)

Amir has 12 days and asks for 2. After the hang-up, the HR system has booked them. My service says "unclear" and shows 10 days with 2 waiting. When the line is back, one more ask settles the request. The HR system still has one booking and 10 days left, after two tries.

## What to take from it

- A call to another system has three outcomes: yes, no, and not known yet. Save the third one as its own status.
- Hold what is at stake while you don't know.
- Send a reference the other system can recognise, made by whoever started the request.
- Ask again until the answer is clear, and treat a strange answer like no answer. After a while, call a person.
- Test with a fake that does the work and then drops the connection.

Spent Once is small. It has no sign-in, it runs on one server, and the HR system in it is a pretend one. Nobody uses it at work. The [code, with more than 50 tests,](https://github.com/fardanahmed/spent-once) is on GitHub. The leave form on [the first page of this site](https://fardanahmed.github.io/) follows the same rules, and you can switch its HR system off.
