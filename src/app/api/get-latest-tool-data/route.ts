import { NextResponse } from 'next/server';
import { getTemporalClient } from '@/temporal/shared/config';
import { getLatestToolDataQuery } from '@/temporal/workflows/agent_goal_workflow';

export async function GET() {
  try {
    const client = await getTemporalClient();
    const handle = client.workflow.getHandle('agent-workflow');
    
    const toolData = await handle.query(getLatestToolDataQuery);
    return NextResponse.json(toolData);
  } catch (error: any) {
    console.error('Error getting tool data:', error);
    if (error.name === 'WorkflowNotFoundError' || error.message.includes('not found') || error.message.includes('No poller seen')) {
        return NextResponse.json({});
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
