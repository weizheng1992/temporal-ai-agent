import { readFileSync } from 'node:fs';

const registry = readFileSync('src/temporal/goals/registry.ts', 'utf8');
const goalsRoute = readFileSync('src/app/api/goals/route.ts', 'utf8');
const startRoute = readFileSync('src/app/api/start-workflow/route.ts', 'utf8');
const sendRoute = readFileSync('src/app/api/send-prompt/route.ts', 'utf8');
const apiClient = readFileSync('src/lib/api.ts', 'utf8');
const page = readFileSync('src/app/page.tsx', 'utf8');

for (const expected of [
  'DEFAULT_GOAL_ID',
  'getGoalById',
  'getGoalSummaries',
]) {
  if (!registry.includes(expected)) {
    throw new Error(`Expected goal registry to export ${expected}`);
  }
}

if (!goalsRoute.includes('getGoalSummaries')) {
  throw new Error('Expected /api/goals to return goal summaries');
}

for (const [name, source] of [['start-workflow', startRoute], ['send-prompt', sendRoute]] as const) {
  if (!source.includes('goalId')) {
    throw new Error(`Expected ${name} route to accept goalId`);
  }
  if (!source.includes('getGoalById')) {
    throw new Error(`Expected ${name} route to resolve goalId through registry`);
  }
  if (!source.includes('Unknown goal')) {
    throw new Error(`Expected ${name} route to reject unknown goals`);
  }
}

if (!apiClient.includes('getGoals')) {
  throw new Error('Expected API client to fetch available goals');
}

if (!apiClient.includes('goalId')) {
  throw new Error('Expected API client send/start methods to pass goalId');
}

for (const expected of ['selectedGoalId', 'availableGoals', 'apiService.getGoals()', '<select']) {
  if (!page.includes(expected)) {
    throw new Error(`Expected page to include ${expected}`);
  }
}
