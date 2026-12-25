---
title: Can you trust Tesseract's confidence score?
description: I checked 12,800 words against the number Tesseract gave them. A code that was read right never got above 93, and some words got no number at all.
date: 2027-03-09
project: tesseract-confidence
---

Tesseract gives every word it reads a number from 0 to 100. The usual plan is to draw a line somewhere: the words above it are taken, the words below it go to a person.

I wanted to know where that line belongs. So I made 32 pages where I know every word, let Tesseract read them, and compared.

## A right one and a wrong one

These are two of the 12,800 words:

```json
"truth":"CZ-97993","read":"CZ-97993","conf":92.698853
"truth":"6844","read":"6344","conf":96.091766
```

[results.json, line 2099](https://github.com/fardanahmed/tesseract-confidence/blob/7f664c193b04deee79e92a8dfbd905b7e1296d17/results.json#L2099) and [line 11720](https://github.com/fardanahmed/tesseract-confidence/blob/7f664c193b04deee79e92a8dfbd905b7e1296d17/results.json#L11720)

The first stood on a perfectly clean page, was read right and got 93. The second is wrong and got 96. A line at 95 sends the right one to a person and lets the wrong one through.

## Why a code never gets 94

The missing points have nothing to do with the picture. They are a rule in Tesseract's source:

```cpp
// Default ratio between dict and non-dict words.
const double kDictRatio = 2.25;
// Default certainty offset to give the dictionary a chance.
const double kCertOffset = -0.085;
```

[lstmrecognizer.cpp in Tesseract 5.5.1, lines 45 to 48](https://github.com/tesseract-ocr/tesseract/blob/5.5.1/src/lstm/lstmrecognizer.cpp#L45-L48)

Every letter loses a fixed 0.085. In a word that is in none of Tesseract's lists, that counts 2.25 times. The result is multiplied [by 7](https://github.com/tesseract-ocr/tesseract/blob/5.5.1/src/ccmain/linerec.cpp#L33) and [by 5](https://github.com/tesseract-ocr/tesseract/blob/5.5.1/src/ccmain/ltrresultiterator.cpp#L141) and taken off 100, and the least sure letter decides for the whole word.

So when Tesseract has no doubt at all, a word it knows gets 97.0 and a word it doesn't know gets 93.3. The clean pages fit that. Only words that were read right are counted here:

| Clean print | Middle | Highest | Under 95 |
| --- | --- | --- | --- |
| Words from a story | 96.6 | 97.0 | 7 % |
| Dates, 24/09/2021 | 96.5 | 96.9 | 3 % |
| Amounts, 1,791.93 | 93.3 | 97.0 | 92 % |
| Codes, CZ-97993 | 91.3 | 93.0 | 100 % |

With a line at 95, a person looks at every code and nearly every amount on these pages, and finds nothing.

## The same number on four pages

I drew each page in four ways: clean, blurred and grainy like a quick picture with a phone, in a handwriting font, and in grey on grey. This is how often a word was right:

| Score | Clean | Phone | Hand font | Faded |
| --- | --- | --- | --- | --- |
| 95 to 96 | 100 % | 99.6 % | 99 % | 80 % |
| 90 to 93 | 100 % | 99 % | 89 % | 66 % |
| 80 to 85 | 100 % | 87 % | 68 % | 52 % |

A word at 90 to 93 was always right on the clean page. On the faded one, one in three was wrong. A line that works for your scans today can be wrong for the next scanner.

## Words without a number

On the faded pages 727 of 3,200 words were missing from the answer. They don't have a low confidence, they have none, so no line catches them. In other places Tesseract found 8,100 bits of text where the page had nothing.

The way to notice is to count. If the form has ten fields and nine came back, the tenth needs a person.

On pages like these a small blur before Tesseract helps a lot. I measured that in [Improve Tesseract accuracy on faded pages](/writing/improve-tesseract-accuracy-faded-pages/).

## Look at the value first

`10:4]` isn't a time, whatever its score is. Most values on a form have a shape that a program can check in one line:

```js
  amount: (s) => /^\d{1,3}(,\d{3})*\.\d\d$/.test(s),
  code: (s) => /^[A-Z]{2}-\d{5}$/.test(s),
  count: (s) => /^\d+$/.test(s),
```

[match.js, lines 52 to 54](https://github.com/fardanahmed/tesseract-confidence/blob/7f664c193b04deee79e92a8dfbd905b7e1296d17/match.js#L52-L54)

In the handwriting font Tesseract got 294 of 1,200 values wrong. 203 of those can't exist as a date, a time, an amount, a code or a number. Sending them to a person whatever their score makes a big difference:

| A person checks | Looks at | Mistakes left |
| --- | --- | --- |
| Under 80 | 37 % | 82 |
| Under 80, and what can't exist | 41 % | 30 |
| Under 90 | 57 % | 27 |
| Under 90, and what can't exist | 59 % | 14 |

What still gets through could be real: 14:10 read as 16:10, or 6850 as 6350.

## What I would do

- Check the shape first, and send what can't exist to a person.
- Draw one line for each kind of field, worked out on your own pages. A code needs a lower one than a date.
- Count the fields. A missing one goes to a person too.
- Keep looking at a few of the sure ones, picked at random. That's how you hear about the new scanner.

In Tesseract.js the numbers come with the TSV output:

```js
const { data } = await tesseract.recognize(file, {}, { tsv: true, text: false });
```

[run.js, line 68](https://github.com/fardanahmed/tesseract-confidence/blob/7f664c193b04deee79e92a8dfbd905b7e1296d17/run.js#L68)

The confidence is in the eleventh column and the word in the twelfth.

My pages were drawn by a program, in running lines, without tables. Nobody wrote by hand and nothing was printed or scanned, so your shares will differ. The 97.0 and the 93.3 stay as long as those two constants do. The [script, the text and all 12,800 results](https://github.com/fardanahmed/tesseract-confidence/tree/7f664c193b04deee79e92a8dfbd905b7e1296d17) are there to try it on pages of your own.
