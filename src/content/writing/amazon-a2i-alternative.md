---
title: Amazon A2I is closed. What to use instead
description: New accounts get an InvalidParameterException, and Google has dropped its review step too. What the step has to do, with four pieces of code.
date: 2027-02-23
project: review-desk
---

Software reads an invoice and says it is 64 % sure of the total. Somebody should look at that number before it is paid.

Amazon had a ready step for this, Augmented AI, or A2I for short. Google had one too. A new project can use neither.

| Service | What its own page says |
| --- | --- |
| [Amazon A2I](https://docs.aws.amazon.com/textract/latest/APIReference/API_HumanLoopConfig.html) | In maintenance mode since July 2026 and closed to new customers. For everybody else a request with `HumanLoopConfig` fails with an `InvalidParameterException`. |
| [Google Document AI, Human in the Loop](https://docs.cloud.google.com/document-ai/docs/deprecation) | Deprecated on 16 January 2024. No replacement is named. |

So if you get that error and have never used A2I, this can be the reason.

Textract and Document AI still read your documents. What is missing is the screen after them.

## What there is instead

- **A paid product with a review screen inside.** The screen belongs to that product. If you change the reader later, you change the screen as well.
- **[Label Studio](https://labelstud.io/guide/predictions).** Open source, made for labelling data. What your reader found can go in as a prediction with a score. Its [template for documents](https://docs.humansignal.com/templates/interfaces-document-ai) is only in the Enterprise and Starter Cloud versions.
- **Build it.** Somebody at Amazon wrote down [how such a system is put together](https://builder.aws.com/content/3HR4WZAl4gsTJ02TR1ACFzwJ2Gb/building-a-human-in-the-loop-review-system-for-ai-document-extraction) in August 2026. It's a good plan, without code.

I built one, and the code is open: [Review Desk](https://fardanahmed.github.io/review-desk/). The page on the left and the form on the right was the quick part. These four things took longer.

## Who gets asked

The first idea is a limit: a person looks at everything under 80 %. On my demo form Tesseract read 24 parcels as 29 and a time as 09:90, and was 89 % sure of both. The number says how clear the letters were. It doesn't know what a time is.

So the limit is one reason of five:

```ts
export function doubts(field: Field, limit: number, kind?: Kind): string[] {
  // Nobody found anything there. Whatever number comes with it, a person has to look.
  if (!field.value.trim()) return ['not found'];
  const reasons = [];
  if (field.confidence === null) reasons.push('the reader gives no number');
  else if (unsure(field, limit)) reasons.push(`the reader says ${percent(field.confidence)}`);
  if (kind && !possible(kind, field.value)) reasons.push(`this is not ${/^[ae]/.test(kind) ? 'an' : 'a'} ${kind}`);
  if (bothDates(field.value)) reasons.push('day and month could be swapped');
  return reasons;
}
```

[review.ts, lines 51 to 60](https://github.com/fardanahmed/review-desk/blob/7ce3baa434d9b2801a5df467e17447ff5b9416ac/src/lib/review.ts#L51-L60)

`possible` knows what a date, a time or an amount can look like. Somebody has to say which field is which. The code never guesses that.

The first check matters most. On six made-up forms Tesseract left 4 of 58 fields empty, and all four had something written in them.

## Google gives two numbers

Google gives a group one number and each part inside it another. In [one of its own sample files](https://github.com/googleapis/python-documentai-toolbox/blob/87d2fc160db3d9d5c3306f7e607f148462747aec/tests/unit/resources/0/toolbox_invoice_test-0.json) the tax is $140.00 both times, 100 % sure outside and 0.9 % inside. I take the inner one:

```ts
    // The outer one can say 100 % while the part inside, with the same text, says 1 %. The parts are what was read.
    if (inside.length) return inside.forEach((part) => add(`${name}, ${words(part.type).split('/').pop()}`, part));
```

[google.ts, lines 35 and 36](https://github.com/fardanahmed/review-desk/blob/7ce3baa434d9b2801a5df467e17447ff5b9416ac/src/lib/readers/google.ts#L35-L36)

## Azure says nothing when it finds nothing

Azure sends back a field that it looked for and didn't find, but without a value. My first version dropped those, so nobody was asked. Now they stay:

```ts
    // A field of the model that is not on the page is `null`, or an empty list. It has to be seen, so it stays.
    field = field && typeof field === 'object' ? field : {};
```

[azure.ts, lines 33 and 34](https://github.com/fardanahmed/review-desk/blob/7ce3baa434d9b2801a5df467e17447ff5b9416ac/src/lib/readers/azure.ts#L33-L34)

## One date, two days

03/04/2026 is 3 April or 4 March. The reader can be 99 % sure of every sign, and you still don't know the day.

```ts
export function bothDates(value: string): [string, string] | null {
  const [, a, , b, year] = /^\s*(\d{1,2})([/.-])(\d{1,2})\2(\d{4}|\d{2})\s*$/.exec(value) ?? [];
  const [x, y] = [Number(a), Number(b)];
  if (!year || x === y || x < 1 || y < 1 || x > 12 || y > 12) return null;
  return [`${x} ${months[y - 1]} ${year}`, `${y} ${months[x - 1]} ${year}`];
}
```

[review.ts, lines 11 to 16](https://github.com/fardanahmed/review-desk/blob/7ce3baa434d9b2801a5df467e17447ff5b9416ac/src/lib/review.ts#L11-L16)

When two dates come back, the person picks one. I also measured [what date readers do when nobody asks](/writing/day-and-month-swapped/).

## What the screen has to do

- Show the place on the page beside the value, so the person looks once and doesn't search.
- Ask about a few of the sure fields too, picked at random. After a change of scanner a reader can be sure and wrong.
- Write down what was read, what the person answered, who it was and when.
- For the few fields where a mistake is expensive, let a second person answer without seeing the first answer.

## If you are on A2I today

Amazon says that existing customers can go on as normal, so nothing has to happen this week. Keep the list of what people corrected. With that list you can [work out your own limit](https://fardanahmed.github.io/review-desk/threshold/).

## What mine doesn't have

Accounts, storage and a list of waiting documents. Nobody but me has used it yet. You can [open a file of your own](https://fardanahmed.github.io/review-desk/viewer/) in it, and the file stays in your browser.
