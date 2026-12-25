"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

interface CopyShareLinkButtonProps {
  path: string;
  label?: string;
}

/**
 * Copies the full shareable URL (origin + path) for a saved scenario.
 */
export function CopyShareLinkButton({
  path,
  label = "Copy Shareable Link",
}: CopyShareLinkButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const fullUrl = `${window.location.origin}${path}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-surface-subtle cursor-pointer"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" />
          Copied Link
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          {label}
        </>
      )}
    </button>
  );
}
