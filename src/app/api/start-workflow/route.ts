import { NextResponse } from 'next/server';
import { getGoalById } from '@/temporal/goals/registry';
import { getTemporalClient, TEMPORAL_TASK_QUEUE } from '@/temporal/shared/config';

async function readGoalId(request: Request) {
  const { searchParams } = new URL(request.url);
  const queryGoalId = searchParams.get('goalId');
  if (queryGoalId) return queryGoalId;

  const body = await request.json().catch(() => null) as { goalId?: string } | null;
  return body?.goalId || null;
}

export async function POST(request: Request) {
  try {
    const goalId = await readGoalId(request);
    const initialGoal = getGoalById(goalId);

    if (!initialGoal) {
      return NextResponse.json({ error: `Unknown goal: ${goalId}` }, { status: 400 });
    }

    const client = await getTemporalClient();

    try {
      const handle = client.workflow.getHandle('agent-workflow');
      await handle.terminate('Starting new workflow');
    } catch {
      // Ignore if not found
    }

    await client.workflow.start('AgentGoalWorkflow', {
      taskQueue: TEMPORAL_TASK_QUEUE,
      workflowId: 'agent-workflow',
      workflowIdReusePolicy: 'ALLOW_DUPLICATE',
      args: [{
        tool_params: { conversation_summary: null, prompt_queue: null },
        agent_goal: initialGoal
      }]
    });

    return NextResponse.json({ message: 'Workflow started', goalId: initialGoal.id });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Error starting workflow:', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
