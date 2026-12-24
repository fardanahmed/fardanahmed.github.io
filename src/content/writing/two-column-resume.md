---
title: Do two-column resumes get read wrong?
description: I put one made-up resume into eight PDF files and read each of them in eleven ways. Some readers mixed the columns every time, others almost never did.
date: 2027-01-05
project: one-column
---

People who write about resumes often say to avoid two columns, because software reads straight across the page and mixes the two sides. I wanted to see it happen.

So I made up a resume and saved it as eight PDF files with the same words in them: two with one column, six with two. Then I took the text out again in eleven ways.

## The same file, read twice

This is what pdfplumber, a Python library, gave me for one of the two-column files:

```text
Alex Rivera
Contact Experience
alex.rivera@example.com Backend Developer, Example Logistics, March 2024 to present
Springfield, open to remote work Built the parcel tracking API in Go. Answers came back in 120 ms instead of
480 ms.
```

[pdfplumber.txt, lines 1 to 5](https://github.com/fardanahmed/one-column/blob/597509c390a1acf7880c039c129dbe4144278d75/measure/output/web-side-by-side/pdfplumber.txt#L1-L5)

The headings Contact and Experience share a line, and so do the email address and the job. Apache Tika read the same file like this:

```text
Contact
alex.rivera@example.com

Springfield, open to remote work

Skills
Python, Go and TypeScript
```

[Apache Tika.txt, lines 3 to 9](https://github.com/fardanahmed/one-column/blob/597509c390a1acf7880c039c129dbe4144278d75/measure/output/web-side-by-side/Apache%20Tika.txt#L3-L9)

Nothing is mixed. A PDF holds pieces of text, and each piece has a place on the page. Tika takes them in the order they are stored, and the browser that made this file had stored the whole left column first. pdfplumber goes by the place: what stands at the same height becomes one line.

## All eleven

A file counts as read right when every job, sentence and contact line is in one piece, and every heading is followed by its own text.

| Reader | Two-column files read right, of 6 |
| --- | --- |
| pdftotext | 6 |
| Apache Tika, PDF.js, PDFium, PyMuPDF, pypdf | 5 each |
| pdfminer.six, pdfplumber | 0 |
| pdftotext, PyMuPDF and pypdf, each in a second mode | 0 |

All eleven read both one-column files right, and none of them lost a word. Only the order breaks.

The last row surprised me. These are three programs from the top of the table with one setting changed. `sort=True` in PyMuPDF, or a layout mode in the other two, makes them go by the place on the page:

```python
    "PyMuPDF": mupdf,
    "PyMuPDF, sorted": lambda p: mupdf(p, sort=True),
```

[measure/read.py, lines 55 and 56](https://github.com/fardanahmed/one-column/blob/597509c390a1acf7880c039c129dbe4144278d75/measure/read.py#L55-L56)

So "can this software read two columns" depends on how somebody set it up.

## The file that broke ten of them

One of the six is a table with a row for every line, which keeps the left and the right side level. On the page it's an ordinary two-column resume. In the file the text goes left, right, left, right. PDF.js, which had read the other five right, gave me this:

```text
Contact Experience
alex.rivera@example.com Backend Developer, Example Logistics, March 2024 to
present
Springfield, open to remote work Built the parcel tracking API in Go. Answers came back
in 120 ms instead of 480 ms.
```

[PDF.js.txt, lines 2 to 6](https://github.com/fardanahmed/one-column/blob/597509c390a1acf7880c039c129dbe4144278d75/measure/output/doc-rows/PDF.js.txt#L2-L6)

Only pdftotext put it back in order.

## What hiring software does

I don't know. I tested none of it, and which reader a company's software uses is mostly not public.

Open code can be looked up. OpenResume, the resume parser with the most stars I found on GitHub, takes the text from PDF.js and [keeps the order of the file](https://github.com/xitanggg/open-resume/blob/4f8255a2c763479837f69f1dccf2a3338730cd79/src/app/lib/parse-resume-from-pdf/read-pdf.ts). pyresparser takes it from pdfminer [with the default settings](https://github.com/OmkarPathak/pyresparser/blob/a66f25b583f2dd8dbd18f419321eed57b04a006e/pyresparser/utils.py#L41-L46). In my test the first got five of the six files right and the second got none.

## What I would send

One column, whenever a website asks for a file. It was the only kind that all eleven read right, and nobody tells you which reader is waiting. If a person gets it by email, two columns are fine.

You can look at your own file in both ways:

```bash
pip install pypdf pdfplumber
python -c "import pypdf; print(pypdf.PdfReader('resume.pdf').pages[0].extract_text())"
python -c "import pdfplumber; print(pdfplumber.open('resume.pdf').pages[0].extract_text())"
```

[measure/read.py, lines 30 to 46, has the same two calls](https://github.com/fardanahmed/one-column/blob/597509c390a1acf7880c039c129dbe4144278d75/measure/read.py#L30-L46)

The first goes by the order in the file, the second by the place on the page. If both come out readable, your file is fine with both kinds. Without Python, [One Column](https://fardanahmed.github.io/one-column/) draws the first of the two in your browser, and the file stays on your computer.

This was one short resume on one page. LibreOffice and Chromium made the files. I didn't try Word itself or a design tool such as Canva, and those can store the text in another order. The [files, the output and the script](https://github.com/fardanahmed/one-column/tree/597509c390a1acf7880c039c129dbe4144278d75/measure) are there to try your own.
