import { goal_hr_schedule_pto, goalList } from './hr';

export const DEFAULT_GOAL_ID = goal_hr_schedule_pto.id;

export function getGoalById(goalId?: string | null) {
  const selectedGoalId = goalId || DEFAULT_GOAL_ID;
  return goalList.find((goal) => goal.id === selectedGoalId) || null;
}

export function getGoalSummaries() {
  return goalList.map((goal) => ({
    id: goal.id,
    agent_name: goal.agent_name,
    category_tag: goal.category_tag,
    agent_friendly_description: goal.agent_friendly_description,
  }));
}
