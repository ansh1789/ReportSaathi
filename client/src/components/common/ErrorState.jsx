import React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

export default function ErrorState({
  title = "Something went wrong",
  message = "We could not load this content right now.",
  onRetry,
}) {
  return (
    <div className="card border-rose-200 bg-rose-50/60 p-6 text-center">
      <AlertCircle className="h-8 w-8 text-rose-500 mx-auto mb-2.5" />
      <h3 className="text-sm font-semibold text-rose-900">{title}</h3>
      <p className="mt-1 text-sm text-rose-700 max-w-md mx-auto">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary mt-4 text-xs">
          <RefreshCw className="h-3.5 w-3.5" /> Try Again
        </button>
      )}
    </div>
  );
}
