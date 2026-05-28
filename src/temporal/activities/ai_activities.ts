import { generateText } from 'ai';
import { createOpenAI } from '@ai-sdk/openai';
import { ToolPromptInput } from '../models/data_types';

export async function generateOpenAIToolPlanner(input: ToolPromptInput): Promise<any> {
  const modelName = process.env.LLM_MODEL || 'gpt-4o';
  
  // Try to clean up model name if it has provider prefix for ai-sdk
  const cleanModelName = modelName.startsWith('openai/') ? modelName.replace('openai/', '') : modelName;

  try {
    const openaiProvider = process.env.LLM_BASE_URL 
      ? createOpenAI({ baseURL: process.env.LLM_BASE_URL, apiKey: process.env.OPENAI_API_KEY || 'dummy' }) 
      : createOpenAI({ apiKey: process.env.OPENAI_API_KEY || 'dummy' });

    console.log('[AI activity] model', cleanModelName);

    const { text } = await generateText({
      model: openaiProvider.chat(cleanModelName),
      messages: [
        {
          role: 'system',
          content: `${input.context_instructions}. The current date is ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`,
        },
        {
          role: 'user',
          content: input.prompt,
        },
      ],
    });

    console.log('[AI activity] raw text', text);

    const sanitized = sanitizeJsonResponse(text);
    const parsed = JSON.parse(sanitized);
    console.log('[AI activity] parsed JSON', parsed);
    return parsed;
  } catch (error) {
    console.error('Error in LLM completion:', error);
    throw error;
  }
}

function sanitizeJsonResponse(content: string): string {
  if (!content) return '{}';
  let cleaned = content.trim();
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.substring(7);
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.substring(3);
  }
  if (cleaned.endsWith('```')) {
    cleaned = cleaned.substring(0, cleaned.length - 3);
  }
  return cleaned.trim();
}
