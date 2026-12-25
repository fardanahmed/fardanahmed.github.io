---
title: What a resume parser reads from your PDF
description: A parser lost my job titles, my university and all my projects. I printed one made-up resume in nine ways to see which detail of the layout does it.
date: 2027-04-06
project: one-column
---

Some job pages read your resume and fill in the form for you. The part that does this is a parser, and it guesses: this line is a job title, this one is a school.

I ran my own resume through one, the parser of [OpenResume](https://github.com/xitanggg/open-resume). It had one column and real text, as the guides ask for. The parser found no job title, no university and not one of my projects.

So I took a made-up resume with two jobs, two projects and one degree, and printed it nine times: once as it is, then eight times with one change.

| Printed | Job titles | Projects | School |
| --- | --- | --- | --- |
| As it is: title, company below | 2 of 2 | 2 of 2 | found |
| Headings in capitals | 2 of 2 | 2 of 2 | found |
| Company behind the job title | 0 of 2 | 2 of 2 | found |
| Grade beside the school | 2 of 2 | 2 of 2 | lost |
| No gap between entries | 2 of 2 | 4, two are not projects | found |
| Projects start on page 2 | 2 of 2, plus a project | 0 of 2 | found |
| Own words as headings | 0 of 2 | 0 of 2 | found |

Not in the table: joined letters such as fi, which changed nothing, and two columns, which split the one degree into two.

## The job title needs its own line

This is how many resumes write a job: "Backend Developer · Example Logistics · remote", with the date on the right. The parser takes everything on the left as one thing:

```json
        "jobTitle": "",
        "company": "Backend Developer· Example Logistics · remote",
        "date": "Mar 2024 – present"
```

[measure/fields.json, lines 46 to 48](https://github.com/fardanahmed/one-column/blob/e176ce6e7881ec3b3f4417471d8b686706c228db/measure/fields.json#L46-L48)

With the company one line lower, both fields are right. My own resume had this mistake, and so did every resume from my tool [One Column](https://fardanahmed.github.io/one-column/). I've fixed both.

## The grade hides the school

"Example State University, GPA 3.4/4.0" in one line, and the school is gone:

```json
        "school": "",
        "degree": "BSc Computer Science",
        "gpa": "3.4",
```

[measure/fields.json, lines 248 to 250](https://github.com/fardanahmed/one-column/blob/e176ce6e7881ec3b3f4417471d8b686706c228db/measure/fields.json#L248-L250)

The parser gives each piece of text points. A word like "University" adds four, a number takes four away. That's how I lost my university. Beside the degree the grade does no harm.

## Projects at the top of page 2

This is where my projects went. The heading "Projects" was the first line of the second page, and the whole section disappeared. One of the projects came back as a job:

```json
        "jobTitle": "",
        "company": "status-page",
        "date": ""
      }
    ],
    "projects": [],
```

[measure/fields.json, lines 178 to 183](https://github.com/fardanahmed/one-column/blob/e176ce6e7881ec3b3f4417471d8b686706c228db/measure/fields.json#L178-L183)

The parser gets its text from PDF.js, and that marks where a line ends, except for the last one on a page. So "Projects" became the end of the last sentence on page 1. A resume of one page can't have this problem.

## Headings with your own words

I changed Experience to "Where I worked", Projects to "Things I built" and Core skills to "Toolbox":

```json
    "jobs": [],
    "projects": [],
```

[measure/fields.json, lines 208 and 209](https://github.com/fardanahmed/one-column/blob/e176ce6e7881ec3b3f4417471d8b686706c228db/measure/fields.json#L208-L209)

No job, no project and no skill was found. The parser looks for words such as experience, project, skill and education, in a heading of two words at most.

## What I changed on mine

- The job title and the dates on the first line, the company below.
- The grade beside the degree.
- Skills, Experience, Projects and Education as headings.
- More space between two projects than between two lines.
- One page.

Now the parser finds every job, every project and the university.

## What this doesn't tell you

This is one parser, and it's open, so I could look inside. The ones companies pay for are closed, and I haven't tested them. Greenhouse, which sells hiring software, [has its own list](https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse) of what goes wrong: columns, tables, headers and footers, and resumes without clear sections.

To see your own file the way this parser does, drop it on [OpenResume's parser page](https://www.open-resume.com/resume-parser). And if a form fills itself from your resume, read what it wrote before you press send.

The [nine files, the answers and the script](https://github.com/fardanahmed/one-column/tree/e176ce6e7881ec3b3f4417471d8b686706c228db/measure) are public.
