export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

const REQUEST_TIMEOUT_MS = Number(process.env.NEXT_PUBLIC_API_TIMEOUT_MS) || 30000;

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
  }
}

async function handleResponse(response: Response) {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new ApiError(errorData.message || 'An error occurred', response.status);
  }
  return response.json();
}

async function fetchWithTimeout(url: string, options: RequestInit = {}, timeout = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    return res;
  } catch (error: any) {
    if (error.name === 'AbortError') {
      throw new ApiError('Request timed out', 408);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

export type Actor = 'user' | 'agent';

export interface AgentResponseData {
  response: string;
  next?: 'done' | 'confirm' | string;
  tool?: string;
  args?: Record<string, any>;
  force_confirm?: boolean;
}

export interface MessageType {
  actor: Actor;
  response: string | AgentResponseData;
}

export interface ConversationHistoryResponse {
  messages: MessageType[];
}

export interface GoalSummary {
  id: string;
  agent_name: string;
  category_tag: string;
  agent_friendly_description: string;
}

export interface GoalsResponse {
  goals: GoalSummary[];
}

export const apiService = {
  async getGoals(): Promise<GoalsResponse> {
    try {
      const res = await fetchWithTimeout(`${API_BASE_URL}/goals`);
      return handleResponse(res);
    } catch (error: any) {
      if (error instanceof ApiError) throw error;
      throw new ApiError('Failed to fetch goals', error.status || 500);
    }
  },

  async getConversationHistory(): Promise<ConversationHistoryResponse> {
    try {
      const res = await fetchWithTimeout(`${API_BASE_URL}/get-conversation-history`);
      return handleResponse(res);
    } catch (error: any) {
      if (error instanceof ApiError) throw error;
      throw new ApiError('Failed to fetch conversation history', error.status || 500);
    }
  },

  async sendMessage(message: string, goalId?: string): Promise<any> {
    if (!message?.trim()) {
      throw new ApiError('Message cannot be empty', 400);
    }

    const params = new URLSearchParams({ prompt: message });
    if (goalId) params.set('goalId', goalId);

    try {
      const res = await fetchWithTimeout(
        `${API_BASE_URL}/send-prompt?${params.toString()}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
      return handleResponse(res);
    } catch (error: any) {
      if (error instanceof ApiError) throw error;
      throw new ApiError('Failed to send message', error.status || 500);
    }
  },

  async startWorkflow(goalId?: string): Promise<any> {
    try {
      const res = await fetchWithTimeout(`${API_BASE_URL}/start-workflow`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ goalId }),
      });
      return handleResponse(res);
    } catch (error: any) {
      if (error instanceof ApiError) throw error;
      throw new ApiError('Failed to start workflow', error.status || 500);
    }
  },

  async confirm(): Promise<any> {
    try {
      const res = await fetchWithTimeout(`${API_BASE_URL}/confirm`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      return handleResponse(res);
    } catch (error: any) {
      if (error instanceof ApiError) throw error;
      throw new ApiError('Failed to confirm action', error.status || 500);
    }
  },
};
