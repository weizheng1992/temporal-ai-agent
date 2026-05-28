import { NextResponse } from 'next/server';
import { getGoalSummaries } from '@/temporal/goals/registry';

export async function GET() {
  return NextResponse.json({ goals: getGoalSummaries() });
}
