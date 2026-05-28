import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const activitiesSource = readFileSync(join(root, 'src/temporal/activities/index.ts'), 'utf8');
const workflowSource = readFileSync(join(root, 'src/temporal/workflows/agent_goal_workflow.ts'), 'utf8');

if (activitiesSource.includes('export async function record_agent_message(')) {
  throw new Error('Expected no extra record_agent_message activity; prompt_llm result should carry the agent response like the demo');
}

if (workflowSource.includes('activities.record_agent_message(')) {
  throw new Error('Expected workflow history to avoid extra record_agent_message activities');
}

const promptLlmCalls = workflowSource.match(/activities\.prompt_llm\(/g) || [];
if (promptLlmCalls.length < 2) {
  throw new Error(`Expected workflow LLM calls to use prompt_llm, found ${promptLlmCalls.length}`);
}

console.log('demo-like prompt_llm history regression passed');
