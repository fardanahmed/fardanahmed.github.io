---
title: Day and month swapped when parsing dates
description: 17 ways to read 03/04/2026 in JavaScript, Python and SQL, measured on every day of a year. And how to find out which comes first, the day or the month.
date: 2027-02-02
project: day-or-month
---

Say a shop in London sends you a list of deliveries. One of them says 03/04/2026, the third of April. Your program saves the fourth of March. There is no error, because both days exist.

I wrote every day of 2026 the British way, day first, and gave the list to 17 readers with their usual settings.

## A third of the year is wrong

| Reader | Right | Wrong | Refused |
| --- | --- | --- | --- |
| JavaScript `new Date`, dayjs, moment | 12 | 132 | 221 |
| PostgreSQL `::date`, as installed | 12 | 132 | 221 |
| .NET `DateTime.Parse`, US culture | 12 | 132 | 221 |
| Python dateutil, dateparser | 233 | 132 | 0 |
| chrono-node | 233 | 132 | 0 |
| pandas `to_datetime` | 0 | 0 | 365 |
| polars `str.to_date` | 365 | 0 | 0 |
| DuckDB `read_csv` | 365 | 0 | 0 |

It is always 132. On the first twelve days of a month both ways of reading give a real date. That is 144 days in a year, and on 12 of them, such as 2 February, day and month are the same number.

The rows with 132 wrong and 0 refused are the dangerous ones. dateutil reads 03/04/2026 as March and 13/04/2026 as April, in the same list, and says nothing.

polars reads the day first, so it refuses an American list. DuckDB is the only one of the 17 that got the American list right too. It looks at the start of the file before it decides.

## Why pandas fails on one file and not on the next

pandas takes the format from the first date. If that is 03/04, it decides on month first, and stops with an error at the first date above 12. That error is good news. It is easy to switch off:

```python
    "pandas to_datetime, errors='coerce'": frame(errors="coerce"),
    "pandas to_datetime, format='mixed'": frame(format="mixed"),
```

[read.py, lines 35 and 36](https://github.com/fardanahmed/day-or-month/blob/08c3b87cfdd079eaa77ff7a0b78d7fb3a2ab2f27/read.py#L35-L36)

With `coerce`, 221 dates become empty and 132 become a different day. With `mixed`, none is empty and 132 are a different day.

The [usual answer](https://stackoverflow.com/questions/50367656) is `dayfirst=True`. It works when the list is British, but the [pandas documentation](https://pandas.pydata.org/docs/reference/api/pandas.to_datetime.html) says that it is not strict. Give it `format="%d/%m/%Y"` instead, then a date that doesn't fit is an error.

## A format that is not strict

dayjs can take a format too. I told it "day first" and gave it American dates, a mistake that should be noticed at once:

```js
  "dayjs(text, 'DD/MM/YYYY')": (text) => dayjs(text, 'DD/MM/YYYY').toDate(),
  "dayjs(text, 'DD/MM/YYYY', true)": (text) => dayjs(text, 'DD/MM/YYYY', true).toDate(),
```

[run.mjs, lines 53 and 54](https://github.com/fardanahmed/day-or-month/blob/08c3b87cfdd079eaa77ff7a0b78d7fb3a2ab2f27/run.mjs#L53-L54)

The first line got 353 of 365 dates wrong and refused none. It makes 4 January 2027 out of 04/13/2026, because month 13 becomes January of the next year. The second line, with `true`, refused 221. So did moment, luxon and date-fns with the same format.

## Ask the column, not the date

One date can't tell you which part is the day. A whole column often can, because no month is higher than 12:

```js
export function order(column) {
  let day = false;
  let month = false;
  for (const date of column) {
    const [first, second] = date.split(/\D/).map(Number);
    if (first > 12) day = true;
    if (second > 12) month = true;
  }
  if (day && month) return 'mixed';
  return day ? 'day first' : month ? 'month first' : 'unknown';
}
```

[order.mjs, lines 5 to 15](https://github.com/fardanahmed/day-or-month/blob/08c3b87cfdd079eaa77ff7a0b78d7fb3a2ab2f27/order.mjs#L5-L15)

Then read the column with that one format, strictly.

Ten dates picked at random from a year are nearly always enough. The chance that none of them has a day above 12 is about 1 in 11,000. A file from the first week of a month never has one, so "unknown" has to be a real answer in your code. "Mixed" means that no single format fits, for example because somebody glued two files together.

## When there is only one date

A single form has no column. Then a person has to say it. In a tool where people check what software has read from a document, I show both days, written out, and they press the right one:

```ts
  if (!year || x === y || x < 1 || y < 1 || x > 12 || y > 12) return null;
  return [`${x} ${months[y - 1]} ${year}`, `${y} ${months[x - 1]} ${year}`];
```

[review.ts, lines 14 and 15](https://github.com/fardanahmed/nexushq-review/blob/6c00bf28ef01b73c76a3bfcc79349d6753bd1478/src/lib/review.ts#L14-L15)

If the form is yours, you can end the question. Print the month as a word, or use `<input type="date">`: people see the order they know, and your program always gets year, month and day in the same order.

## What I didn't test

Only dates with slashes and a year of four digits, and each reader with its defaults. The [scripts and all counts](https://github.com/fardanahmed/day-or-month) are there, also for the American list and for files that have only days up to 12.
