import { NextResponse } from "next/server";
import { getTemporalClient } from "@/temporal/shared/config";
import { endChatSignal } from "@/temporal/workflows/agent_goal_workflow";

export async function POST() {
  try {
    const client = await getTemporalClient();
    const handle = client.workflow.getHandle("agent-workflow");
    
    await handle.signal(endChatSignal);
    
    return NextResponse.json({ message: "End chat signal sent." });
  } catch (error: any) {
    console.error("Error sending end-chat:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
