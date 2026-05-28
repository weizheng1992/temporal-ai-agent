import { NextResponse } from 'next/server';
import { getTemporalClient } from '@/temporal/shared/config';
import { getAgentGoalQuery } from '@/temporal/workflows/agent_goal_workflow';

export async function GET() {
  try {
    const client = await getTemporalClient();
    const handle = client.workflow.getHandle('agent-workflow');
    
    const agentGoal = await handle.query(getAgentGoalQuery);
    return NextResponse.json(agentGoal);
  } catch (error: any) {
    console.error('Error getting agent goal:', error);
    if (error.name === 'WorkflowNotFoundError' || error.message.includes('not found') || error.message.includes('No poller seen')) {
        return NextResponse.json({});
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
