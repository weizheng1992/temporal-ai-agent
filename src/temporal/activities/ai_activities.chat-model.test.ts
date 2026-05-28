import { readFileSync } from 'node:fs';

const source = readFileSync('src/temporal/activities/ai_activities.ts', 'utf8');

if (!source.includes('openaiProvider.chat(cleanModelName)')) {
  throw new Error('Expected OpenAI-compatible LLM calls to use chat completions instead of the responses API');
}

if (source.includes('model: openaiProvider(cleanModelName)')) {
  throw new Error('Expected generateText not to call the default OpenAI provider because it uses the responses API');
}
