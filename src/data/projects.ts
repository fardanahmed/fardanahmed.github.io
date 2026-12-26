export interface Project {
  slug: string;
  name: string;
  line: string;
  description: string;
  problem: string[];
  built: string[];
  checked: string[];
  state: string;
  stack: string;
  links: { label: string; href: string }[];
  // Describes the picture in src/assets/shots, for people who can't see it.
  shot?: string;
  // The same for the phone picture (<slug>-phone.png), which phones get in its place.
  shotPhone?: string;
}

export const projects: Project[] = [
  {
    slug: 'nexushq',
    name: 'NexusHQ',
    line: 'My own product. Booking pages for tutors who are paid by bank transfer.',
    description:
      'How I built NexusHQ, booking pages for tutors who are paid by bank transfer, and how the database stops two people booking the same time.',
    problem: ['Many tutors in Pakistan are paid by bank transfer, JazzCash or Easypaisa. Booking tools that expect a card payment don\'t fit that.'],
    built: [
      'A student picks a time and pays the tutor directly. The time is held while they pay.',
      'The student sends the transaction ID. The tutor checks their own account and confirms. NexusHQ never touches the money.',
      'The database refuses a second booking that overlaps a live one, so two people can\'t get the same time.',
      'When the connection drops and the student presses the button again, it\'s still one booking.',
      'Tutors can add weekly lessons, move a lesson, take days off and see how many people open their page.',
      'The tutor gets a notification when a student books, pays or cancels. A private link shows the lessons in the tutor\'s own calendar.',
      'Many tutors here charge by the month, so the app also shows who has not paid, writes the WhatsApp reminder and makes the receipt when the fee is in.',
      'For a student abroad, a weekly lesson can follow the clock in London or New York, and the monthly fee can be in pounds or dollars.',
      'You can look around in a test account with made-up students. It is deleted after a day.',
    ],
    checked: [
      'One test sends six bookings for the same time at once. One gets it and five are refused.',
      'Before inviting anyone, I had Claude Code attack the API on purpose: bookings racing each other, wrong input, a dead database and a tutor with 13,000 bookings. Every fault it found was reproduced and fixed, and 17 tests that failed on the old code pass now.',
      'More than 180 automated tests cover the API and the site. They run on every change.',
      'An accessibility scan runs with them.',
      'Once a day a check on the live site opens a test account, books a lesson and confirms a made-up payment.',
    ],
    state: 'Online since December 2026. No tutor uses it yet.',
    stack: 'Astro, React, Tailwind, TypeScript, Express, MongoDB, Playwright',
    links: [
      { label: 'Try it, no sign-up', href: 'https://www.nexushq.tech/try/' },
      { label: 'Open NexusHQ', href: 'https://www.nexushq.tech/' },
      { label: 'Site code on GitHub', href: 'https://github.com/fardanahmed/nexushq' },
      { label: 'API code on GitHub', href: 'https://github.com/fardanahmed/nexushq-backend' },
    ],
    shot: 'The tutor\'s first screen in NexusHQ. One payment to check with its transaction ID, two monthly fees to collect, and what was paid this month.',
    shotPhone: 'NexusHQ on a phone, right after the tutor pressed Payment received. A green bar says PKR 2,500 received, with a button to send a receipt and a link to undo. Above it are two monthly fees to collect.',
  },
  {
    slug: 'client-reporting-engine',
    name: 'Client-reporting engine',
    line: 'One monthly report per hotel, put together from its revenue and six marketing sources. If a number is missing, the report says why.',
    description:
      'A TypeScript reporting engine that joins hotel revenue with six marketing sources and labels every missing figure with its reason.',
    problem: [
      'A hotel marketing agency reports to each client every month. The numbers sit in revenue exports and six marketing sources, and any of them can be missing in a given month.',
    ],
    built: [
      'A command-line tool collects the sources and freezes one edition of the report per client and month. A Next.js dashboard shows it, and it comes out as a PDF.',
      'A missing figure is never printed as zero. It carries the reason it is missing.',
    ],
    checked: ['41 tests, including full reports compared with known-good numbers. If one source changes a figure by accident, a test fails.'],
    state: 'Client work, so there is no public link.',
    stack: 'TypeScript, Node.js, Next.js, Vitest, and the GA4, Google Ads, Meta and Search Console APIs',
    links: [],
  },
  {
    slug: 'spent-once',
    name: 'Spent Once',
    line: 'Leave requests for staff. The days are never booked twice, even when the HR system hangs up halfway.',
    description:
      'A NestJS leave-request service that never books a day twice, even when the HR system books it and hangs up before it answers. More than 50 tests.',
    problem: [
      'Another system owns the leave balance. Sometimes it books the days and the line drops before the answer arrives. Call that an error, and the person sends it again and loses the days twice.',
    ],
    built: [
      'A lost answer is "not clear yet". The days are held, and the HR system is asked again with the same reference until it says yes or no. After an hour without an answer it calls for a person.',
      'The sender picks the request id, so pressing send ten times is still one booking.',
      'The days left are worked out from the requests, not stored a second time, so the two can\'t drift apart.',
      'PostgreSQL itself refuses a second leave on the same day, so that holds when two requests arrive together.',
      'It comes with a page where you can cut the line to a pretend HR system and watch both books.',
    ],
    checked: ['More than 50 tests over real HTTP, with connections that really drop. One sends ten copies of a request at the same moment and finds one booking.'],
    state: 'It began as a take-home assignment in May 2026. I rewrote it in December, because the first version got the lost answer wrong.',
    stack: 'NestJS, TypeScript, TypeORM, PostgreSQL, Jest',
    links: [{ label: 'Open Spent Once', href: 'https://fardanahmed.github.io/spent-once/' }, { label: 'Code on GitHub', href: 'https://github.com/fardanahmed/spent-once' }],
  },
  {
    slug: 'clinical-lab-portal',
    name: 'Clinical-lab portal',
    line: 'Handwritten order forms become patient records. Software reads the form, and staff check every field beside the scan before it is saved.',
    description:
      'How I built an OCR portal for a clinical lab: Azure reads the paper order form, staff check each field beside the scan, then it is saved.',
    problem: [
      "Doctors send this lab handwritten order forms. Typing them in is slow, and software that reads handwriting gets some of it wrong.",
    ],
    built: [
      'Upload a form and Azure Document Intelligence reads it. The scan stays on screen beside the fields it filled in, so staff can correct a field before the record is saved.',
      'Sign-in with three roles (admin, staff and viewer) and an audit log of changes.',
      'Patient and case lists, lab results uploaded from Excel, search and a dashboard.',
    ],
    checked: [
      '26 automated tests.',
      'An accessibility scan of seven pages finds no problems since the November 2026 update.',
    ],
    state: 'I am the only developer, part-time, for Averywell. It runs on a staging server and is not in daily use yet.',
    stack: 'Next.js, React, TypeScript, Express, Prisma, PostgreSQL, Azure Document Intelligence',
    links: [],
  },
  {
    slug: 'stack-to-sheet',
    name: 'Stack to Sheet',
    line: 'Turns a stack of filled PDF forms into one spreadsheet, and asks where a value has two meanings.',
    description:
      'A free page that turns filled PDF forms into one spreadsheet, a row for each form. It asks before it guesses, and your files stay on your device.',
    problem: [
      'Somebody sends out a PDF form, forty come back filled, and somebody types them into a spreadsheet. Export tools take what is saved in the file. Sometimes that is not what the form shows, and 03/04/2026 can be two dates.',
    ],
    built: [
      'Drop the forms and get one table for each kind of form, as an Excel or a CSV file.',
      'It looks at the whole column before it asks. If another form in the stack says 24/03, it knows how 03/04 is meant.',
      'In text fields it compares what is saved in the file with what the form shows. If they differ, a person picks, and can look at that place on the form.',
      'A question nobody has answered stays an empty cell in the download, and the last column says why.',
      'There is no server. The files are read in the browser and never leave the device.',
    ],
    checked: [
      'More than 40 tests check the engine, on forms the tests make themselves.',
      'Browser tests add files to the page in Chromium, Firefox and WebKit, download the spreadsheet and check what is in it.',
    ],
    state: 'Online since December 2026. It reads forms with fields, not scans.',
    stack: 'TypeScript, React, Astro, PDF.js, Playwright',
    links: [
      { label: 'Open Stack to Sheet', href: 'https://fardanahmed.github.io/stack-to-sheet/' },
      { label: 'Code on GitHub', href: 'https://github.com/fardanahmed/stack-to-sheet' },
    ],
    shot: 'Stack to Sheet with six filled forms as six rows of a table. One amount is marked, and beside the table a note asks which of two amounts is right.',
    shotPhone: 'Stack to Sheet on a phone: the rows of the filled forms, and below them the question which of two amounts goes into the sheet.',
  },
  {
    slug: 'one-column',
    name: 'One Column',
    line: 'Shows the order in which software reads your resume, and what it gets wrong.',
    description:
      'A free page that draws the order in which software reads your resume, lists what to fix, and helps you write one that reads straight down.',
    problem: [
      'Hiring software takes the text out of a PDF in some order. In two columns that order jumps, and words from both sides end up in one sentence. You can\'t see that when you look at the page.',
    ],
    built: [
      'Open a PDF and it draws a line through the text in the order it is stored. It shows the text that comes out and lists what to fix.',
      'Or write the resume there. The preview breaks into pages where the saved PDF does.',
      'Your resume never leaves the browser. There is no server, and the page\'s security rules block sending it to another site.',
      'It gives no score. Nobody outside a company knows how its software ranks people.',
    ],
    checked: [
      'One test writes a resume, saves the PDF, reads it back and expects the same words in the same order.',
      'More than 40 tests run on every change, many of them in a real browser.',
    ],
    state: 'Online since December 2026. I made it after checking my own resume this way.',
    stack: 'JavaScript, HTML, CSS, PDF.js, Playwright',
    links: [
      { label: 'Open One Column', href: 'https://fardanahmed.github.io/one-column/' },
      { label: 'Code on GitHub', href: 'https://github.com/fardanahmed/one-column' },
    ],
    shot: 'One Column with two projects that stand side by side on a resume. An arrow leads from every line of the first into the second, and beside them stands the text that software gets, with both projects mixed.',
    shotPhone: 'One Column on a phone: two projects side by side on a resume, and below them the text that software gets. The lines of both take turns, and those of the second project are marked.',
  },
  {
    slug: 'review-desk',
    name: 'Review Desk',
    line: 'Software reads the document. A person checks only what it wasn\'t sure about.',
    description:
      'How I built Review Desk, for documents that Textract, Azure, Google or Tesseract has read. A person checks only the fields the software was unsure of.',
    problem: [
      'Software that reads forms gets some fields wrong. It says how sure it is about each one, and somebody still needs a screen to check the doubtful ones. Amazon had such a screen and has closed it to new customers.',
    ],
    built: [
      'It opens what Amazon Textract, Azure Document Intelligence, Google Document AI or Tesseract has read, beside the page it came from.',
      'A person is asked about the fields the software was unsure of, the ones it left empty, and dates with two readings like 03/04/2026.',
      'A few of the sure fields are picked at random and checked too, because software can be sure and wrong. On the demo form it read 24 parcels as 29 and was 89 % sure.',
      'For a field that matters, two different people have to give the same answer.',
      'Every answer is kept with what was read, who checked it and when. The result comes out as JSON or CSV.',
      'It all runs in the browser. Nothing is uploaded and there is no account.',
    ],
    checked: [
      'More than 80 automated tests run on every change. More than half of them use the pages in a real browser.',
      'The mistakes on the demo forms are real ones: Tesseract read six made-up forms and got 28 of 58 fields exactly right.',
      'The tests also read sample files published by Amazon, Azure and Google. No company\'s own documents were used.',
    ],
    state: 'Online since December 2026. Nobody uses it at work yet.',
    stack: 'Astro, React, TypeScript, PDF.js, Tesseract, Playwright',
    links: [
      { label: 'Open Review Desk', href: 'https://fardanahmed.github.io/review-desk/' },
      { label: 'Check your own file', href: 'https://fardanahmed.github.io/review-desk/viewer/' },
      { label: 'Code on GitHub', href: 'https://github.com/fardanahmed/review-desk' },
    ],
    shot: 'The open desk. On the left a delivery note with three marked fields, on the right the question for the receiver, which the software was 64 % sure about, and the fields that went through without a person.',
    shotPhone: 'Review Desk on a phone. The handwritten date 03/04/2026 with the question which date it is, and three answers to press.',
  },
  {
    slug: 'four-eyes',
    name: 'Four Eyes',
    line: 'Expense claims with approval. Nobody can approve their own claim, the boss included.',
    description:
      'A Django app for expense claims: one person sends it in, a second approves it and a third pays it. Every step is on record. More than 30 tests.',
    problem: ['Many approval tools check one thing: may this person approve? Then the person who may approve sends in a claim, and approves it.'],
    built: [
      'Three steps, three people. You can\'t decide on your own claim, and whoever entered or approved it can\'t pay it. An administrator follows the same rules.',
      'Every step is saved with who did it, when, and a note. A rejection needs a reason.',
      'When two people press a button at the same moment, one decision counts and the other person is told.',
      'A double click on "Send" is one claim. The database refuses the same one a second time.',
    ],
    checked: ['More than 30 tests: the rules, two people deciding at once, who can see what, and the admin pages.', 'They run on every change.'],
    state: 'It began in 2025 as a small exercise in permissions, called PBAC. I rebuilt it in December 2026. Nobody uses it at work yet.',
    stack: 'Python, Django, SQLite, PostgreSQL',
    links: [{ label: 'Open Four Eyes', href: 'https://fardanahmed.github.io/four-eyes/' }, { label: 'Code on GitHub', href: 'https://github.com/fardanahmed/four-eyes' }],
  },
];

