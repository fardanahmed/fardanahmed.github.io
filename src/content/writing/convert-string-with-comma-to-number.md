---
title: Convert a string with a comma to a number
description: Is 1.234 one or one thousand? 36 ways to read an amount in Python, JavaScript, SQL and .NET, measured on 1,000 amounts, and how to find out which sign is which.
date: 2027-02-09
project: comma-or-point
---

If you know where the amount was written, one line is enough. In Python:

```python
# USA: 1,234.56
float(text.replace(',', ''))
# Germany: 1.234,56
float(text.replace('.', '').replace(',', '.'))
```

[read.py, lines 41 and 43](https://github.com/fardanahmed/comma-or-point/blob/86e9e5b696a2fa8c0db7bc06dd8881a38f2295b5/read.py#L41-L43)

In JavaScript:

```js
// USA: 1,234.56
parseFloat(text.replace(/,/g, ''));
// Germany: 1.234,56
Number(text.replaceAll('.', '').replace(',', '.'));
```

[run.mjs, lines 54 and 56](https://github.com/fardanahmed/comma-or-point/blob/86e9e5b696a2fa8c0db7bc06dd8881a38f2295b5/run.mjs#L54-L56)

The line for the wrong country mostly gives you a wrong number and no error. Say a supplier in Germany sends you a price list. One line says 1.234, one thousand two hundred and thirty-four euros. Your program saves one euro and 23 cents. There is no error, because 1.234 is a perfectly good number.

In Germany the comma stands before the cents and the point makes long numbers easier to read. In the USA it is the other way round. I wrote 1,000 amounts the way five countries write them and gave them to 36 readers. 23 of them ran as installed or with American settings, and 13 were told that the amounts are German.

## German amounts with cents

These look like 422,96 or 1.234,56. Here are 16 of the 23 readers that weren't told, the rest are [in the repository](https://github.com/fardanahmed/comma-or-point). Refused means an error, or a column that stays text.

| Reader | Right | Wrong | Refused |
| --- | --- | --- | --- |
| Remove the commas, then `float` or `parseFloat` | 0 | 1,000 | 0 |
| numeral, accounting.js, currency.js | 0 | 1,000 | 0 |
| PostgreSQL `to_number`, `999G999D999` | 0 | 1,000 | 0 |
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

[read.py, lines 41 and 42](https://github.com/fardanahmed/comma-or-point/blob/86e9e5b696a2fa8c0db7bc06dd8881a38f2295b5/read.py#L41-L42)

For American amounts it is right every time. From Germany, 422,96 becomes 42296 and 1.234,56 becomes 1.23456. The second line, which makes a point out of the comma, reads 422,96 correctly and stops at 1.234,56 with an error, because now there are two points. In JavaScript the same trick has no error: `parseFloat` stops at the second point and says 1.234.

## Without cents, nobody refuses

The same amounts in whole euros look like 422 or 1.234. All 23 take every one of them, and 22 get 750 of 1,000 wrong: every amount from one thousand up.

That includes the careful ones. `float`, `Number`, pandas, polars and DuckDB refused the column with cents, so somebody would have noticed. The column without cents they take, and one thousand becomes one.

So test with whole amounts too, and not only with cents.

## Say which country it is

Of the 13 readers that were told, 12 got both columns right. The other is polars 2.2.0: it has `decimal_comma` and no setting for the point, so it left both columns as text.

In JavaScript it is `accounting.unformat(text, ',')`, `currency(text, { decimal: ',' })`, or `numeral.locale('de')` before you read. In pandas it takes two settings, `pd.read_csv(file, decimal=',', thousands='.')`. With the American one alone it leaves the cents column as text and gets the whole amounts wrong. This is how I ran both:

```python
    "pandas read_csv, thousands=','": pandas(thousands=","),
    "pandas read_csv, decimal=',', thousands='.'": pandas(decimal=",", thousands="."),
```

[read.py, lines 51 and 52](https://github.com/fardanahmed/comma-or-point/blob/86e9e5b696a2fa8c0db7bc06dd8881a38f2295b5/read.py#L51-L52)

Babel, a Python library for numbers and dates of other countries, has a `strict` switch that is off by default. Told "American" by mistake, it read all 1,000 German amounts with cents wrong. With `strict=True` it refused all of them:

```python
    "Babel parse_decimal, en_US": each(lambda text: parse_decimal(text, locale="en_US")),
    "Babel parse_decimal, en_US, strict": each(lambda text: parse_decimal(text, locale="en_US", strict=True)),
```

[read.py, lines 44 and 45](https://github.com/fardanahmed/comma-or-point/blob/86e9e5b696a2fa8c0db7bc06dd8881a38f2295b5/read.py#L44-L45)

Its error message even [asks what you meant](https://babel.pocoo.org/en/latest/api/numbers.html): "Did you mean '3.000'? Or maybe '30,00'?"

## When you don't know the country

One amount such as 1.234 can't tell you. Its column often can. In 422,96 there are two digits after the comma, so that comma can't stand for thousands. In 1.234,56 the last sign is the one before the cents. In 1.234.567 the point is there twice, so it is for thousands. The function `separator` goes through a column and collects what each amount says. `signs` are the commas and points of one amount, `last` is the last of them, and `other` is the other sign:

```js
    if (new Set(signs).size === 2) found.add(last); // 1.234,56
    else if (signs.length > 1) found.add(other); // 1.234.567: the point is for thousands
    else if (signs.length === 1 && !/(^|\D)[1-9]\d{0,2}[.,]\d{3}(\D|$)/.test(text)) found.add(last); // 422,96
  }
  if (found.size > 1) return 'mixed';
  return [...found][0] ?? 'unknown';
```

[separator.mjs, lines 12 to 17](https://github.com/fardanahmed/comma-or-point/blob/86e9e5b696a2fa8c0db7bc06dd8881a38f2295b5/separator.mjs#L12-L17)

`separator(['422,96', '1.234'])` says `,`, and then `amount('1.234', ',')` from the same file is 1234. One amount with cents settles the whole column. A column of whole amounts under a million settles nothing, and then "unknown" is the honest answer. My function reads the amounts below 1,000 and leaves the other 750 to a person.

## Why not let a library guess?

[price-parser](https://github.com/scrapinghub/price-parser) read all of these amounts right, with and without cents, from all five countries, and nobody told it which one. It takes three digits after the last sign for thousands. For prices in a shop that is a good rule.

Petrol is sold with three digits after the comma. A litre at 1,749 costs a little less than two euros. I tried 1,000 such prices, and it got none right. 1,749 became 1749. It has a `decimal_separator` setting, and with it all of them are right, but then you have to know the country again. An exchange rate or a weight in kilograms looks the same.

So use it where no amount can have three decimals.

## What I didn't test

Only plain amounts: no currency signs, no minus, no brackets. The [scripts and all counts](https://github.com/fardanahmed/comma-or-point) are there, also for France, Switzerland and India. For dates there is the same trap, [with the day and the month](/writing/day-and-month-swapped/).
