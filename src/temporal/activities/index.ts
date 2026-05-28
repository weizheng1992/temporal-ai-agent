import { ToolPromptInput, ValidationInput, ValidationResult } from '../models/data_types';
import { generateOpenAIToolPlanner } from './ai_activities';
import { handleNativeTool } from '../tools';

export async function agent_validatePrompt(input: ValidationInput): Promise<ValidationResult> {
  const toolsDescription = input.agent_goal.tools.map(tool => {
    let toolStr = `Tool: ${tool.name}\nDescription: ${tool.description}\nArguments: `;
    toolStr += tool.arguments.map(arg => `${arg.name} (${arg.type})`).join(', ');
    return toolStr;
  }).join('\n');

  const historyStr = JSON.stringify(input.conversation_history, null, 2);

  const contextInstructions = `The agent goal and tools are as follows:
    Description: ${input.agent_goal.description}
    Available Tools:
    ${toolsDescription}
    The conversation history to date is:
    ${historyStr}`;

  const validationPrompt = `The user's prompt is: "${input.prompt}"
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

  const promptInput: ToolPromptInput = {
    prompt: validationPrompt,
    context_instructions: contextInstructions,
  };

  const result = await prompt_llm(promptInput);

  return {
    validationResult: result.validationResult ?? false,
    validationFailedReason: result.validationFailedReason ?? {},
  };
}

export async function prompt_llm(input: ToolPromptInput): Promise<any> {
  return await generateOpenAIToolPlanner(input);
}

export async function agent_toolPlanner(input: ToolPromptInput): Promise<any> {
  return await prompt_llm(input);
}

export async function execute_native_tool(toolName: string, args: any): Promise<any> {
  return await handleNativeTool(toolName, args);
}
