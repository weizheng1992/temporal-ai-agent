import type { WorkflowHandle } from '@temporalio/client';
import { NextResponse } from 'next/server';
import { getGoalById } from '@/temporal/goals/registry';
import { getTemporalClient, TEMPORAL_TASK_QUEUE } from '@/temporal/shared/config';
import { userPromptSignal } from '@/temporal/workflows/agent_goal_workflow';


type TemporalClient = Awaited<ReturnType<typeof getTemporalClient>>;

async function startAgentWorkflow(client: TemporalClient, goalId?: string | null): Promise<WorkflowHandle> {
  const goal = getGoalById(goalId);

  if (!goal) {
    throw new Error(`Unknown goal: ${goalId}`);
  }

  return client.workflow.start('AgentGoalWorkflow', {
    taskQueue: TEMPORAL_TASK_QUEUE,
    workflowId: 'agent-workflow',
    workflowIdReusePolicy: 'ALLOW_DUPLICATE',
    args: [{
      tool_params: { conversation_summary: null, prompt_queue: null },
      agent_goal: goal
    }]
  });
}

export async function POST(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const prompt = searchParams.get('prompt');
    const goalId = searchParams.get('goalId');

    if (!prompt) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
    }

    if (goalId && !getGoalById(goalId)) {
      return NextResponse.json({ error: `Unknown goal: ${goalId}` }, { status: 400 });
    }

    const client = await getTemporalClient();
    let handle: WorkflowHandle;

    try {
      handle = client.workflow.getHandle('agent-workflow');
      const description = await handle.describe();
      if (description.status.name !== 'RUNNING') {
        handle = await startAgentWorkflow(client, goalId);
      }
    } catch (e: unknown) {
      const error = e instanceof Error ? e : new Error(String(e));
      if (error.name === 'WorkflowNotFoundError' || error.name === 'WorkflowExecutionAlreadyCompletedError' || error.message.includes('not found')) {
        handle = await startAgentWorkflow(client, goalId);
      } else {
        throw e;
      }
    }

    await handle.signal(userPromptSignal, prompt);

    return NextResponse.json({ message: `Prompt '${prompt}' sent to workflow.` });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Error sending prompt:', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
