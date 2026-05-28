import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const source = readFileSync(join(process.cwd(), 'src/components/chat/LLMResponse.tsx'), 'utf8');

if (source.includes('data.force_confirm && data.next === "confirm"')) {
  throw new Error('Confirm UI should not require force_confirm when next=confirm and tool is present');
}

if (!source.includes('data.next === "confirm" && Boolean(data.tool) && isLastMessage')) {
  throw new Error('Expected ConfirmInline to render for the last agent message when next=confirm and tool is present');
}

console.log('confirm UI regression passed');
