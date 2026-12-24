export interface Project {
  slug: string;
  name: string;
  line: string;
  description: string;
  sheet: 'white' | 'canary' | 'pink';
  problem: string[];
  built: string[];
  checked: string[];
  // One line of proof: the home sheet and the facts under the title of the project page both print it.
  proof: string;
  state: string;
  stack: string;
  links: { label: string; href: string }[];
  // Describes the picture in src/assets/shots, for people who can't see it.
  shot?: string;
  // The same for the phone picture (<slug>-phone.png), which phones get in its place.
  shotPhone?: string;
}

// The NexusHQ test count stands here once. The proof line and the list of checks both read it.
const nexusTests = 'More than 180 automated tests';

export const projects: Project[] = [
  {
    slug: 'nexushq',
    name: 'NexusHQ',
    line: 'My own product. Booking pages for tutors who are paid by bank transfer.',
    description:
      'How I built NexusHQ, booking pages for tutors who are paid by bank transfer, and how the database stops two people booking the same time.',
    sheet: 'white',
    problem: ['Many tutors in Pakistan are paid by bank transfer, JazzCash or Easypaisa. Booking tools that expect a card payment don\'t fit that.'],
    built: [
      'A student picks a time and pays the tutor directly. The time is held while they pay.',
      'The student sends the transaction ID. The tutor checks their own account and confirms. NexusHQ never touches the money.',
      'The database refuses a second booking that overlaps a live one, so two people can\'t get the same time.',
      'Tutors can add weekly lessons, move a lesson, take days off and see how many people open their page.',
      'The tutor gets a notification when a student books, pays or cancels. A private link shows the lessons in the tutor\'s own calendar.',
      'Many tutors here charge by the month, so the app also shows who has not paid, writes the WhatsApp reminder and makes the receipt when the fee is in.',
      'For a student abroad, a weekly lesson can follow the clock in London or New York, and the monthly fee can be in pounds or dollars.',
      'You can look around in a test account with made-up students. It is deleted after a day.',
    ],
    checked: [
      'One test sends six bookings for the same time at once. One gets it and five are refused.',
      'Before inviting anyone, I had Claude Code attack the API on purpose: bookings racing each other, wrong input, a dead database and a tutor with 13,000 bookings. Every fault it found was reproduced and fixed, and 17 tests that failed on the old code pass now.',
      `${nexusTests} cover the API and the site. They run on every change.`,
      'An accessibility scan runs with them.',
      'Once a day a check on the live site opens a test account, books a lesson and confirms a made-up payment.',
    ],
    proof: `${nexusTests}. One of them sends six bookings for the same time at once.`,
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
    line: 'One monthly report per hotel. When a number is missing, the report says why.',
    description:
      'A TypeScript reporting engine that joins hotel revenue with six marketing sources and labels every missing figure with its reason.',
    sheet: 'canary',
    problem: [
      'A hotel marketing agency reports to each client every month. The numbers sit in revenue exports and six marketing sources, and any of them can be missing in a given month.',
    ],
    built: [
      'A command-line tool collects the sources and freezes one edition of the report per client and month. A Next.js dashboard shows it, and it comes out as a PDF.',
      'A missing figure is never printed as zero. It carries the reason it is missing.',
    ],
    checked: ['41 tests, including full reports compared with known-good numbers. If one source changes a figure by accident, a test fails.'],
    proof: '41 tests, including full reports compared with known-good numbers.',
    state: 'Client work, so there is no public link.',
    stack: 'TypeScript, Node.js, Next.js, Vitest, and the GA4, Google Ads, Meta and Search Console APIs',
    links: [],
  },
  {
    slug: 'spent-once',
    name: 'Spent Once',
    line: 'Leave days that are never booked twice, even when the HR system hangs up halfway.',
    description:
      'A NestJS leave-request service that never books a day twice, even when the HR system books it and hangs up before it answers. 41 tests.',
    sheet: 'pink',
    problem: [
      'Another system owns the leave balance. Sometimes it books the days and the line drops before the answer arrives. Call that an error, and the person sends it again and loses the days twice.',
    ],
    built: [
      'A lost answer is "not clear yet". The days are held, and the HR system is asked again with the same reference until it says yes or no.',
      'The sender picks the request id, so pressing send ten times is still one booking.',
      'The days left are worked out from the requests, not stored a second time, so the two can\'t drift apart.',
      'It comes with a page where you can cut the line to a pretend HR system and watch both books.',
    ],
    checked: ['41 tests over real HTTP, with connections that really drop. One sends ten copies of a request at the same moment and finds one booking.'],
    proof: '41 tests over real HTTP, with connections that really drop.',
    state: 'It began as a take-home assignment in May 2026. I rewrote it in December, because the first version got the lost answer wrong.',
    stack: 'NestJS, TypeScript, TypeORM, SQLite, Jest',
    links: [{ label: 'Open Spent Once', href: 'https://fardanahmed.github.io/spent-once/' }, { label: 'Code on GitHub', href: 'https://github.com/fardanahmed/spent-once' }],
  },
  {
    slug: 'clinical-lab-portal',
    name: 'Clinical-lab portal',
    line: 'Paper order forms become patient records, and a person checks every field first.',
    description:
      'How I built an OCR portal for a clinical lab: Azure reads the paper order form, staff check each field beside the scan, then it is saved.',
    sheet: 'white',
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
    proof: '26 automated tests, and an accessibility scan of seven pages.',
    state: 'I am the only developer, part-time, for Averywell. It runs on a staging server and is not in daily use yet.',
    stack: 'Next.js, React, TypeScript, Express, Prisma, PostgreSQL, Azure Document Intelligence',
    links: [],
  },
  {
    slug: 'one-column',
    name: 'One Column',
    line: 'Shows the order in which software reads your resume, and what it gets wrong.',
    description:
      'A free page that draws the order in which software reads your resume, lists what to fix, and helps you write one that reads straight down.',
    sheet: 'canary',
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
      '15 tests cover the rules and 9 run in a real browser, on every change.',
    ],
    proof: '15 tests cover the rules and 9 run in a real browser.',
    state: 'Online since December 2026. I made it after checking my own resume this way.',
    stack: 'JavaScript, HTML, CSS, PDF.js, Playwright',
    links: [
      { label: 'Open One Column', href: 'https://fardanahmed.github.io/one-column/' },
      { label: 'Code on GitHub', href: 'https://github.com/fardanahmed/one-column' },
    ],
    shot: 'One Column with a two-column resume. An orange line jumps between the columns, and a list above it names five things to look at.',
  },
  {
    slug: 'four-eyes',
    name: 'Four Eyes',
    line: 'Expense approvals where nobody can approve their own claim, the boss included.',
    description:
      'A Django app for expense claims: one person sends it in, a second approves it and a third pays it. Every step is on record. 30 tests.',
    sheet: 'pink',
    problem: ['Many approval tools check one thing: may this person approve? Then the person who may approve sends in a claim, and approves it.'],
    built: [
      'Three steps, three people. You can\'t decide on your own claim, and whoever approved it can\'t pay it. An administrator follows the same rules.',
      'Every step is saved with who did it, when, and a note. A rejection needs a reason.',
      'When two people press a button at the same moment, one decision counts and the other person is told.',
    ],
    checked: ['30 tests: the rules, two people deciding at once, who can see what, and the admin pages.', 'They run on every change.'],
    proof: '30 tests: the rules, two people deciding at once, who can see what, and the admin pages.',
    state: 'It began in 2025 as a small exercise in permissions, called PBAC. I rebuilt it in December 2026. Nobody uses it at work yet.',
    stack: 'Python, Django, SQLite',
    links: [{ label: 'Open Four Eyes', href: 'https://fardanahmed.github.io/four-eyes/' }, { label: 'Code on GitHub', href: 'https://github.com/fardanahmed/four-eyes' }],
  },
];

export const smaller = [
  {
    name: 'Cloud and code audit, ReliablyME',
    text: 'Audited the Azure account and 56 repositories, then planned the move of 8+ servers. The findings stay with the company.',
  },
  {
    name: 'Recite Right',
    text: 'An API built on an open-source starter. Gemini writes quizzes, the code throws out malformed questions, and you see the right answers only after you have answered.',
    href: 'https://github.com/fardanahmed/recite-right',
  },
];
