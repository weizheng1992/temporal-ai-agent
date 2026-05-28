import { condition, defineQuery, defineSignal, proxyActivities, setHandler } from '@temporalio/workflow';
import { CombinedInput, ConversationHistory, MessageType, AgentGoal, ValidationResult } from '../models/data_types';
import { generate_genai_prompt, generate_tool_completion_prompt } from '../prompts/agent_prompt_generators';

const activities = proxyActivities<typeof import('../activities')>({
  startToCloseTimeout: '1 minute',
  retry: {
    initialInterval: '5 seconds',
    backoffCoefficient: 1,
    maximumAttempts: 3,
  }
});

export const userPromptSignal = defineSignal<[string]>('user_prompt');
export const confirmSignal = defineSignal('confirm');
export const endChatSignal = defineSignal('end_chat');

export const getConversationHistoryQuery = defineQuery<ConversationHistory>('get_conversation_history');
export const getLatestToolDataQuery = defineQuery<any>('get_latest_tool_data');
export const getAgentGoalQuery = defineQuery<AgentGoal>('get_agent_goal');

export async function AgentGoalWorkflow(combinedInput: CombinedInput): Promise<string> {
  let conversationHistory: ConversationHistory = { messages: [] };
  let promptQueue: string[] = [];
  let chatEnded = false;
  let toolData: any = null;
  let confirmed = false;
  let toolResults: any[] = [];
  let goal = combinedInput.agent_goal;
  
  const multiGoalMode = false;
  let currentTool: string | null = null;
  let waitingForConfirm = false;

  setHandler(userPromptSignal, (prompt: string) => {
    promptQueue.push(prompt);
  });

  setHandler(confirmSignal, () => {
    if (waitingForConfirm) {
      confirmed = true;
    }
  });

  setHandler(endChatSignal, () => {
    chatEnded = true;
  });

  setHandler(getConversationHistoryQuery, () => conversationHistory);
  setHandler(getLatestToolDataQuery, () => toolData);
  setHandler(getAgentGoalQuery, () => goal);

  function addMessage(actor: 'user' | 'agent', response: any) {
    conversationHistory.messages.push({ actor, response });
  }

  const starterPrompt = combinedInput.tool_params.prompt_queue ? combinedInput.tool_params.prompt_queue[0] : `### ${goal.starter_prompt}`;
  if (starterPrompt) {
    promptQueue.push(starterPrompt);
  }

  while (true) {
    await condition(() => promptQueue.length > 0 || chatEnded || confirmed);

    if (chatEnded) {
      return JSON.stringify(conversationHistory);
    }

    if (confirmed && waitingForConfirm && currentTool) {
      // Execute the tool
      confirmed = false;
      waitingForConfirm = false;
      
      const confirmedToolData = { ...toolData, next: "user_confirmed_tool_run" };
      addMessage('agent', confirmedToolData);

      // Execute native tool activity
      const result = await activities.execute_native_tool(currentTool, toolData.args || {});
      toolResults.push({ ...result, tool: currentTool });

      const completionPrompt = generate_tool_completion_prompt(currentTool, result);
      promptQueue.push(completionPrompt);
      currentTool = null;
      continue;
    }

    if (promptQueue.length > 0) {
      const prompt = promptQueue.shift()!;
      
      // If it doesn't start with ###, it's a regular user message
      if (!prompt.startsWith('###')) {
        addMessage('user', prompt);
      } else {
        // Log hidden prompt
        console.log(`Processing hidden prompt: ${prompt}`);
      }

      // Validate prompt
      const toolsDescription = goal.tools.map(tool => {
        let toolStr = `Tool: ${tool.name}\nDescription: ${tool.description}\nArguments: `;
        toolStr += tool.arguments.map(arg => `${arg.name} (${arg.type})`).join(', ');
        return toolStr;
      }).join('\n');

      const historyStr = JSON.stringify(conversationHistory, null, 2);

      const validationContextInstructions = `The agent goal and tools are as follows:
        Description: ${goal.description}
        Available Tools:
        ${toolsDescription}
        The conversation history to date is:
        ${historyStr}`;

      const validationPrompt = `The user's prompt is: "${prompt}"
        Please validate if this prompt makes sense given the agent goal and conversation history.
        If the prompt makes sense toward the goal then validationResult should be true.
        If the prompt is wildly nonsensical or makes no sense toward the goal and current conversation history then validationResult should be false.
        If the response is low content such as "yes" or "that's right" then the user is probably responding to a previous prompt.
         Therefore examine it in the context of the conversation history to determine if it makes sense and return true if it makes sense.
        Return ONLY a JSON object with the following structure:
            "validationResult": true/false,
            "validationFailedReason": "If validationResult is false, provide a clear explanation to the user in the response field
            about why their request doesn't make sense in the context and what information they should provide instead.
            validationFailedReason should contain JSON in the format
            {
                "next": "question",
                "response": "[your reason here and a response to get the user back on track with the agent goal]"
            }
            If validationResult is true (the prompt makes sense), return an empty dict as its value {}"
        `;

      const validationResult = await activities.prompt_llm({
        prompt: validationPrompt,
        context_instructions: validationContextInstructions,
      }) as ValidationResult;

      if (!validationResult.validationResult && !prompt.startsWith('###')) {
        addMessage('agent', validationResult.validationFailedReason);
        continue;
      }

      // Generate AI response
      const genaiPrompt = generate_genai_prompt(goal, conversationHistory, multiGoalMode);

      const aiResponse = await activities.prompt_llm({
        prompt: prompt,
        context_instructions: genaiPrompt
      });

      toolData = aiResponse;
      addMessage('agent', toolData);

      if (toolData.next === 'confirm' && toolData.tool) {
        currentTool = toolData.tool;
        waitingForConfirm = true;
      } else if (toolData.next === 'done') {
        chatEnded = true;
      }
    }
  }
}
