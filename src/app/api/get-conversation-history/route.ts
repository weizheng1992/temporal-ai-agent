import { NextResponse } from 'next/server';
import { getTemporalClient } from '@/temporal/shared/config';
import { getConversationHistoryQuery } from '@/temporal/workflows/agent_goal_workflow';

export async function GET() {
  try {
    const client = await getTemporalClient();
    const handle = client.workflow.getHandle('agent-workflow');
    
    // In actual app we should describe the workflow and check if it's completed or failed
    const conversationHistory = await handle.query(getConversationHistoryQuery);
    return NextResponse.json(conversationHistory);
  } catch (error: any) {
    console.error('Error getting conversation history:', error);
    if (error.name === 'WorkflowNotFoundError' || error.message.includes('not found') || error.message.includes('No poller seen')) {
        return NextResponse.json({ messages: [] });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
