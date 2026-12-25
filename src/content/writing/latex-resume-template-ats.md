---
title: Are LaTeX resume templates ATS friendly?
description: I put one made-up resume into ten popular LaTeX templates and read each PDF in eleven ways. One was always right. The most starred one loses its hyphens.
date: 2027-01-12
project: one-column
---

Awesome-CV has 29,000 stars, more than any other LaTeX resume template I found on GitHub. I wrote the project name "queue-lite" into it and built the PDF. Then I took the text out of the PDF in eleven ways and searched it for "queue-lite". It was in none of them.

On the page it looks right. In the text the hyphen has turned into a soft hyphen, a character that is there but doesn't show:

```text
queue­lite
```

[pypdf.txt, line 16](https://github.com/fardanahmed/one-column/blob/649e4892581a27d1e7f819d5e7b7b9875d553735/measure/latex/output/awesome-cv/pypdf.txt#L16)

If your resume says "full-stack" or "front-end", the same thing happens to those. In the sample PDF of the template itself it is "open-source" and "start-up".

I had tested [two-column resumes](/writing/two-column-resume/) in this way before, with files from a word processor and a browser. This time I took the ten English LaTeX resume templates I found with more than 1,000 stars, and put the same made-up resume into each.

## The result

I built moderncv in three of its styles and latexcv in two, so there are thirteen files. The eleven ways are eight programs, three of them in two modes. For each file I counted in how many of the eleven all the sentences, job titles and skills came out whole and under the right heading, and in how many the dates stayed with their job. The stars are from December 2026.

| Template | Stars | Text right, of 11 | Dates right, of 11 |
| --- | --- | --- | --- |
| [sb2nov/resume](https://github.com/sb2nov/resume) | 7,108 | 11 | 11 |
| [moderncv](https://github.com/moderncv/moderncv), classic | 1,015 | 11 | 11 |
| [Jake's resume](https://github.com/jakegut/resume) | 2,830 | 11 | 10 |
| moderncv, banking | 1,015 | 11 | 8 |
| [billryan/resume](https://github.com/billryan/resume) | 11,621 | 9 | 10 |
| [mcdowell-cv](https://github.com/dnl-blkv/mcdowell-cv) | 2,723 | 9 | 9 |
| moderncv, contemporary | 1,015 | 9 | 7 |
| [latexcv](https://github.com/jankapunkt/latexcv), classic | 3,379 | 8 | 7 |
| [YAAC](https://github.com/darwiin/yaac-another-awesome-cv) | 1,057 | 7 | 7 |
| latexcv, sidebar | 3,379 | 6 | 10 |
| [AltaCV](https://github.com/liantze/AltaCV) | 1,592 | 5 | 8 |
| [Deedy](https://github.com/deedy/Deedy-Resume) | 5,067 | 5 | 7 |
| [Awesome-CV](https://github.com/posquit0/Awesome-CV) | 29,147 | 0 | 5 |

AltaCV, Deedy and the sidebar style have two columns, and lose for the reason I wrote about last time. Awesome-CV gets its zero only from the hyphens: everything else in it was right in seven of the eleven.

## LaTeX writes no spaces

I didn't know this one. There isn't a single space in any of the thirteen PDFs. LaTeX puts the next word a little further to the right, and the program that reads the file has to guess that a gap is a space. Most guess well. pdfplumber, the way it comes, got this out of latexcv:

```text
BackendDeveloper-ExampleLogistics March2024-present
·BuilttheparceltrackingAPIinGo.Answerscamebackin120msinsteadof480ms.
·Wrote210automatedtestsandaloadtestthatrunsbeforeeveryrelease.
```

[pdfplumber.txt, lines 8 to 10](https://github.com/fardanahmed/one-column/blob/649e4892581a27d1e7f819d5e7b7b9875d553735/measure/latex/output/latexcv-classic/pdfplumber.txt#L8-L10)

It did that to eight of the thirteen files. In six of them a search for "Backend Developer" finds nothing.

## The suitcase

YAAC puts small icons beside the headings and the contact details. In the text of the PDF they turn into their names:

```text
Github github.com/alexrivera MOBILE-ALT +1 555 0100 @ alex.rivera@example.com Map-marker-alt Springfield
SUITCASE EXPERIENCE
```

[PDF.js.txt, lines 3 and 4](https://github.com/fardanahmed/one-column/blob/649e4892581a27d1e7f819d5e7b7b9875d553735/measure/latex/output/yaac/PDF.js.txt#L3-L4)

A program that looks for a heading called "Experience" may not take "Suitcase experience" for one. Mine didn't. [One Column](https://fardanahmed.github.io/one-column/), my own checker, said about this file: "No heading called Experience or Education."

## Two repairs

For Awesome-CV the reason is hidden deep. In its font, Source Sans 3, the hyphen and the soft hyphen share one shape, and the program that loads the font writes the wrong one of them into the PDF. These lines above `\documentclass` put it right:

```latex
\directlua{luatexbase.add_to_callback("luaotfload.patch_font_unsafe", function(font)
  local data = type(font) == "table" and font.hb and font.hb.shared
  local hyphen = data and data.unicodes[0x2D]
  if hyphen then data.nominals[hyphen] = 0x2D end
end, "a hyphen stays a hyphen")}
```

[build.py, lines 25 to 29](https://github.com/fardanahmed/one-column/blob/649e4892581a27d1e7f819d5e7b7b9875d553735/measure/latex/build.py#L25-L29)

I compared the pages with and without them: not one pixel changed, and "queue-lite" was "queue-lite" again in all eleven. The template's own sample went from 46 soft hyphens to none.

My first repair was shorter and wrong. `Renderer=Node` in `awesome-cv.cls` brings the hyphens back too, but the job titles are set in small capitals, and "Backend Developer" was then read as "BACKEND DEVELOPER".

For the spaces there is a switch, if your template is built with pdfLaTeX. Put this line above `\documentclass`:

```latex
\AddToHook{begindocument}{\pdfinterwordspaceon}
```

[build.py, line 22, does the same](https://github.com/fardanahmed/one-column/blob/649e4892581a27d1e7f819d5e7b7b9875d553735/measure/latex/build.py#L22)

After that pdfplumber read latexcv like this:

```text
Backend Developer - Example Logistics March 2024 - present
· Built the parcel tracking API in Go. Answers came back in 120 ms instead of 480 ms.
· Wrote 210 automated tests and a load test that runs before every release.
```

[pdfplumber.txt, lines 8 to 10](https://github.com/fardanahmed/one-column/blob/649e4892581a27d1e7f819d5e7b7b9875d553735/measure/latex/output/latexcv-classic-spaces/pdfplumber.txt#L8-L10)

It isn't free of side effects. pdfminer.six got 16 of 19 pieces right without the switch, and 12 with it. I would use it only if your own file needs it.

## Which one I would take

sb2nov/resume, if I had to start today. It has one column and no icons, and it was the only one where nothing at all went wrong. Two came close. In Jake's resume pdftotext moved the dates below the sentences, and in the classic moderncv pypdf's layout mode wrote the name as "AlexRivera".

If you have a template you like, keep it and look at what comes out:

```bash
pip install pypdf pdfplumber
python -c "import pypdf; print(pypdf.PdfReader('resume.pdf').pages[0].extract_text())"
python -c "import pdfplumber; print(pdfplumber.open('resume.pdf').pages[0].extract_text())"
```

[measure/read.py has the same two calls](https://github.com/fardanahmed/one-column/blob/649e4892581a27d1e7f819d5e7b7b9875d553735/measure/read.py#L30-L46)

Look for glued words, for words you never wrote, and search for something with a hyphen in it.

## What this doesn't tell you

I tested no applicant tracking system. Which program each of them uses to read a PDF is mostly not public, so "ATS friendly" can only mean that the common ones get it right. It was one short resume on one page. mcdowell-cv doesn't build with the LaTeX of November 2026, not even its own sample, so I used the one of June 2025 for it.

The [files, the output and the scripts](https://github.com/fardanahmed/one-column/tree/649e4892581a27d1e7f819d5e7b7b9875d553735/measure/latex) are there if you want to try yours.
