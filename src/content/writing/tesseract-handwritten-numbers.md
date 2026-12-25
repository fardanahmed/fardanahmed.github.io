---
title: Can Tesseract read handwritten numbers?
description: I gave 1,680 handwritten numbers from real forms to three free programs. Tesseract got 18 % right, PP-OCRv6 got 94 %. How to run it on your own.
date: 2027-03-23
project: handwritten-numbers
---

Not well. I took 1,680 numbers that people had written on real paper forms, and Tesseract got 307 of them right, or 18 %. PP-OCRv6, which is also free, got 1,580 on the same pictures, or 94 %. A third program, TrOCR, came to 80 %. All ran on an ordinary computer without a graphics card.

Five of the numbers, one of them wrong in both:

| Written | Tesseract | PP-OCRv6 |
| --- | --- | --- |
| 77957 | 77957 | 77957 |
| 622 | 75 | 622 |
| 124158 | 158 | 124158 |
| 949548 | 9997538 | 949548 |
| 58670 | 772 | 58270 |

To run it on your own numbers you need Python:

1. Download the [handwritten-numbers repository](https://github.com/fardanahmed/handwritten-numbers): press "Code", then "Download ZIP".
2. Make a folder `data` in it, and in that a folder `mine`. Put your pictures there as PNG files. One picture holds one number, cut out close to the writing. Mine were black on white and about 80 pixels high.
3. Open a terminal in the folder of the repository. Run `pip install numpy onnxruntime opencv-python-headless rapidocr==3.10.1`, then `python read.py PP-OCRv6_rec_small mine`.

The answers are in `data/read-PP-OCRv6_rec_small-mine-digits.json`. For each picture there is the number and how sure the program is, from 0 to 1.

## What I tested

The American standards office NIST once asked thousands of people to copy printed numbers into the boxes of a form. So for every box it is known what should be in it. I picked 60 forms at random. Each has 28 boxes: 25 numbers of two to six digits, and three times the row 0123456789.

A number counts as right only when every digit is right. Spaces and other signs are taken out before I compare.

| Reader | Right, of 1,680 |
| --- | --- |
| PP-OCRv6 small, digits only | 1,580 |
| PP-OCRv6 small, all signs | 1,568 |
| TrOCR small, digits only | 1,344 |
| TrOCR small, all signs | 1,130 |
| Tesseract, digits only | 307 |
| Tesseract, all signs | 252 |

Tesseract ran as tesseract.js 7 with its English model. It is made for print. I tried nine other settings on 560 of the numbers, and the best got 24 % right. That try is not in the repository. I didn't test the command line version. TrOCR is made for handwriting, but it learned from whole lines of text.

## Let it choose from digits only

If a box can only hold digits, don't let the program answer with letters. In Tesseract this is a setting:

```js
    await worker.setParameters({ tessedit_pageseg_mode: '7', tessedit_char_whitelist });
```

[tesseract.mjs, line 10](https://github.com/fardanahmed/handwritten-numbers/blob/bc91dd480c20ec16eb1ca3ce86f6c2aeaa58be9d/tesseract.mjs#L10)

Here `7` means that the picture is one line, and `tessedit_char_whitelist` is `0123456789`.

RapidOCR, the package that brings the PP-OCR models, has no such setting in version 3.10.1. But the model gives a score to every sign it knows, so you can throw away all others before you take the best one:

```python
    if allowed:
        keep = [0] + [signs.index(sign) for sign in allowed]
        scores = scores[:, keep] / scores[:, keep].sum(axis=1, keepdims=True)
        signs = [signs[i] for i in keep]
```

[read.py, lines 25 to 28](https://github.com/fardanahmed/handwritten-numbers/blob/bc91dd480c20ec16eb1ca3ce86f6c2aeaa58be9d/read.py#L25-L28)

So `C529` becomes 6529 and `18S2` becomes 1852. If you only delete the letter afterwards, you get 529. With PP-OCRv6 this repaired 12 numbers and broke none. With TrOCR it repaired 248 and broke 34.

Sign number 0 in the list is not the digit. It stands for "nothing here", and it has to stay. The model reads the picture in narrow steps, and one digit often fills several of them. Two equal digits count as two only when there is "nothing" between them:

```python
    # Sign 0 means "nothing here", and the same sign twice in a row is one sign.
    steps = [i for i, sign in enumerate(best) if sign and (i == 0 or sign != best[i - 1])]
```

[read.py, lines 30 and 31](https://github.com/fardanahmed/handwritten-numbers/blob/bc91dd480c20ec16eb1ca3ce86f6c2aeaa58be9d/read.py#L30-L31)

## What a person still has to look at

100 numbers were wrong, and the program doesn't say which. It does say how sure it is, and often you know how many digits there have to be. The script takes a number only when the program is sure enough and, if you want, the length is right:

```python
        taken = [n for n in right if readings[best][n][0] and readings[best][n][1] >= limit]
        if length:
            taken = [n for n in taken if len(readings[best][n][0]) == len(right[n])]
```

[score.py, lines 40 to 42](https://github.com/fardanahmed/handwritten-numbers/blob/bc91dd480c20ec16eb1ca3ce86f6c2aeaa58be9d/score.py#L40-L42)

This is what is left for a person:

| Take it when | To look at | Wrong ones you miss |
| --- | --- | --- |
| there is an answer | 10 | 90 |
| 95 % sure | 102 | 47 |
| 98 % sure | 161 | 29 |
| 98 % sure, right length | 167 | 23 |
| 99 % sure, right length | 210 | 17 |

With 98 % and the length, somebody looks at every tenth number, and 23 of 1,680 are still wrong. I picked these limits on the same numbers, so on your forms they may do worse. The program was more than 99.9 % sure of nine of its mistakes. So where a wrong digit costs money, compare with something else as well: the total on the form, or a list of customers.

## Where the mistakes were

26 of the 60 forms were read without a mistake. One form alone has 23 of the 100, because its pen was running dry. If you hand out the form yourself, check the pens.

I looked at all 100. Six times the person had written a wrong number, and five boxes were empty.

## What I didn't test

Photos, names and words, writers from outside the USA, and paid services. The forms are clean scans with one number to a box.

The [scripts and all counts](https://github.com/fardanahmed/handwritten-numbers) are there. The forms belong to [NIST Special Database 19](https://doi.org/10.18434/T4H01C), so a script fetches them from NIST.