// The order in the list of projects: first the five that turn a paper process into an app.
const first = ['clinical-lab-portal', 'stack-to-sheet', 'four-eyes', 'spent-once', 'client-reporting-engine'];
projects.sort((a, b) => (first.indexOf(a.slug) + 1 || 9) - (first.indexOf(b.slug) + 1 || 9));

// `measured`: a test series with an article of its own. The home page leaves those to the articles.
export const smaller: { name: string; text: string; href?: string; measured?: true }[] = [
  {
    name: 'Rules or model',
    text: 'The totals of 100 receipts. A language model on my own computer got 92 right, 35 lines of plain rules got 82. When the two disagree, a person should look.',
    href: 'https://github.com/fardanahmed/rules-or-model',
  },
  {
    name: 'Chrome or Obscura',
    text: 'Can a new browser for AI agents replace Chrome in my tests? On this site 72 of 89 pass, with about a third of the memory. Most tests of my file tools stop.',
    href: 'https://github.com/fardanahmed/chrome-or-obscura',
  },
  {
    name: 'Cloud and code audit, ReliablyME',
    text: 'Audited the Azure account and 56 repositories, then planned the move of 8+ servers. The findings stay with the company.',
  },
  {
    name: 'Recite Right',
    text: 'An API built on an open-source starter. Gemini writes quizzes, the code throws out malformed questions, and you see the right answers only after you have answered.',
    href: 'https://github.com/fardanahmed/recite-right',
  },
  {
    name: "Tesseract's confidence, measured",
    text: 'How often is a text reader right when it says it is sure? 12,800 words, checked against what was on the page.',
    href: 'https://github.com/fardanahmed/tesseract-confidence',
    measured: true,
  },
  {
    name: 'Seven ways to read a PDF form',
    text: 'A filled-in form with 14 fields, read in seven ways. Two got every field. None noticed when a field and the page showed different totals.',
    href: 'https://github.com/fardanahmed/pdf-form-fields',
    measured: true,
  },
  {
    name: 'No double booking',
    text: 'Ten people want one room at the same moment. Nine ways to save the booking in PostgreSQL and eight in SurrealDB, 500 times each. Four and five of them let two people in.',
    href: 'https://github.com/fardanahmed/no-double-booking',
    measured: true,
  },
  {
    name: 'Handwritten numbers',
    text: '60 people wrote 1,680 numbers on real forms. Tesseract read 18 % of them right, PP-OCRv6 94 %. And what a person still has to check.',
    href: 'https://github.com/fardanahmed/handwritten-numbers',
    measured: true,
  },
  {
    name: 'Day or month',
    text: 'Is 03/04/2026 in March or in April? 17 date readers and every day of a year. Only one got both ways of writing right.',
    href: 'https://github.com/fardanahmed/day-or-month',
    measured: true,
  },
  {
    name: 'Comma or point',
    text: 'Is 1.234 one or one thousand? 36 number readers, 1,000 amounts, five countries. When the cents are missing, 22 of them get German amounts wrong and say nothing.',
    href: 'https://github.com/fardanahmed/comma-or-point',
    measured: true,
  },
];
