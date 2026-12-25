---
title: Bounding box in the wrong place on a PDF
description: Dividing by the page size works until a page is turned or cropped. Nine pages, four PDF libraries, and the few lines that put every box right.
date: 2027-03-02
project: review-desk
---

You ask a library where a word is, divide by the size of the page, and draw a box there. It fits. Then comes a page that somebody has turned, and the box marks an empty corner.

I wanted to know how often that division is wrong. So I wrote one red word on a page and made nine files of it. The writing is the same in all nine. Only the few numbers that tell a viewer how to show the page are different.

The PDF engine of Chrome drew each page, and I measured where the red really was. Then I asked four libraries and divided. Where a library counts from the bottom of the page, I counted from the top first.

| Library | Divided by | Right on |
| --- | --- | --- |
| PDF.js 6.5 | `viewport.width`, `viewport.height` | 1 of 9 |
| PyMuPDF 2.3 | `page.rect` | 4 of 9 |
| pdfplumber 0.11 | `page.width`, `page.height` | 5 of 9 |
| pypdf 7.4, the rectangle of a link | `page.mediabox` | 2 of 9 |

This is how far off the boxes were, in hundredths of the page:

| Page | PDF.js | PyMuPDF | pdfplumber |
| --- | --- | --- | --- |
| turned 90° | 52 left, 35 up | 52 left, 7 down | right |
| turned 180° | 39 left, 48 up | 39 left, 47 up | right |
| turned 270° | 5 left, 75 up | 5 left, 33 up | right |
| cropped | 12 right, 13 up | right | 6 right, 1 down |
| cropped, turned 90° | 49 left, 49 up | 58 left, 12 down | 1 left, 6 down |
| cropped, turned 270° | 101 up | 8 left, 40 up | 1 right, 6 up |
| corner is not 0, 0 | 17 left, 6 down | right | 17 left, 6 down |
| unit is 2 | 15 left, 37 down | right | right |

101 up means the box isn't on the page any more.

## Why it happens

A page in a PDF can carry four short notes for the viewer: how big the sheet is (`MediaBox`), which part of it to show (`CropBox`), how far to turn it (`Rotate`), and how long one unit is (`UserUnit`). When somebody turns a page, the program usually changes that one note. The words keep the places they had.

A viewer follows all four. Each library follows some of them, and not the same ones. That is the whole problem.

## PDF.js

`getTextContent` gives the places as they stand in the file, counted from the bottom. The viewport knows all four notes. Send two corners through it, then sort them, because after a turn the first corner is no longer the top left one:

```js
  const [a, b] = [
    view.convertToViewportPoint(corners[0], corners[1]),
    view.convertToViewportPoint(corners[2], corners[3]),
  ];
  const [xs, ys] = [0, 1].map((i) => [a[i], b[i]].sort((m, n) => m - n));
```

[pdfjs.mjs, lines 16 to 20](https://github.com/fardanahmed/review-desk/blob/0a9b5afd406cc1679e9cd4a809043280a52d0c7c/measure/boxes/pdfjs.mjs#L16-L20)

Now divide by the viewport, and it's right on all nine.

## PyMuPDF

It has already taken care of the crop. The turn is left to you, and [its documentation says so](https://pymupdf.readthedocs.io/en/latest/page.html). One matrix does it:

```python
        page = pdf[0]
        box = pymupdf.Rect(page.get_text('words')[0][:4])
        size = page.rect.width, page.rect.height
        return divided(box, *size), divided(box * page.rotation_matrix, *size)
```

[boxes.py, lines 64 to 67](https://github.com/fardanahmed/review-desk/blob/0a9b5afd406cc1679e9cd4a809043280a52d0c7c/measure/boxes/boxes.py#L64-L67)

The first of the two is the plain division, the second one is right.

## Everything else: from the plain numbers

pdfplumber is the other way round. It turns the words and leaves the crop to you. `page.cropbox` looks like the way out, but on a page that is cropped and turned it is wrong too. That is [a known fault](https://github.com/jsvine/pdfplumber/issues/1426), open since November.

pypdf gives you the rectangle of a form field, a link or a comment exactly as it stands in the file.

For both I use one function that needs no library. It takes the rectangle, the part of the page that is shown, and the turn:

```python
def on_page(rect, crop, turn):
    """A rectangle as it stands in the file (points, counted from the bottom left), as shares of the page people see."""
    left, bottom, right, top = map(float, crop)
    corners = [((float(x) - left) / (right - left), (top - float(y)) / (top - bottom)) for x, y in (rect[:2], rect[2:])]
    turned = [{0: (x, y), 90: (1 - y, x), 180: (1 - x, 1 - y), 270: (y, 1 - x)}[turn % 360] for x, y in corners]
    xs, ys = zip(*turned)
    return [min(xs), min(ys), max(xs), max(ys)]
```

[boxes.py, lines 24 to 30](https://github.com/fardanahmed/review-desk/blob/0a9b5afd406cc1679e9cd4a809043280a52d0c7c/measure/boxes/boxes.py#L24-L30)

The answer is a share of the page, from 0 to 1. It fits any zoom: in a web page it's `left: 14%` on top of the picture. For a pypdf rectangle you call it with `page.cropbox` and `page.rotation`. For pdfplumber it takes [a few lines more](https://github.com/fardanahmed/review-desk/blob/0a9b5afd406cc1679e9cd4a809043280a52d0c7c/measure/boxes/boxes.py#L70-L81).

With the right way for each library, all 36 boxes hold the word.

## When Textract, Azure or Google read the page

They don't send places from the file. They send places on the page they saw:

| Reader | Places are in |
| --- | --- |
| [Amazon Textract](https://docs.aws.amazon.com/textract/latest/dg/API_BoundingBox.html) | shares of the page, 0 to 1 |
| [Azure Document Intelligence](https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/concept/analyze-document-response) | inches for a PDF, pixels for a picture |
| Google Document AI | shares, or pixels in `vertices`. A zero is left out |
| Tesseract | pixels of the picture you gave it |

I turn all of them into shares, with the size of the page from the same answer and never with the size of my own picture:

```ts
export function boxAround(points: { x: Json; y: Json }[], size: Size = { width: 1, height: 1 }): Box | null {
  if (!points.length || !size.width || !size.height) return null;
  const xs = points.map(({ x }) => x / size.width!);
  const ys = points.map(({ y }) => y / size.height!);
  const [left, top, right, bottom] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
```

[shape.ts, lines 45 to 49](https://github.com/fardanahmed/review-desk/blob/0a9b5afd406cc1679e9cd4a809043280a52d0c7c/src/lib/readers/shape.ts#L45-L49)

One question stays: did the reader see the page that you show? pdf2image, for example, [draws the whole sheet](https://pdf2image.readthedocs.io/en/latest/reference.html) unless you ask for `use_cropbox=True`, and a browser shows the crop. Somebody on [Microsoft's forum](https://learn.microsoft.com/en-us/answers/questions/2028570/how-come-when-using-the-azure-document-intelligenc) had words in the wrong place on cropped pages, until they removed the crop. Microsoft took the files for a look, and that is where the page ends.

A cheap check: divide width by height, once for the reader's page and once for yours. If the two differ, you are looking at two different pages.

## What I didn't measure

- The cloud readers. I have no account with them.
- Words that are written at an angle on the page.
- How common such pages are. I only know that one is enough.

If you keep one test, take a page that is cropped and turned. [The script](https://github.com/fardanahmed/review-desk/tree/0a9b5afd406cc1679e9cd4a809043280a52d0c7c/measure/boxes) makes all nine files and stops with an error when a box is off.
