---
title: Check if a PDF is scanned, in Python
description: Seven checks that people use to tell a scanned PDF from one with text, tried on 145 real files. The shortest one did well, and one stopped working in 2021.
date: 2027-04-27
project: pdf-form-fields
---

Ask each page for its text. If nothing comes back, the page needs OCR. Run `pip install pypdfium2`, then:

```python
import sys
from pathlib import Path

import pypdfium2
import pypdfium2.raw as raw


def no_text(page):
    return not page.get_textpage().get_text_bounded().strip()
```

[needs_ocr.py, lines 1 to 9](https://github.com/fardanahmed/pdf-form-fields/blob/8ae79afaf354c9e615439900aee84c1113dd3fd2/example/needs_ocr.py#L1-L9)

Ask page by page and not once for the whole file. A contract can have ten pages with text and a signed one that somebody scanned. This goes through a folder:

```python
    for path in sorted(Path(sys.argv[1]).glob('*.pdf')):
        try:
            for number, page in enumerate(pypdfium2.PdfDocument(path), 1):
                print(path.name, number, 'needs OCR' if no_text(page) else 'has text')
        except pypdfium2.PdfiumError as error:
            print(path.name, error)
```

[needs_ocr.py, lines 19 to 24](https://github.com/fardanahmed/pdf-form-fields/blob/8ae79afaf354c9e615439900aee84c1113dd3fd2/example/needs_ocr.py#L19-L24)

I thought I could do better than that. So I collected the checks that people advise, wrote my own, and tried them all.

## 145 real files

I used the public test files of three PDF projects: pypdf, OCRmyPDF and pdfplumber. They are full of odd cases, because many came in with a bug report. A language model got a picture of page 1 of each file and the first lines of its text, and said if the words can be read out. It didn't see what the checks had said.

31 pages need OCR and 96 have their text. The other 18 have no words at all or are a mix. Two of the seven checks do the same as another one in a different library, so the table has five rows.

| The page needs OCR if | Scans missed, of 31 | Text called a scan, of 96 |
| --- | --- | --- |
| it has no text | 7 | 0 |
| no font is named in the page | 7 | 2 |
| text covers less than 1 % of it | 3 | 21 |
| it has under 100 letters and a picture | 3 | 8 |
| `extract_text()` is `None` | 31 | 0 |

The third one is a popular answer on Stack Overflow. It calls a page with one short line a scan, and there are many of those.

The fourth one is mine. I wrote it after I had seen where the first one fails, so its numbers are a little too good.

## The check that stopped working

This one is advised for pdfplumber:

```python
        return pdf.pages[0].extract_text() is None
```

[scanned.py, line 124](https://github.com/fardanahmed/pdf-form-fields/blob/8ae79afaf354c9e615439900aee84c1113dd3fd2/scanned.py#L124)

It was right until version 0.6.0 of December 2021. Since then a page without text gives an empty string and not `None`. So this says "has text" to every scan, and there's no error. Write `not page.extract_text().strip()` and it does as well as the first check.

## What the short check misses

I looked at the seven pages it missed.

Three hold letters that nobody can use. The page says "Phone", and the program reads `"7+%-`. The font in the file doesn't say which letter a shape stands for.

Three hold a few letters, and the rest is in a picture: a date, a heading, or a line from the program that made the file. A scan with a stamp like "Received 3 April" is the same case. The last one is a chart that an OCR program had read badly.

For that second kind, this one helps:

```python
def little_text(page):
    letters = len(page.get_textpage().get_text_bounded().strip())
    picture = any(thing.type == raw.FPDF_PAGEOBJ_IMAGE for thing in page.get_objects())
    return letters == 0 or letters < 100 and picture
```

[needs_ocr.py, lines 12 to 15](https://github.com/fardanahmed/pdf-form-fields/blob/8ae79afaf354c9e615439900aee84c1113dd3fd2/example/needs_ocr.py#L12-L15)

## Which one to take

It depends on which mistake costs you more.

If you call a page with text a scan, OCR runs for nothing. That costs a few seconds, and the text may get a little worse. If you miss a scan, you lose what is on it and nobody tells you.

For a pile of invoices or contracts I'd take `little_text`. For a search over a million clean files, `no_text`.

Both say that an empty page needs OCR. That does no harm.

## What I didn't test

I only looked at page 1 of each file. No check here finds a page full of junk text. And a page can have good text and a scanned table beside it. Then one answer for the whole page is wrong either way.

If a scan went through an OCR program before, it has text, with the mistakes of that program. How sure you can be of such text is in [this article](/writing/tesseract-confidence-score/).

The [seven checks, the labels and the names of all files](https://github.com/fardanahmed/pdf-form-fields#does-a-page-need-ocr) are public.
