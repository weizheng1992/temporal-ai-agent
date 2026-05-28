import { memo, useCallback, Component, ReactNode, ErrorInfo } from "react";
import LLMResponse from "./LLMResponse";
import MessageBubble from "./MessageBubble";
import LoadingIndicator from "./LoadingIndicator";
import type { MessageType } from "@/lib/api";

interface ChatErrorBoundaryProps {
  children: ReactNode;
}

interface ChatErrorBoundaryState {
  hasError: boolean;
}

class ChatErrorBoundary extends Component<ChatErrorBoundaryProps, ChatErrorBoundaryState> {
  constructor(props: ChatErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(_: Error): ChatErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("ChatWindow error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-4 text-center text-red-500">
          Something went wrong. Please Terminate the workflow and try again.
        </div>
      );
    }
    return this.props.children;
  }
}

const safeParse = (str: any) => {
  try {
    return typeof str === "string" ? JSON.parse(str) : str;
  } catch (err) {
    console.error("safeParse error:", err, "Original string:", str);
    return str;
  }
};

interface MessageProps {
  msg: MessageType;
  idx: number;
  isLastMessage: boolean;
  onConfirm?: () => Promise<void>;
  onContentChange?: () => void;
}

const Message = memo(({ msg, isLastMessage, onConfirm, onContentChange }: MessageProps) => {
  const { actor, response } = msg;

  if (actor === "user") {
    return <MessageBubble message={{ response }} isUser />;
  }

  if (actor === "agent") {
    const data = safeParse(response);
    return (
      <LLMResponse
        data={data}
        onConfirm={onConfirm}
        isLastMessage={isLastMessage}
        onHeightChange={onContentChange}
      />
    );
  }

  return null;
});

Message.displayName = "Message";

interface ChatWindowProps {
  conversation: MessageType[];
  loading: boolean;
  onConfirm?: () => Promise<void>;
  onContentChange?: () => void;
}

const ChatWindow = memo(({ conversation, loading, onConfirm, onContentChange }: ChatWindowProps) => {
  const validateConversation = useCallback((conv: any) => {
    if (!Array.isArray(conv)) {
      console.error("ChatWindow expected conversation to be an array, got:", conv);
      return [];
    }
    return conv;
  }, []);

  const filtered = validateConversation(conversation).filter((msg: MessageType) => {
    return msg.actor === "user" || msg.actor === "agent";
  });

  return (
    <ChatErrorBoundary>
      <div className="flex flex-grow flex-col">
        <div className="flex flex-grow flex-col justify-end space-y-3 overflow-y-auto">
          {filtered.map((msg: MessageType, idx: number) => (
            <Message
              key={`${msg.actor}-${idx}-${typeof msg.response === "string" ? msg.response : (msg.response as any)?.response}`}
              msg={msg}
              idx={idx}
              isLastMessage={idx === filtered.length - 1}
              onConfirm={onConfirm}
              onContentChange={onContentChange}
            />
          ))}
          {loading && (
            <div className="flex justify-center pt-2">
              <LoadingIndicator />
            </div>
          )}
        </div>
      </div>
    </ChatErrorBoundary>
  );
});

ChatWindow.displayName = "ChatWindow";

export default ChatWindow;
