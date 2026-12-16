"use client";

import { Check, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import { encodeArticleId } from "@/lib/articleUtils";

interface ShareProps {
  article: { title?: string | null; url?: string | null };
  compact?: boolean;
}

export default function ArticleShareButton({ article, compact }: ShareProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timeout = window.setTimeout(() => setCopied(false), 2200);
    return () => window.clearTimeout(timeout);
  }, [copied]);

  const source = article.url;
  if (!source || !/^https?:\/\//i.test(source)) return null;

  async function share(sourceUrl: string) {
    const url = new URL(`/article/${encodeArticleId(sourceUrl)}`, window.location.origin).href;
    if (navigator.share) {
      try {
        await navigator.share({ title: article.title || "Article", url });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      window.prompt("Copy article link", url);
    }
  }

  const Icon = copied ? Check : Share2;
  return (
    <button
      type="button"
      aria-label={article.title ? `Share article: ${article.title}` : "Share article"}
      title={copied ? "Link copied" : "Share article"}
      onClick={() => share(source)}
      className={`absolute z-20 inline-flex cursor-pointer items-center justify-center gap-2 bg-transparent text-blue-500 drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)] transition hover:scale-105 hover:text-blue-400 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current ${
        compact ? "bottom-1 right-1 size-8" : "bottom-3 right-3 h-10 min-w-10 px-2.5"
      }`}
    >
      <Icon size={compact ? 14 : 16} strokeWidth={2.25} aria-hidden />
      <span role="status" className={copied && !compact ? "text-xs font-medium" : "sr-only"}>
        {copied && "Link copied"}
      </span>
    </button>
  );
}
