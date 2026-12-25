---
title: Merge filled PDF forms, keep the answers
description: I joined three filled PDF forms in eight ways. Three keep every answer. With three others the pages look right, and pypdf finds two answers of six, or none.
date: 2027-02-16
project: pdf-form-fields
---

Twelve people send back your form. You join the twelve files into one, to print it or to put it away. Later somebody wants the answers in a spreadsheet.

The joined file looks right on every page. A program that reads it finds one person.

I wanted to know when that happens, so I joined three small filled forms in eight ways and looked for the answers.

## Eight ways to join them

Each form has a name, an amount and a tick box. That makes six written answers. I read the joined file with `get_fields` from pypdf.

| Way | Answers found | On the pages |
| --- | --- | --- |
| pypdf `add_form_topname`, then `append` | 6 of 6 | right |
| PyMuPDF `insert_pdf` | 6 of 6 | right |
| pikepdf `add_pages_from` | 6 of 6 | right |
| pypdf `append` | 2 of 6 | right |
| pikepdf `pages.extend` | none | right |
| pdf-lib `copyPages` | none | right |
| pypdf `add_page` | none | right or empty |
| PDFium `import_pages` | none | right or empty |

The three in the middle are the dangerous ones. You open the file, everything is there, and you delete the originals.

## Why the answers get lost

A PDF keeps one list of its fields, apart from the pages. Copy only the pages, and the list stays behind. That is what happens in the four ways that find nothing.

`append` brings the list along. But the same form three times means the same field names three times, and in a PDF one name stands for one field. pypdf gives you one value for each name, the last one.

So each form needs names of its own before it goes in:

```python
    for n, form in enumerate(forms, 1):
        reader = pypdf.PdfReader(form)
        reader.add_form_topname(f"form{n}")
        pdf.append(reader)
```

[join.py, lines 65 to 68](https://github.com/fardanahmed/pdf-form-fields/blob/4cac0553aae78f12d29fc831be0bd55b38017065/join.py#L65-L68)

The applicant of the second form is then called `form2.applicant`. You know which form an answer came from, and that is why I like this one best.

pikepdf does it by itself, if you take the right one of its two ways:

```python
    for form in forms:
        pdf.add_pages_from(pikepdf.open(form))
```

[join.py, lines 88 and 89](https://github.com/fardanahmed/pdf-form-fields/blob/4cac0553aae78f12d29fc831be0bd55b38017065/join.py#L88-L89)

The names become `applicant`, `applicant+1` and `applicant+2`. The other way, `pages.extend`, loses the list. It is also the only one of the eight that warned me.

PyMuPDF gives new names too:

```python
    for form in forms:
        pdf.insert_pdf(pymupdf.open(form))
```

[join.py, lines 74 and 75](https://github.com/fardanahmed/pdf-form-fields/blob/4cac0553aae78f12d29fc831be0bd55b38017065/join.py#L74-L75)

Here the second applicant is called `applicant [26]` in one file and `applicant [29]` in another. If you look for names later, cut off that number.

## When the pages come out empty

With `add_page` and `import_pages` I got white pages in Chromium. No answers and no boxes, although the answers had been there before.

It depends on the program that made the form. Some keep a field and its box on the page as two objects, and then the box comes along without its field. My forms from pdf-lib and PyMuPDF are like that. Those from ReportLab have both in one object, and their pages stayed right.

So a test with one form of your own doesn't tell you much about the forms of other people.

## The file is joined already

If you can still see the answers and nobody has flattened the file, they are still in the boxes. Don't ask for the list, go through the boxes page by page:

```python
    with pymupdf.open(file) as pdf:
        boxes = [box.field_value for page in pdf for box in page.widgets()]
```

[join.py, lines 119 and 120](https://github.com/fardanahmed/pdf-form-fields/blob/4cac0553aae78f12d29fc831be0bd55b38017065/join.py#L119-L120)

This found all six answers in every file whose pages looked right, also in those where the list was gone.

## Better: read first, join later

If you need the answers in a table, read each file by itself before you join anything. One file is one row. I compared [seven ways to read a form](/writing/extract-form-fields-from-pdf/) in another article.

And keep the originals until you have counted the rows.

## What I didn't test

Acrobat, pdftk and qpdf on its own. All my forms have the same three fields, so I can't say what happens with a mixed stack. The [script and all counts](https://github.com/fardanahmed/pdf-form-fields) are there, `python join.py` runs it again.
