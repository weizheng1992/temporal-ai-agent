import { Client, Connection } from '@temporalio/client';

export const TEMPORAL_TASK_QUEUE = process.env.TEMPORAL_TASK_QUEUE || 'ai-agent-task-queue';

let client: Client | null = null;

export async function getTemporalClient(): Promise<Client> {
  if (!client) {
    const connection = await Connection.connect({
      address: process.env.TEMPORAL_ADDRESS || 'localhost:7233',
    });
    client = new Client({
      connection,
      namespace: process.env.TEMPORAL_NAMESPACE || 'default',
    });
  }
  return client;
}
