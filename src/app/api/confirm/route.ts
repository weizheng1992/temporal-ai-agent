import { NextResponse } from 'next/server';
import { getTemporalClient } from '@/temporal/shared/config';
import { confirmSignal } from '@/temporal/workflows/agent_goal_workflow';

export async function POST() {
  try {
    const client = await getTemporalClient();
    const handle = client.workflow.getHandle('agent-workflow');
    
    await handle.signal(confirmSignal);
    
    return NextResponse.json({ message: 'Confirm signal sent.' });
  } catch (error: any) {
    console.error('Error sending confirm:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
