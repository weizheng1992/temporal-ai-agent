import { readFileSync } from 'node:fs';

const source = readFileSync('src/app/api/send-prompt/route.ts', 'utf8');

if (!source.includes("status.name !== 'RUNNING'") && !source.includes('status.name !== "RUNNING"')) {
  throw new Error('Expected send-prompt to start a new workflow when the existing workflow is not RUNNING');
}
