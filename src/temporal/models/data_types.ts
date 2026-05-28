export interface ToolArgument {
  name: string;
  type: string;
  description: string;
}

export interface ToolDefinition {
  name: string;
  description: string;
  arguments: ToolArgument[];
}

export interface AgentGoal {
  id: string;
  category_tag: string;
  agent_name: string;
  agent_friendly_description: string;
  tools: ToolDefinition[];
  description: string;
  starter_prompt: string;
  example_conversation_history: string;
  mcp_server_definition?: any;
}

export interface MessageType {
  actor: 'user' | 'agent';
  response: string | AgentResponseData;
}

export interface ConversationHistory {
  messages: MessageType[];
}

export interface AgentResponseData {
  response: string;
  next?: 'done' | 'confirm' | 'question' | string;
  tool?: string;
  args?: Record<string, any>;
  force_confirm?: boolean;
}

export interface AgentGoalWorkflowParams {
  conversation_summary: string | null;
  prompt_queue: string[] | null;
}

export interface CombinedInput {
  tool_params: AgentGoalWorkflowParams;
  agent_goal: AgentGoal;
}

export interface ToolPromptInput {
  prompt: string;
  context_instructions: string;
}

export interface ValidationInput {
  prompt: string;
  conversation_history: ConversationHistory;
  agent_goal: AgentGoal;
}

export interface ValidationResult {
  validationResult: boolean;
  validationFailedReason: any;
}
