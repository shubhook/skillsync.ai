// The hero's pixel panel draws one tech name at a time, about 9px per dot. Past eight
// characters the letters get too small to read, so long names use a short form.
const SHORT_NAMES: Record<string, string> = {
  'React.js': 'React',
  'Next.js': 'Next',
  'Node.js': 'Node',
  'Vue.js': 'Vue',
  'Express.js': 'Express',
  TypeScript: 'TS',
  JavaScript: 'JS',
  PostgreSQL: 'Postgres',
  'Tailwind CSS': 'Tailwind',
  'React Native': 'RN',
  'Spring Boot': 'Spring',
  'Ruby on Rails': 'Rails',
  Kubernetes: 'K8s',
  WebSockets: 'WS',
  'Google Cloud': 'GCP',
  'GitHub Actions': 'GHA',
  'REST API': 'REST',
  'LLM APIs': 'LLM',
  'C/C++': 'C++',
  DynamoDB: 'Dynamo',
};

export const MAX_PIXEL_NAME = 8;

export function pixelName(name: string): string {
  const trimmed = name.trim();
  if (SHORT_NAMES[trimmed]) return SHORT_NAMES[trimmed];
  if (trimmed.length <= MAX_PIXEL_NAME) return trimmed;
  const words = trimmed.split(/[\s._/-]+/).filter(Boolean);
  if (words.length > 1) return words.map((w) => w[0].toUpperCase()).join('').slice(0, 4);
  return trimmed.slice(0, 6);
}
