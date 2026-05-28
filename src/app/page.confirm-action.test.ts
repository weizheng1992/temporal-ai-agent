import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const source = readFileSync(join(process.cwd(), 'src/app/page.tsx'), 'utf8');

if (!source.includes('const pendingToolConfirmation =')) {
  throw new Error('Expected page to derive a pending tool confirmation from the latest agent message');
}

if (!source.includes('pendingToolConfirmation &&')) {
  throw new Error('Expected page to render a prominent confirm action when a tool confirmation is pending');
}

if (!source.includes('Confirm Tool')) {
  throw new Error('Expected visible Confirm Tool button text');
}

if (!source.includes('onClick={handleConfirm}')) {
  throw new Error('Expected confirm action button to call handleConfirm');
}

console.log('page confirm action regression passed');
