"use client";

import { useEffect, useRef, useCallback, useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import NavBar from "@/components/chat/NavBar";
import ChatWindow from "@/components/chat/ChatWindow";
import { apiService, ApiError, type GoalSummary, type MessageType } from "@/lib/api";
import { useChatStore } from "@/store/chatStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const POLL_INTERVAL = 600;
const CONVERSATION_FETCH_ERROR_DELAY_MS = 10000;
const CONVERSATION_FETCH_ERROR_THRESHOLD = Math.ceil(CONVERSATION_FETCH_ERROR_DELAY_MS / POLL_INTERVAL);

function shouldPollConversation(conversation: MessageType[]) {
  if (conversation.length === 0) return false;

  const lastMsg = conversation[conversation.length - 1];
  return lastMsg.actor === 'user';
}

export default function ChatPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollTimeoutRef = useRef<NodeJS.Timeout>(null);

  const { userInput, setUserInput, error, setError, clearError } = useChatStore();
  const queryClient = useQueryClient();

  const errorTimerRef = useRef<NodeJS.Timeout>(null);
  const conversationFetchErrorCountRef = useRef(0);
  const [selectedGoalId, setSelectedGoalId] = useState<string>('');

  const handleError = useCallback(
    (err: unknown, context: string) => {
      console.error(`${context}:`, err);
      const isApiError = err instanceof ApiError;
      const status = isApiError ? err.status : 500;

        const isConversationFetchError =
          context === "fetching conversation" && (status === 404 || status === 408 || (err as Error)?.message?.includes('not found') || (err as Error)?.message?.includes('No poller seen'));

      if (isConversationFetchError) {
        if (status === 404) {
          conversationFetchErrorCountRef.current += 1;
          const hasExceededThreshold =
            conversationFetchErrorCountRef.current >= CONVERSATION_FETCH_ERROR_THRESHOLD;

          if (!hasExceededThreshold) {
            return;
          }
        } else {
          conversationFetchErrorCountRef.current = CONVERSATION_FETCH_ERROR_THRESHOLD;
        }
      } else {
        conversationFetchErrorCountRef.current = 0;
      }

      const errorMessage = isConversationFetchError
        ? "Error fetching conversation. Retrying..."
        : `Error ${context.toLowerCase()}. Please try again.`;

      setError({ visible: true, message: errorMessage });

      if (errorTimerRef.current) {
        clearTimeout(errorTimerRef.current);
      }

      if (!isConversationFetchError) {
        errorTimerRef.current = setTimeout(() => clearError(), 3000);
      }
    },
    [setError, clearError]
  );

  const clearErrorOnSuccess = useCallback(() => {
    if (errorTimerRef.current) {
      clearTimeout(errorTimerRef.current);
    }
    conversationFetchErrorCountRef.current = 0;
    clearError();
  }, [clearError]);

  const { data: availableGoals = [] } = useQuery<GoalSummary[]>({
    queryKey: ["goals"],
    queryFn: async () => {
      const data = await apiService.getGoals();
      return data.goals;
    },
  });

  const activeGoalId = selectedGoalId || availableGoals[0]?.id || '';

  const selectedGoal = useMemo(
    () => availableGoals.find((goal: GoalSummary) => goal.id === activeGoalId),
    [availableGoals, activeGoalId]
  );

  const { data: conversationData } = useQuery({
    queryKey: ["conversation"],
    queryFn: async () => {
      try {
        const data = await apiService.getConversationHistory();
        clearErrorOnSuccess();
        return data.messages || [];
      } catch (err) {
        handleError(err, "fetching conversation");
        throw err;
      }
    },
    refetchInterval: (query) => shouldPollConversation(query.state.data || []) ? POLL_INTERVAL : false,
  });

  const conversation = useMemo(() => conversationData || [], [conversationData]);
  const lastMsg = conversation.length > 0 ? conversation[conversation.length - 1] : null;
  const lastAgentResponse = lastMsg?.actor === "agent" && typeof lastMsg.response === "object" ? lastMsg.response : null;
  const pendingToolConfirmation = lastAgentResponse?.next === "confirm" && Boolean(lastAgentResponse.tool);

  // Derive loading and done states
  const loading = lastMsg ? lastMsg.actor !== "agent" : false;
  let done = true;
  if (lastMsg && typeof lastMsg.response === "object" && "next" in lastMsg.response) {
    done = lastMsg.response.next === "done";
  } else if (!lastMsg) {
    done = true;
  }

  const scrollToBottom = useCallback(() => {
    if (containerRef.current) {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
      scrollTimeoutRef.current = setTimeout(() => {
        const element = containerRef.current;
        if (element) element.scrollTop = element.scrollHeight;
        scrollTimeoutRef.current = null;
      }, 100);
    }
  }, []);

  const handleContentChange = useCallback(() => {
    scrollToBottom();
  }, [scrollToBottom]);

  useEffect(() => {
    if (lastMsg) {
      scrollToBottom();
    }
  }, [lastMsg, scrollToBottom]);

  useEffect(() => {
    if (inputRef.current && !loading && !done) {
      inputRef.current.focus();
    }

    return () => {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, [loading, done]);

  const sendMessageMutation = useMutation({
    mutationFn: (msg: string) => apiService.sendMessage(msg, activeGoalId),
    onMutate: () => {
      clearError();
    },
    onError: (err) => {
      handleError(err, "sending message");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["conversation"] });
    },
  });

  const confirmMutation = useMutation({
    mutationFn: () => apiService.confirm(),
    onMutate: () => {
      clearError();
    },
    onError: (err) => {
      handleError(err, "confirming action");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["conversation"] });
    },
  });

  const startWorkflowMutation = useMutation({
    mutationFn: () => apiService.startWorkflow(activeGoalId),
    onMutate: () => {
      clearError();
    },
    onError: (err) => {
      handleError(err, "starting new chat");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["conversation"] });
    },
  });

  const handleSendMessage = () => {
    const trimmedInput = userInput.trim();
    if (!trimmedInput) return;
    setUserInput("");
    sendMessageMutation.mutate(trimmedInput);
  };

  const handleConfirm = async () => {
    await confirmMutation.mutateAsync();
  };

  const isLoadingAction = loading || sendMessageMutation.isPending || confirmMutation.isPending || startWorkflowMutation.isPending;

  return (
    <div className="flex h-screen flex-col">
      <NavBar title="Temporal AI Agent 🤖" />

      {error.visible && (
        <div className="fixed left-1/2 top-16 z-50 -translate-x-1/2 transform rounded bg-red-500 px-4 py-2 text-white shadow-lg transition-opacity duration-300">
          {error.message}
        </div>
      )}

      <div className="flex flex-grow justify-center overflow-hidden px-4 py-2">
        <div className="flex w-full max-w-lg flex-col overflow-hidden rounded bg-white p-8 px-3 shadow-md dark:bg-gray-900">
          <div ref={containerRef} className="flex-grow scroll-smooth overflow-y-auto pb-30 pt-10">
            <ChatWindow
              conversation={conversation}
              loading={isLoadingAction}
              onConfirm={handleConfirm}
              onContentChange={handleContentChange}
            />
            {done && (
              <div className="mt-4 animate-in fade-in text-center text-sm text-gray-500 dark:text-gray-400">
                Chat ended
              </div>
            )}
          </div>
        </div>
      </div>

      <div
        className="fixed bottom-0 left-1/2 w-full max-w-lg -translate-x-1/2 transform border-t border-gray-300 bg-white p-4 shadow-lg transition-all duration-200 dark:border-gray-700 dark:bg-gray-900"
        style={{ zIndex: 10 }}
      >
        {pendingToolConfirmation && (
          <div className="mb-3 rounded-lg border border-green-500 bg-green-50 p-3 text-sm text-green-900 shadow-sm dark:bg-green-950 dark:text-green-100">
            <div className="mb-2 font-medium">
              Ready to run {lastAgentResponse?.tool}
            </div>
            <Button
              type="button"
              onClick={handleConfirm}
              disabled={isLoadingAction}
              className="w-full bg-green-600 text-white hover:bg-green-700"
              aria-label="Confirm tool"
            >
              Confirm Tool
            </Button>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center gap-2"
        >
          <Input
            ref={inputRef}
            type="text"
            className="flex-grow"
            placeholder="Type your message..."
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            disabled={isLoadingAction}
            aria-label="Type your message"
          />
          <Button
            type="submit"
            disabled={isLoadingAction}
            aria-label="Send message"
          >
            Send
          </Button>
        </form>

        <div className="mt-3 flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <select
              value={activeGoalId}
              onChange={(e) => setSelectedGoalId(e.target.value)}
              disabled={isLoadingAction || availableGoals.length === 0}
              aria-label="Select goal"
              className="w-full rounded border border-gray-300 bg-white px-2 py-1 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
            >
              {availableGoals.map((goal) => (
                <option key={goal.id} value={goal.id}>
                  {goal.agent_name}
                </option>
              ))}
            </select>
            {selectedGoal && (
              <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {selectedGoal.agent_friendly_description}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => startWorkflowMutation.mutate()}
            className={`shrink-0 text-sm text-gray-600 underline transition-all duration-200 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 ${
              (!done || startWorkflowMutation.isPending) ? "cursor-not-allowed opacity-0" : ""
            }`}
            disabled={!done || startWorkflowMutation.isPending}
            aria-label="Start new chat"
          >
            Start New Chat
          </button>
        </div>
      </div>
    </div>
  );
}
