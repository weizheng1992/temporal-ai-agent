import { readFileSync } from 'node:fs';

const source = readFileSync('src/app/page.tsx', 'utf8');

if (!source.includes('function shouldPollConversation(')) {
  throw new Error('Expected page to derive whether conversation polling should continue');
}

if (!source.includes('refetchInterval: (query) =>')) {
  throw new Error('Expected refetchInterval to derive polling from the latest query data');
}

if (!source.includes('shouldPollConversation(') || !source.includes('? POLL_INTERVAL : false')) {
  throw new Error('Expected refetchInterval to stop when conversation polling is not needed');
}

if (source.includes('refetchInterval: POLL_INTERVAL')) {
  throw new Error('Expected refetchInterval not to poll unconditionally');
}

if (!source.includes('conversation.length === 0')) {
  throw new Error('Expected polling to stop when there are no messages');
}

if (!source.includes("lastMsg.actor === 'user'") && !source.includes('lastMsg.actor === "user"')) {
  throw new Error('Expected polling to continue after a user message while waiting for the agent');
}

if (source.includes("lastMsg.response.next !== 'done'") || source.includes('lastMsg.response.next !== "done"')) {
  throw new Error('Expected polling to stop after agent messages, including question/confirm responses');
}

if (!source.includes("return lastMsg.actor === 'user'") && !source.includes('return lastMsg.actor === "user"')) {
  throw new Error('Expected polling to continue only while waiting for an agent response after a user message');
}
