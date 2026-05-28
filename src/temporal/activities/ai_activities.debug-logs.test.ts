import { readFileSync } from 'node:fs';

const source = readFileSync('src/temporal/activities/ai_activities.ts', 'utf8');

for (const expected of [
  '[AI activity] model',
  '[AI activity] raw text',
  '[AI activity] parsed JSON',
]) {
  if (!source.includes(expected)) {
    throw new Error(`Expected debug log marker ${expected}`);
  }
}
