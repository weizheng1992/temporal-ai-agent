import { memo } from "react";
import type { AgentResponseData } from "@/lib/api";
import { cn } from "@/lib/utils";

interface MessageBubbleProps {
  message: { response: string | AgentResponseData };
  fallback?: string;
  isUser?: boolean;
}

const MessageBubble = memo(({ message, fallback = "", isUser = false }: MessageBubbleProps) => {
  const rawResponse = typeof message.response === 'object' ? message.response.response : message.response;
  const displayText = (rawResponse || fallback).trim();

  if (displayText.startsWith("###")) {
    return null;
  }

  const renderTextWithLinks = (text: string) => {
    // First handle image markdown: ![alt text](url)
    const imageRegex = /!\[([^\]]*)\]\(([^)]+)\)/g;
    const urlRegex = /(https?:\/\/[^\s]+)/g;

    const imageParts = text.split(imageRegex);

    return imageParts
      .map((part, index) => {
        // Every third element (starting from index 2) is an image URL
        if (index > 0 && (index - 2) % 3 === 0) {
          const altText = imageParts[index - 1];
          const imageUrl = part;
          return (
            <img
              key={`img-${index}`}
              src={imageUrl}
              alt={altText}
              className="mx-auto mt-2 mb-2 block h-auto max-w-full rounded border border-gray-300 dark:border-gray-600"
              style={{ maxHeight: "200px" }}
              loading="lazy"
            />
          );
        }
        // Skip alt text parts (every second element after first)
        if (index > 0 && (index - 1) % 3 === 0) {
          return null;
        }

        // Handle regular text and links
        const linkParts = part.split(urlRegex);
        return linkParts.map((linkPart, linkIndex) => {
          if (urlRegex.test(linkPart)) {
            return (
              <a
                key={`link-${index}-${linkIndex}`}
                href={linkPart}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-500 underline hover:text-blue-600"
                aria-label={`External link to ${linkPart}`}
              >
                {linkPart}
              </a>
            );
          }
          return <span key={`text-${index}-${linkIndex}`}>{linkPart}</span>;
        });
      })
      .filter(Boolean);
  };

  return (
    <div
      className={cn(
        "mb-1 inline-block max-w-[75%] break-words rounded-lg px-4 py-2 transition-colors duration-200",
        isUser
          ? "ml-auto bg-blue-100 dark:bg-blue-900 dark:text-white"
          : "mr-auto bg-gray-200 dark:bg-gray-700 dark:text-white"
      )}
      role="article"
      aria-label={`${isUser ? "User" : "Agent"} message`}
    >
      {renderTextWithLinks(displayText)}
    </div>
  );
});

MessageBubble.displayName = "MessageBubble";

export default MessageBubble;
