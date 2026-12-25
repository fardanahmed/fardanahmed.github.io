---
title: How to extract form fields from a PDF
description: Seven ways to read a filled-in PDF form in Python and JavaScript, checked on the same form. And how to notice when the field and the page say different things.
date: 2027-01-26
project: pdf-form-fields
---

A customer fills in your PDF form and sends it back. If the form still has its fields, you don't need text recognition. The answers are in the file, letter by letter.

I made an order form with 14 fields and read it in the ways people advise.

## The answer that finds nothing

The [most read question about this](https://stackoverflow.com/questions/3984003) has been opened 80,000 times. Its top answer walks through the list of fields with pdfminer:

```python
        fields = resolve1(doc.catalog["AcroForm"])["Fields"]
        return {plain(f.get("T")): plain(f.get("V")) for f in map(resolve1, fields)}
```

[read.py, lines 30 and 31](https://github.com/fardanahmed/pdf-form-fields/blob/4e359f472162d93e3dad31c21f8dd61f34f763b5/read.py#L30-L31)

Its author says that it is for simple cases. Fields can stand in groups, and then this list holds only the groups. On the [W-9 form](https://www.irs.gov/pub/irs-pdf/fw9.pdf) of the US tax office, which has 23 fields, it gives back one entry without a value.

## Seven ways, one form

| Way | Right | What went wrong |
| --- | --- | --- |
| pdfminer, the top answer | 7 of 14 | nothing from inside groups |
| pypdf `get_form_text_fields` | 9 of 14 | text fields only, as it says |
| PyMuPDF `widgets()` | 12 of 14 | "1" for "Express", an empty list |
| pypdf `get_fields` | 13 of 14 | "/1" for "Express" |
| pdf.js `getFieldObjects` | 13 of 14 | one of two choices |
| pdf.js `getAnnotations` | 14 of 14 | nothing |
| pdf-lib `getFields` | 14 of 14 | nothing |

I made the form with pdf-lib, so pdf-lib plays at home.

Two things to look out for:

- **A choice of one.** The file can keep the place in the list (1) and the words (Express) apart. pypdf and PyMuPDF give you the place.
- **A list with two choices.** PyMuPDF gave an empty value for it. That looks like "nothing chosen".

In Python I would take pypdf:

```python
    fields = pypdf.PdfReader(path).get_fields() or {}
    return {name: f.value for name, f in fields.items() if f.field_type}
```

[read.py, lines 39 and 40](https://github.com/fardanahmed/pdf-form-fields/blob/4e359f472162d93e3dad31c21f8dd61f34f763b5/read.py#L39-L40)

The last condition leaves out the groups, which have a name and no value.

## First look at what came back

The same form can come back without its fields. Somebody printed it, or a program flattened it. So ask this first:

```python
    if pdf.is_form_pdf:
        return "fields"
    return "text" if any(page.get_text().strip() for page in pdf) else "picture"
```

[check.py, lines 12 to 14](https://github.com/fardanahmed/pdf-form-fields/blob/4e359f472162d93e3dad31c21f8dd61f34f763b5/check.py#L12-L14)

With "fields" you read the fields. With "text" the answers are ordinary words on the page. Only "picture" needs text recognition, and only there you get values that the software isn't sure about.

Don't skip the first step. When the fields are still there, pdfplumber gives you the questions on the page and none of the answers.

## The field says 1,500, the page says 1,050

A PDF keeps a value and the picture of that value apart. A program can change the first and forget the second. I did that with the total of my form: the field says 1,500.00, and everybody who opens or prints the file may see 1,050.00.

None of the seven ways says a word about it. This does:

```python
    pdf.bake()  # draws every field onto the page, as a reader sees it
    out = []
    for number, name, value, rect in fields:
        shown = pdf[number].get_text(clip=rect)
        if "".join(shown.split()) != "".join((value or "").split()):
            out.append({"field": name, "value": value, "page": shown.strip()})
```

[check.py, lines 26 to 31](https://github.com/fardanahmed/pdf-form-fields/blob/4e359f472162d93e3dad31c21f8dd61f34f763b5/check.py#L26-L31)

It also finds answers that are too long for their box, because the page doesn't show all of them. Which one is right, a person has to say.

If you only need the answers in a spreadsheet, [Stack to Sheet](https://fardanahmed.github.io/stack-to-sheet/) makes this comparison in the browser and asks which of the two is right.

## What I didn't test

My form is one form, made by a program. I left out signatures, passwords and forms that exist only in Adobe's older XFA format. The [scripts, the four files and all results](https://github.com/fardanahmed/pdf-form-fields) are there. `python run.py your-form.pdf` shows what each way sees in yours.
