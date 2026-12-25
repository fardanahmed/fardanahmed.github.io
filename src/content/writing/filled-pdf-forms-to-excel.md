---
title: Filled PDF forms to Excel, without Acrobat
description: One short script puts a folder of filled PDF forms into a spreadsheet. Opened as a CSV file, 19 of my 53 answers had changed. How to keep them as typed.
date: 2027-03-16
project: pdf-form-fields
---

People send your form back as a PDF, and you want one row for each person. If the forms still have their fields, you don't need Acrobat for that, and nobody has to type anything again.

The short way is a page I made for this, [Stack to Sheet](https://fardanahmed.github.io/stack-to-sheet/). Drop the forms there and download the Excel file. The forms stay on your computer.

If you'd rather have a script that you can read and change, you need Python:

1. Open [to_table.py](https://github.com/fardanahmed/pdf-form-fields/blob/3edb46ef4b2f7c6b07330fc6e688e5f30154741c/to_table.py) and press "Download raw file".
2. Put it beside the folder with your forms, and open a terminal there.
3. Run `pip install pypdf openpyxl`, then `python to_table.py forms answers.xlsx`. Here `forms` is the name of your folder.

The rest is about what can go wrong. I put the 53 answers of my own test forms into a CSV file and opened it, and 19 of them had changed.

## One row for each form

I made a folder the way it arrives by mail: six filled forms, one that was printed to PDF, one damaged file and one with a password. Everything in it is made up.

The script reads the fields with pypdf, and their names become the columns:

```python
    fields = reader.get_fields()
    if not fields:
        raise ValueError('has no fields, only a page')
    return {name: text(field) for name, field in fields.items() if '/FT' in field}
```

[to_table.py, lines 14 to 17](https://github.com/fardanahmed/pdf-form-fields/blob/3edb46ef4b2f7c6b07330fc6e688e5f30154741c/to_table.py#L14-L17)

The second and third line are for the form that was printed. It looks filled in, but its fields are gone. Without that check you get an empty row, and it looks as if somebody left everything blank.

A choice can come out as a number. On another form of mine "Express" was `1`, because that form numbers its choices and keeps their words in a separate list. So the script looks them up:

```python
    name, words = value[1:], field.get('/Opt', [])
    return str(words[int(name)]) if name.isdigit() and int(name) < len(words) else name
```

[to_table.py, lines 29 and 30](https://github.com/fardanahmed/pdf-form-fields/blob/3edb46ef4b2f7c6b07330fc6e688e5f30154741c/to_table.py#L29-L30)

## The files that can't be read

A simple script stops at the first damaged file. If you tell it to skip those, a person is missing from your list and nobody knows.

```python
        try:
            rows.append((file.name, answers(file)))
        except Exception as error:
            problems.append((file.name, str(error)))
```

[to_table.py, lines 37 to 40](https://github.com/fardanahmed/pdf-form-fields/blob/3edb46ef4b2f7c6b07330fc6e688e5f30154741c/to_table.py#L37-L40)

The problems go on a second sheet, each with its reason. My folder gives six rows and three problems: no fields, damaged, needs a password. For the damaged one pypdf also prints `EOF marker not found`, and you can ignore that. Six and three are nine, and nine files came in. Do that sum with your own folder.

## What the spreadsheet changes

This is what I saw when I opened the CSV file in LibreOffice:

| On the form | In the sheet |
| --- | --- |
| member number `00417` | 417 |
| room `2E5` | 200000 |
| phone `+442079460091` | 442079460091 |
| card `6340120098765432109` | 6.34012009876543E+018 |
| note `=see letter` | Err:509 |

The spreadsheet takes them for numbers and formulas. The end of the card number isn't hidden, it is gone.

With dates switched on and the program set to English (UK), children aged `3-5` became 3 May.

I don't have Excel here. Microsoft says of it that it "automatically removes leading zeros" and keeps 15 digits of a number, on its page about [leading zeros and large numbers](https://support.microsoft.com/en-us/office/keeping-leading-zeros-and-large-numbers-1bf7b935-36e1-4985-842f-5dfa51f85fe7).

I wrote the same answers in several ways and counted. The lines with pandas and openpyxl are for people who write their own script:

| Way | Changed, of 53 |
| --- | --- |
| CSV, opened | 19 |
| CSV, opened, dates on, English (UK) | 27 |
| pandas `read_csv`, then `to_excel` | 12 |
| openpyxl `append` | 1 |
| CSV, every column set to Text | 0 |
| the script | 0 |

Two of the 19 and five of the 27 do no harm. They are the same amount or date, written differently.

## Keep every answer as text

The script writes an Excel file, and these two lines do the work:

```python
                cell.value, cell.number_format = value, '@'
                cell.data_type = 's'
```

[to_table.py, lines 56 and 57](https://github.com/fardanahmed/pdf-form-fields/blob/3edb46ef4b2f7c6b07330fc6e688e5f30154741c/to_table.py#L56-L57)

The first line marks the cell as text. The second is for `=see letter`, because openpyxl takes everything that begins with `=` for a formula. If strangers fill in your form, you don't want their formulas in your file.

There is a price: you can't add up a column of text. Turn the one column you need into numbers yourself, after you have looked at it. An amount like `1.234` [can mean two things](/writing/convert-string-with-comma-to-number/).

## If you only have the CSV file

Import it instead of opening it. In Excel that is Data, then From Text/CSV, and there you set the columns to Text. Microsoft's page, linked above, has the steps.

LibreOffice asks you when you open the file. Mark all columns and choose Text. That kept all 53 answers.

## The same forms on the page

I dropped the same nine files onto Stack to Sheet. The six forms became six rows, and it said for each of the other three why it can't read it. Dates and amounts arrived as real dates and numbers, everything else as it was typed. It asked me two things: whether 1.234 is one thousand or a bit more than one, and what to do with "after Easter" in a column of dates.

## What I didn't test

Excel itself, scanned forms, and forms made with Adobe LiveCycle. A scan has no fields, so it needs text recognition first. I also picked answers that spreadsheets are known to change, so your count will be different.

The [script, the nine files and all counts](https://github.com/fardanahmed/pdf-form-fields) are there. To count again you also need LibreOffice and `pip install pandas`, then run `python measure_table.py`.
