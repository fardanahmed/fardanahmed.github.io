---
title: How to fill a PDF form in Python
description: Seven libraries filled the same form. The usual pdfrw snippet saved all eight answers and showed two of them. What works, in five lines of Python.
date: 2027-04-13
project: pdf-form-fields
---

If your PDF has real form fields, five lines are enough. Run `pip install pypdf`, then:

```python
from pypdf import PdfReader, PdfWriter

print(list(PdfReader('empty.pdf').get_fields()))  # the names of the fields

pdf = PdfWriter(clone_from='empty.pdf')
pdf.update_page_form_field_values(None, {'name': 'Zoë Tomás', 'total': '1,050.00', 'insured': '/Yes'})
pdf.write('filled.pdf')
```

[fill_one.py, lines 1 to 7](https://github.com/fardanahmed/pdf-form-fields/blob/0ed3758a5ce08abe0aac6b346b6ebc07c1428c48/example/fill_one.py#L1-L7)

`None` means all pages. A tick box wants the name of its ticked state, and that is mostly `/Yes`. For a choice of several, ask the form for the names:

```python
print(PdfReader('empty.pdf').get_fields()['delivery']['/_States_'])
```

[fill_one.py, line 9](https://github.com/fardanahmed/pdf-form-fields/blob/0ed3758a5ce08abe0aac6b346b6ebc07c1428c48/example/fill_one.py#L9)

For the choice Express, one of my two test forms lists `/Express` and the other one `/1`.

Many answers to this question use other libraries, and some of those leave you with a form that looks empty. So I filled the same form with seven of them and looked at it in three PDF readers.

## Saved is not shown

A form field holds its answer twice: once as a value and once as a drawing of that value. A person sees the drawing. A program that writes only the value gives you a file that holds every answer and shows none of the text.

That is what the usual snippet with pdfrw does:

```python
        if field.FT != '/Btn':
            field.V = pdfrw.PdfString.from_unicode(value)
```

[fill.py, lines 48 and 49](https://github.com/fardanahmed/pdf-form-fields/blob/cc25bded8f8b5bfa7013bbf83c9429e068db0fe2/fill.py#L48-L49)

My form had eight answers: a name, an order number, a date, an amount, two lines of notes, a country from a list, a choice of three and a tick. pdfrw saved all eight. In Chrome's reader I saw the choice and the tick. The text boxes were empty, and the country was worse than empty: Portugal was saved, and the page still said Pakistan.

## Seven libraries

The form exists twice, made with reportlab and with pdf-lib, because programs build forms differently. I looked at each result with PDFium, which Chrome uses, with pdf.js, which Firefox uses, and with MuPDF.

| Library | Form from reportlab | Form from pdf-lib |
| --- | --- | --- |
| pypdf | all 8 shown | all 8 shown |
| PyMuPDF | all 8 shown | all 8 shown |
| pdf-lib (JavaScript) | all 8 shown | all 8 shown |
| PyPDFForm | pdf.js shows only 3 | pdf.js shows only 3 |
| PyPDFForm with need_appearances | all 8 shown | all 8 shown |
| pdfrw, only the value | 2 shown | 2 shown |
| pdfrw with NeedAppearances | all 8 shown | all 8 shown |
| fillpdf | MuPDF shows only 3 | saves nothing, gives no error |
| pikepdf | all 8, but Zoë Tomás became Zo? Tom?s | stops with an error |

## One switch for pdfrw and PyPDFForm

A PDF can ask the reader to draw the answers itself. In pdfrw it's this line:

```python
        pdf.Root.AcroForm.NeedAppearances = pdfrw.PdfObject('true')
```

[fill.py, line 55](https://github.com/fardanahmed/pdf-form-fields/blob/cc25bded8f8b5bfa7013bbf83c9429e068db0fe2/fill.py#L55)

PyPDFForm has a setting for it, and `ask` is `True` here:

```python
    pdf = PdfWrapper(form, need_appearances=ask)
```

[fill.py, line 87](https://github.com/fardanahmed/pdf-form-fields/blob/cc25bded8f8b5bfa7013bbf83c9429e068db0fe2/fill.py#L87)

On the form from pdf-lib it also wants `0` for the tick, not `True`.

All three readers then drew the answers. But a program that only takes the drawings out of the file, for example to print it, may not. I'd rather have the drawing in the file.

## Names with other letters

I filled the form again for Łukasz Żółć. pypdf and PyMuPDF showed the name right in all three readers. With the switch, pdf.js drew wrong letters, such as "Łukasz {ół". pdf-lib stopped with an error, because its standard font has no Ł. pikepdf drew "?ukasz ????" and said nothing.

Try the longest and the strangest name you have before you send out a hundred forms.

## A hundred forms from a list

Save the list as a CSV file. The first row holds the names of the fields. A tick is `/Yes`, and a choice is the name the form lists, with its slash, such as `/Express`. A wrong name gives no error and picks nothing.

```python
import csv
from pypdf import PdfWriter

with open('people.csv', encoding='utf-8-sig', newline='') as file:
    for number, row in enumerate(csv.DictReader(file), 1):
        pdf = PdfWriter(clone_from='empty.pdf')
        pdf.update_page_form_field_values(None, row)
        pdf.write(f'filled-{number}.pdf')
```

[fill_list.py, with a list to try](https://github.com/fardanahmed/pdf-form-fields/blob/0ed3758a5ce08abe0aac6b346b6ebc07c1428c48/example/fill_list.py#L1-L8)

Open the empty form again for each person, as here. Then no answer of one person can end up in the form of the next.

## pypdf or PyMuPDF

Both got everything right. With PyMuPDF you go through the boxes, and each one is drawn when you call `update`:

```python
        box.field_value = value
        box.update()
```

[fill.py, lines 81 and 82](https://github.com/fardanahmed/pdf-form-fields/blob/cc25bded8f8b5bfa7013bbf83c9429e068db0fe2/fill.py#L81-L82)

I'd start with pypdf. Its licence is BSD, so it can go into a closed program. PyMuPDF is under the AGPL, or you buy a licence.

## What I didn't test

Acrobat and Preview on a Mac. Forms made with Adobe LiveCycle, which often have no normal fields. And lists where several entries can be chosen: pypdf stopped with an error when I tried one that pdf-lib had made.

The [script, both forms and all results](https://github.com/fardanahmed/pdf-form-fields#an-empty-form-filled-by-a-program) are public. Run it on your own form and open the result before you send it. For the way back, from filled forms to a list of answers, there is [another article](/writing/extract-form-fields-from-pdf/).
