import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const workflowSource = readFileSync(join(root, 'src/temporal/workflows/agent_goal_workflow.ts'), 'utf8');
const activitiesSource = readFileSync(join(root, 'src/temporal/activities/index.ts'), 'utf8');

if (!activitiesSource.includes('export async function prompt_llm(')) {
  throw new Error('Expected activities to export prompt_llm so Temporal history shows the demo activity name');
}

if (!workflowSource.includes('activities.prompt_llm(')) {
  throw new Error('Expected workflow LLM calls to use activities.prompt_llm');
}

if (workflowSource.includes('activities.agent_validatePrompt(')) {
  throw new Error('Expected workflow not to call agent_validatePrompt directly');
}

if (workflowSource.includes('activities.agent_toolPlanner(')) {
  throw new Error('Expected workflow not to call agent_toolPlanner directly');
}

console.log('prompt_llm activity naming regression passed');
