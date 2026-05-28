import { Worker } from '@temporalio/worker';
import * as activities from '../activities';
import { TEMPORAL_TASK_QUEUE } from '../shared/config';
import * as dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env.local') });

async function run() {
  const worker = await Worker.create({
    workflowsPath: require.resolve('../workflows'),
    activities,
    taskQueue: TEMPORAL_TASK_QUEUE,
  });

  console.log('Worker is starting...');
  await worker.run();
}

run().catch((err) => {
  console.error('Worker failed to start:', err);
  process.exit(1);
});
