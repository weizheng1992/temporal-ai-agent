const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';
const REQUEST_TIMEOUT_MS = Number(process.env.NEXT_PUBLIC_API_TIMEOUT_MS) || 15000;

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
    let errorData = {};
    try {
      errorData = await response.json();
    } catch {
      // ignore
    }
    throw new ApiError(
      (errorData as { message?: string }).message || 'An error occurred',
      response.status
    );
  }
  return response.json();
}

async function fetchWithTimeout(url: string, options: RequestInit = {}, timeout = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (error: unknown) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError('Request timed out', 408);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

export const apiService = {
  async getConversationHistory() {
    try {
      const res = await fetchWithTimeout(`${API_BASE_URL}/get-conversation-history`);
      return handleResponse(res);
    } catch (error: unknown) {
      if (error instanceof ApiError) throw error;
      throw new ApiError('Failed to fetch conversation history', (error as ApiError)?.status || 500);
    }
  },

  async sendMessage(message: string) {
    if (!message?.trim()) {
      throw new ApiError('Message cannot be empty', 400);
    }
    try {
      const res = await fetchWithTimeout(
        `${API_BASE_URL}/send-prompt?prompt=${encodeURIComponent(message)}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );
      return handleResponse(res);
    } catch (error: unknown) {
      if (error instanceof ApiError) throw error;
      throw new ApiError('Failed to send message', (error as ApiError)?.status || 500);
    }
  },

  async startWorkflow() {
    try {
      const res = await fetchWithTimeout(`${API_BASE_URL}/start-workflow`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      return handleResponse(res);
    } catch (error: unknown) {
      if (error instanceof ApiError) throw error;
      throw new ApiError('Failed to start workflow', (error as ApiError)?.status || 500);
    }
  },

  async confirm() {
    try {
      const res = await fetchWithTimeout(`${API_BASE_URL}/confirm`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      return handleResponse(res);
    } catch (error: unknown) {
      if (error instanceof ApiError) throw error;
      throw new ApiError('Failed to confirm action', (error as ApiError)?.status || 500);
    }
  },
};
