---
title: Convert a string with a comma to a number
description: Is 1.234 one or one thousand? 28 ways to read an amount in Python, JavaScript, SQL and .NET, measured on 1,000 amounts, and how to find out which sign is which.
date: 2027-02-09
project: comma-or-point
---

Say a supplier in Germany sends you a price list. One line says 1.234, one thousand two hundred and thirty-four euros. Your program saves one euro and 23 cents. There is no error, because 1.234 is a perfectly good number.

In Germany the comma stands before the cents and the point makes long numbers easier to read. In the USA it is the other way round. I wrote 1,000 amounts the way five countries write them and gave them to 28 readers.

## German amounts with cents

These look like 422,96 or 1.234,56. Refused means an error, or a column that stays text.

| Reader | Right | Wrong | Refused |
| --- | --- | --- | --- |
| Remove the commas, then `float` or `parseFloat` | 0 | 1,000 | 0 |
| numeral, accounting.js, currency.js | 0 | 1,000 | 0 |
| PostgreSQL `to_number`, `999G999D99` | 0 | 1,000 | 0 |
| JavaScript `parseFloat` | 2 | 998 | 0 |
| .NET `decimal.Parse` en-US, PostgreSQL `::money` | 0 | 250 | 750 |
| `float`, `Number`, `::numeric` | 0 | 0 | 1,000 |
| pandas, polars, DuckDB: `read_csv` | 0 | 0 | 1,000 |
| price-parser | 1,000 | 0 | 0 |

The first line is what [many answers](https://stackoverflow.com/questions/1779288) to "how do I turn a string with commas into a number" do:

```python
    "Python float(text.replace(',', ''))": each(lambda text: float(text.replace(",", ""))),
    "Python float(text.replace(',', '.'))": each(lambda text: float(text.replace(",", "."))),
```

[read.py, lines 37 and 38](https://github.com/fardanahmed/comma-or-point/blob/4c41a18b350a01f99fbafaf37168645262d6a3a1/read.py#L37-L38)

For American amounts it is right every time. From Germany, 422,96 becomes 42296 and 1.234,56 becomes 1.23456. The second line, which makes a point out of the comma, reads 422,96 correctly and stops at 1.234,56 with an error, because now there are two points. In JavaScript the same trick has no error: `parseFloat` stops at the second point and says 1.234.

## Without cents, nobody refuses

The same amounts in whole euros look like 422 or 1.234. Now none of the 28 readers refuses a single one. 22 of them get 750 of 1,000 wrong: every amount from one thousand up.

That includes the careful ones. `float`, `Number`, pandas, polars and DuckDB refused the column with cents, so somebody would have noticed. The column without cents they take, and one thousand becomes one.

So a test file with cents proves little. Test with whole amounts too.

## Say which country it is

Every reader that was told "this is German" got both columns right. In pandas it takes two settings, not one:

```python
    "pandas read_csv, thousands=','": pandas(thousands=","),
    "pandas read_csv, decimal=',', thousands='.'": pandas(decimal=",", thousands="."),
```

[read.py, lines 45 and 46](https://github.com/fardanahmed/comma-or-point/blob/4c41a18b350a01f99fbafaf37168645262d6a3a1/read.py#L45-L46)

Babel, a Python library for numbers and dates of other countries, has a `strict` switch that is off by default. Told "American" by mistake, it read all 1,000 German amounts with cents wrong. With `strict=True` it refused all of them:

```python
    "Babel parse_decimal, en_US": each(lambda text: parse_decimal(text, locale="en_US")),
    "Babel parse_decimal, en_US, strict": each(lambda text: parse_decimal(text, locale="en_US", strict=True)),
```

[read.py, lines 39 and 40](https://github.com/fardanahmed/comma-or-point/blob/4c41a18b350a01f99fbafaf37168645262d6a3a1/read.py#L39-L40)

Its error message even [asks what you meant](https://babel.pocoo.org/en/latest/api/numbers.html): "Did you mean '3.000'? Or maybe '30,00'?"

## When you don't know the country

One amount such as 1.234 can't tell you. Its column often can. In 422,96 there are two digits after the comma, so that comma can't stand for thousands. In 1.234,56 the last sign is the one before the cents. In 1.234.567 the point is there twice, so it is for thousands.

```js
    if (new Set(signs).size === 2) found.add(last); // 1.234,56
    else if (signs.length > 1) found.add(other); // 1.234.567: the point is for thousands
    else if (signs.length === 1 && !/(^|\D)[1-9]\d{0,2}[.,]\d{3}(\D|$)/.test(text)) found.add(last); // 422,96
  }
  if (found.size > 1) return 'mixed';
  return [...found][0] ?? 'unknown';
```

[separator.mjs, lines 12 to 17](https://github.com/fardanahmed/comma-or-point/blob/4c41a18b350a01f99fbafaf37168645262d6a3a1/separator.mjs#L12-L17)

One amount with cents settles the whole column. A column of whole amounts under a million settles nothing, and then "unknown" is the honest answer. My function reads the amounts below 1,000 and leaves the other 750 to a person.

## Why not let a library guess?

[price-parser](https://github.com/scrapinghub/price-parser) read all of these amounts right, with and without cents, from all five countries, and nobody told it which one. It takes three digits after the last sign for thousands. For prices in a shop that is a good rule.

Petrol is sold with three digits after the comma, 1,749 euros a litre. I tried 1,000 such prices, and it got none right. 1,749 became 1749. An exchange rate or a weight in kilograms looks the same.

So a guess is fine as long as you know what is in the column. If you don't, ask.

## What I didn't test

Only plain amounts: no currency signs, no minus, no brackets. The [scripts and all counts](https://github.com/fardanahmed/comma-or-point) are there, also for France, Switzerland and India. For dates there is the same trap, [with the day and the month](/writing/day-and-month-swapped/).
