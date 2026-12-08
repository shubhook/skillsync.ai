// Dev-only datasets for stress-testing the UI (see DataToggle). Never imported in production:
// every caller checks `import.meta.env.DEV` first, so Vite drops this module from the build.
//
// Limits these values are built against:
// - Tech names: 50 chars, 20 techs (frontend/src/lib/stack.ts, backend/src/schemas.ts).
// - Interests: 3 in the UI, 5 and 30 chars each in the API.
// - Project fields come from the model. The response schema has no max length on any of them.
// - Batches: 10 kept per session (hooks/useGenerator.ts). Bookmarks: no limit found.
import type { Batch, BookmarkedProject, BookmarkStatus, Project, ResultProject, Tech } from '../types';

export type FixtureName = 'worst' | 'empty' | 'one' | 'many';

export interface Fixture {
  stack: string[];
  batches: Batch[];
  bookmarks: BookmarkedProject[];
}

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 1);

const longTitle: Project = {
  title: 'Ledgerline: a self-hosted, multi-currency household budgeting app with shared envelopes, receipt OCR and bank-statement reconciliation',
  description:
    'A budgeting app for households that share money across currencies. Each member connects a bank account through Open Banking (or uploads a CSV or OFX statement when their bank is not supported), and transactions are matched to envelopes using rules the household writes together. Receipts photographed on a phone are read with OCR, split line by line, and reconciled against the statement. A monthly report shows who paid for what, converted at the rate on the day of purchase, and suggests a settlement so nobody has to do the arithmetic. Everything runs on a single small server or a Raspberry Pi, backed up nightly to S3-compatible storage.',
  difficulty: 'Advanced',
  estimatedTime: '6-8 weeks (part-time, about 10 hours per week)',
  techStack: [
    'TypeScript', 'Next.js', 'PostgreSQL', 'Prisma', 'tRPC', 'Tesseract.js', 'Microsoft.AspNetCore.SignalR.Client',
    'Open Banking API', 'Docker', 'MinIO', 'Playwright', 'GitHub Actions', 'Tailwind CSS', 'Zod',
  ],
  learningOutcomes: [
    'Design a double-entry ledger schema in PostgreSQL that keeps multi-currency balances exact, using integer minor units and a separate exchange-rate table keyed by date',
    'Read https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API/Writing_WebSocket_client_applications and push live balance updates to every open tab',
    'Run OCR in a background worker',
    'Write end-to-end tests with Playwright',
    'Ship a Docker image with a health check',
    'Back up to S3-compatible storage on a schedule',
  ],
  resources: [
    { name: 'https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API/Writing_WebSocket_client_applications', type: 'Documentation', url: 'https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API/Writing_WebSocket_client_applications' },
    { name: 'Prisma: Working with Decimal, BigInt and money columns in PostgreSQL without losing precision', type: 'Tutorial', url: 'https://www.prisma.io/docs/orm/prisma-client/special-fields-and-types' },
    { name: 'Tesseract.js', type: 'Video', url: 'Not available' },
  ],
};

const shortTitle: Project = {
  title: 'Qi',
  description: 'A breathing timer.',
  difficulty: 'Beginner',
  estimatedTime: 'Not specified',
  techStack: [],
  learningOutcomes: [],
  resources: [],
};

const nonLatin: Project = {
  title: 'Ứng dụng học từ vựng tiếng Việt với lặp lại ngắt quãng 📚',
  description: 'Thẻ ghi nhớ có âm thanh, ví dụ câu và lịch ôn tập theo thuật toán SM-2. ข้อความภาษาไทยเพื่อทดสอบความสูงของบรรทัด',
  difficulty: 'Intermediate',
  estimatedTime: '2-3 weeks',
  techStack: ['React Native', 'SQLite', 'Expo'],
  learningOutcomes: ['Schedule reviews with SM-2'],
  resources: [{ name: 'Expo SQLite', type: 'Documentation', url: 'https://docs.expo.dev/versions/latest/sdk/sqlite/' }],
};

const techs = (names: string[]): Tech[] => names.map((name) => ({ name, category: 'others' }));

// 20 techs, the maximum, including a 50-character custom name.
const WORST_STACK = [
  'Microsoft Azure Cognitive Services Speech SDK v1.3', 'TypeScript', 'Next.js', 'PostgreSQL', 'Redis', 'Docker',
  'Kubernetes', 'GitHub Actions', 'Tailwind CSS', 'Prisma', 'tRPC', 'Zod', 'Playwright', 'Vitest',
  'Cloudflare Workers', 'Stripe', 'WebSockets', 'GraphQL', 'Supabase', 'C/C++',
];

const withId = (p: Project, i: number, extra?: Partial<ResultProject>): ResultProject => ({ ...p, id: `fixture-${i}`, ...extra });

const worstBatch = (i: number): Batch => ({
  id: `batch-${i}`,
  createdAt: NOW - i * DAY,
  techs: techs(WORST_STACK),
  preferences: { level: 'Advanced', timeBudget: 'months', goal: 'portfolio', interests: ['Productivity', 'Fintech', 'Education'] },
  projects: [
    withId(longTitle, i * 10),
    withId(shortTitle, i * 10 + 1, { variationOf: { title: longTitle.title, direction: 'easier' } }),
    withId(nonLatin, i * 10 + 2),
  ],
});

const bookmark = (p: Project, i: number, status: BookmarkStatus): BookmarkedProject => ({
  ...p, id: `bookmark-${i}`, bookmarkedAt: NOW - i * DAY, status,
});

const STATUSES: BookmarkStatus[] = ['saved', 'building', 'done'];

// Built on demand (not at module load) so a production build can drop this module entirely.
const buildFixtures = (): Record<FixtureName, Fixture> => ({
  worst: {
    stack: WORST_STACK,
    batches: Array.from({ length: 10 }, (_, i) => worstBatch(i)),
    bookmarks: [
      bookmark(longTitle, 0, 'building'),
      // Old bookmarks can have an empty description and time (lib/bookmarks.ts fills them with '').
      bookmark({ ...shortTitle, description: '', estimatedTime: '' }, 1, 'saved'),
      bookmark(nonLatin, 2, 'done'),
    ],
  },
  empty: { stack: [], batches: [], bookmarks: [] },
  one: {
    stack: ['Go'],
    batches: [{ ...worstBatch(0), techs: techs(['Go']), preferences: { interests: [] }, projects: [withId(nonLatin, 0)] }],
    bookmarks: [bookmark(nonLatin, 0, 'saved')],
  },
  // Bookmarks have no cap, so a heavy user's list. Counts reach three digits in the filter.
  many: {
    stack: WORST_STACK,
    batches: Array.from({ length: 10 }, (_, i) => worstBatch(i)),
    bookmarks: Array.from({ length: 240 }, (_, i) =>
      bookmark({ ...[longTitle, shortTitle, nonLatin][i % 3], title: `${[longTitle, shortTitle, nonLatin][i % 3].title} #${i + 1}` }, i, STATUSES[i % 7 === 0 ? 2 : i % 3 === 0 ? 1 : 0])),
  },
});

// The fixture named by ?data=, or null for real data (sessionStorage and localStorage).
export function activeFixture(): Fixture | null {
  const name = new URLSearchParams(window.location.search).get('data');
  const fixtures = buildFixtures();
  return name && name in fixtures ? fixtures[name as FixtureName] : null;
}
