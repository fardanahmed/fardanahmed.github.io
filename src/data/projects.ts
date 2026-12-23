export interface Project {
  slug: string;
  name: string;
  line: string;
  description: string;
  sheet: 'white' | 'canary' | 'pink';
  problem: string[];
  built: string[];
  checked: string[];
  state: string;
  stack: string;
  links: { label: string; href: string }[];
}

export const projects: Project[] = [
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
    state: 'I am the only developer, part-time, for Averywell. It runs on a staging server and is not in daily use yet.',
    stack: 'Next.js, React, TypeScript, Express, Prisma, PostgreSQL, Azure Document Intelligence',
    links: [],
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
    state: 'Client work, so there is no public link.',
    stack: 'TypeScript, Node.js, Next.js, Vitest, and the GA4, Google Ads, Meta and Search Console APIs',
    links: [],
  },
  {
    slug: 'time-off-service',
    name: 'Time-off service',
    line: 'Leave requests that stay correct when the HR system behind them is down.',
    description:
      'A NestJS leave-request service that checks every request with the HR system and approves nothing when that system is down. 23 tests.',
    sheet: 'pink',
    problem: [
      'The service takes leave requests, but another system owns the real balance. That system can be slow, wrong or down.',
    ],
    built: [
      'Each request is saved as pending first, then checked with the HR system. It ends as approved, rejected with the reason, or system error.',
      'When the HR system is down, nothing is approved and no days are taken. The person can send the request again.',
      'A nightly job copies the real balances back, so the two systems agree again.',
    ],
    checked: ['23 tests against a mock HR system that can be told to fail: 16 end to end and 7 unit tests.'],
    state: 'A take-home assignment from 2026. I wrote the design document before the code.',
    stack: 'NestJS, TypeORM, SQLite, Jest, Supertest',
    links: [{ label: 'Code on GitHub', href: 'https://github.com/fardanahmed/time-off-service' }],
  },
  {
    slug: 'nexushq',
    name: 'NexusHQ',
    line: 'My own product idea for coaches. The home page went from 3.6 seconds to 1.65.',
    description:
      'How I cut the NexusHQ home page from 3.6 s to 1.65 s on a slow connection, and what the site and its API are built with.',
    sheet: 'white',
    problem: ['The first version looked good and loaded slowly: 3.6 seconds to the main content on a simulated slow phone connection.'],
    built: [
      'The headline now paints without waiting for fonts or scripts. The interactive parts load after it.',
      'An API with sign-in, input checks and rate limits on the public forms.',
    ],
    checked: [
      'The main content now shows after 1.65 seconds in the same test, and nothing jumps while loading.',
      '13 browser tests run on every change to the site, and 11 tests cover the API.',
      'Every problem an accessibility scan found on six pages is fixed.',
    ],
    state: 'Still being built.',
    stack: 'Astro, React, Tailwind, TypeScript, Express, MongoDB, Playwright',
    links: [
      { label: 'Site code on GitHub', href: 'https://github.com/fardanahmed/nexushq' },
      { label: 'API code on GitHub', href: 'https://github.com/fardanahmed/nexushq-backend' },
    ],
  },
];

export const smaller = [
  {
    name: 'Cloud and code audit, ReliablyME',
    text: 'Audited the Azure account and 56 repositories, then planned the move of 8+ servers. The findings stay with the company.',
  },
  {
    name: 'PBAC',
    text: 'An expense-approval app in Django where only people with the approver permission can approve or reject.',
    href: 'https://github.com/fardanahmed/pbac',
  },
  {
    name: 'Recite Right',
    text: 'A quiz feature I added to an open-source starter. Gemini writes the questions, and the code throws out any that are malformed.',
    href: 'https://github.com/fardanahmed/recite-right',
  },
];
