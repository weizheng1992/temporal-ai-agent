import { memo, useEffect, useRef, useState } from "react";
import MessageBubble from "./MessageBubble";
import ConfirmInline from "./ConfirmInline";
import type { AgentResponseData } from "@/lib/api";

interface LLMResponseProps {
  data: AgentResponseData;
  onConfirm?: () => Promise<void>;
  isLastMessage: boolean;
  onHeightChange?: () => void;
}

const LLMResponse = memo(({ data, onConfirm, isLastMessage, onHeightChange }: LLMResponseProps) => {
  const [isConfirmed, setIsConfirmed] = useState(false);
  const responseRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isLastMessage && responseRef.current && onHeightChange) {
      onHeightChange();
    }
  }, [isLastMessage, isConfirmed, onHeightChange]);

  const handleConfirm = async () => {
    try {
      if (onConfirm) await onConfirm();
      setIsConfirmed(true);
    } catch (error) {
      console.error("Error confirming action:", error);
    }
  };

  const responseText = typeof data?.response === "object" ? (data.response as any).response : data?.response;
  const displayText = (responseText || "").trim();
  const requiresConfirm = data.next === "confirm" && Boolean(data.tool) && isLastMessage;
  const defaultText = requiresConfirm ? `Agent is ready to run "${data.tool}". Please confirm.` : "";

  return (
    <div ref={responseRef} className="space-y-2 whitespace-pre-line">
      <MessageBubble message={{ response: displayText || defaultText }} />
      {requiresConfirm && (
        <ConfirmInline data={data} confirmed={isConfirmed} onConfirm={handleConfirm} />
      )}
      {!requiresConfirm && data.tool && data.next === "confirm" && (
        <div className="text-center text-sm text-green-600 dark:text-green-400">
          <div>
            Agent chose tool: <strong>{data.tool ?? "Unknown"}</strong>
          </div>
        </div>
      )}
    </div>
  );
});

LLMResponse.displayName = "LLMResponse";

export default LLMResponse;
