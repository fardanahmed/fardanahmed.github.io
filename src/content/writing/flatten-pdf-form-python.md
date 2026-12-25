---
title: How to flatten a PDF form in Python
description: Six libraries made the same filled form flat. Two kept every answer, one lost the radio button, and one flattened nothing. The code that works.
date: 2027-04-20
project: pdf-form-fields
---

A flat form is an ordinary page. The answers are printed on it, and nobody can type into a box any more. Run `pip install pypdfium2 pypdf`, then:

```python
import pypdfium2
from pypdf import PdfReader

pdf = pypdfium2.PdfDocument('filled.pdf')
pdf.init_forms()
for page in pdf:
    page.flatten()
pdf.save('flat.pdf')

print(PdfReader('flat.pdf').get_fields())  # None: no field is left
```

[flatten_one.py](https://github.com/fardanahmed/pdf-form-fields/blob/e9631b20c96610b21079c4eab10eb9cc2a652fff/example/flatten_one.py#L1-L10)

Don't leave out `init_forms`: without it, `flatten` stops with an error.

With PyMuPDF (`pip install pymupdf`) it's shorter:

```python
import pymupdf

pdf = pymupdf.open('filled.pdf')
pdf.bake()
pdf.save('flat.pdf')
```

[flatten_pymupdf.py](https://github.com/fardanahmed/pdf-form-fields/blob/e9631b20c96610b21079c4eab10eb9cc2a652fff/example/flatten_pymupdf.py#L1-L5)

pypdfium2 has a free licence. PyMuPDF is under the AGPL, or you buy a licence.

## What six libraries left on the page

I filled a form with eight answers: five text boxes, a country from a list, a choice of three and a tick. I made the empty form twice, with reportlab and with pdf-lib, and filled each one with pypdf and with pdf-lib. Then I flattened them and counted the answers that a person can still see in PDFium (Chrome), pdf.js (Firefox) and MuPDF.

| Library | Filled with pypdf | Filled with pdf-lib |
| --- | --- | --- |
| pypdfium2 | all 8 | all 8 |
| PyMuPDF | all 8 | all 8 |
| pikepdf | not flat, see below | all 8 |
| pdf-lib (JavaScript) | the choice is lost, on one form the tick too | all 8 |
| pypdf | the choice is lost | the choice is lost |
| fillpdf | not flat | not flat |

## The choice that disappears

pypdf can flatten while it fills:

```python
    pdf.update_page_form_field_values(None, answers, auto_regenerate=False, flatten=True)
    pdf.remove_annotations(subtypes='/Widget')
```

[flatten.py, lines 25 and 26](https://github.com/fardanahmed/pdf-form-fields/blob/e9631b20c96610b21079c4eab10eb9cc2a652fff/flatten.py#L25-L26)

The text, the list and the tick were fine. But the three circles of the choice were all empty, and there was only a warning in the log: "already added to page resources". Each circle has its own drawing in the file. pypdf gives all three drawings the same name, so the page gets the first one three times. That was version 7.4.2.

If your form has no radio buttons, pypdf is enough. If it has some, fill it with pypdf and flatten it with pypdfium2.

## Read-only is not flat

fillpdf has a function called `flatten_pdf`. After it ran, all ten boxes were still in the file. By default it only marks them as read-only. With `as_images=True` it turns the pages into pictures instead, so nobody can search or copy the text. That way needs Poppler, and I didn't test it. Some answers on Stack Overflow do the same by hand and set `Ff` to 1.

A PDF viewer then stops you from typing. Any program can take the mark away again, and the answers are still fields.

## pikepdf needs the switch off

pypdf sets a switch in the file, `NeedAppearances`, that asks the reader to draw the answers again. While it is on, pikepdf leaves the fields as they are. Turn it off first:

```python
            pdf.Root.AcroForm.NeedAppearances = False
```

[flatten.py, line 39](https://github.com/fardanahmed/pdf-form-fields/blob/e9631b20c96610b21079c4eab10eb9cc2a652fff/flatten.py#L39)

After that, `pdf.flatten_annotations()` kept all eight. That works because pypdf also saves the drawings. For a file without them, read on.

## When the answers were never drawn

Most of these libraries copy the drawings that are saved in the file. Some programs save an answer and no drawing, for example the usual snippet with pdfrw. I flattened such a file with PyMuPDF: the text boxes were empty, the country was the old one, and the fields with the right answers were gone.

Looking at the filled form first isn't enough. With `NeedAppearances` a viewer draws the answers itself, so all eight are on your screen, and `bake()` still kept only two. pypdfium2 kept all eight of that file. So flatten with pypdfium2, and open the flat file before you send it. How to fill the form so that the answers show is in [this article](/writing/how-to-fill-pdf-form-python/).

Keep the filled form too. There is no way back from the flat one.

## What I didn't test

Acrobat and pdftk, which many people use for this. Forms with a signature: changing the file after signing breaks the signature. And both of my forms are small and have one page.

The [script, the forms and all results](https://github.com/fardanahmed/pdf-form-fields#a-filled-form-made-flat) are public.
