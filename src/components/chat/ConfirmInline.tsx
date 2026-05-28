import { memo, useState } from "react";
import { Button } from "@/components/ui/button";
import { PlayIcon, Loader2 } from "lucide-react";
import type { AgentResponseData } from "@/lib/api";

interface ConfirmInlineProps {
  data: AgentResponseData;
  confirmed: boolean;
  onConfirm: () => void;
}

const ConfirmInline = memo(({ data, confirmed, onConfirm }: ConfirmInlineProps) => {
  const { args = {}, tool } = data || {};

  const [showAll, setShowAll] = useState(false);
  const argEntries = Object.entries(args);
  const shouldCollapse = argEntries.length > 4 && !showAll;

  const RenderValue = ({ value }: { value: any }) => {
    if (value === null || value === undefined) return <span className="italic">-</span>;

    if (Array.isArray(value)) {
      return (
        <ol className="list-decimal space-y-0.5 pl-4">
          {value.map((v, i) => (
            <li key={i} className="flex gap-1">
              <RenderValue value={v} />
            </li>
          ))}
        </ol>
      );
    }

    if (typeof value === "object") {
      return (
        <ul className="list-disc space-y-0.5 pl-4 marker:text-green-500 dark:marker:text-green-400">
          {Object.entries(value).map(([k, v]) => (
            <li key={k} className="flex gap-1">
              <span className="capitalize text-gray-600 dark:text-gray-300">{k}:&nbsp;</span>
              <RenderValue value={v} />
            </li>
          ))}
        </ul>
      );
    }

    return <span className="font-medium text-gray-800 dark:text-gray-100">{String(value)}</span>;
  };

  const cardBase = "mt-2 rounded-lg border-l-4 border-green-500 bg-gray-100/60 p-3 shadow-sm dark:bg-gray-800/60";

  if (confirmed) {
    return (
      <div className={`${cardBase} flex items-center gap-3`} role="status">
        <Loader2 className="h-4 w-4 animate-spin text-green-600 dark:text-green-400" />
        <span className="text-sm text-gray-700 dark:text-gray-200">
          Running <strong className="font-semibold">{tool ?? "Unknown"}</strong> …
        </span>
      </div>
    );
  }

  return (
    <div className={`${cardBase} space-y-2`} role="group">
      <div className="flex items-center gap-2">
        <PlayIcon className="h-5 w-5 shrink-0 text-green-600 dark:text-green-400" />
        <p className="text-sm font-medium text-gray-700 dark:text-gray-200">
          Ready to run <strong>{tool ?? "Unknown"}</strong>
        </p>
      </div>

      {argEntries.length > 0 && (
        <div className="text-sm text-gray-700 dark:text-gray-300">
          {argEntries
            .slice(0, shouldCollapse ? 4 : argEntries.length)
            .map(([k, v]) => (
              <div key={k} className="flex gap-1">
                <span className="capitalize">{k}:&nbsp;</span>
                <RenderValue value={v} />
              </div>
            ))}
          {shouldCollapse && (
            <button
              onClick={() => setShowAll(true)}
              className="mt-1 text-xs text-green-600 underline hover:no-underline dark:text-green-400"
            >
              …show all
            </button>
          )}
          {showAll && argEntries.length > 4 && (
            <button
              onClick={() => setShowAll(false)}
              className="mt-1 block text-xs text-green-600 underline hover:no-underline dark:text-green-400"
            >
              show less
            </button>
          )}
        </div>
      )}

      <div className="text-right">
        <Button
          onClick={onConfirm}
          className="bg-green-600 text-white hover:bg-green-700 sm:animate-none"
          size="sm"
        >
          Confirm
        </Button>
      </div>
    </div>
  );
});

ConfirmInline.displayName = "ConfirmInline";

export default ConfirmInline;
