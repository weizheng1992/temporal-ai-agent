import { memo } from "react";

const LoadingIndicator = memo(() => {
  return (
    <div className="flex items-center justify-center space-x-2 pb-4" role="status" aria-label="Loading">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className={`h-2 w-2 animate-ping rounded-full bg-blue-600 ${i > 0 ? `delay-${i}00` : ""}`}
        />
      ))}
      <span className="sr-only">Loading...</span>
    </div>
  );
});

LoadingIndicator.displayName = "LoadingIndicator";

export default LoadingIndicator;
