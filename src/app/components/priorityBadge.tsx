"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { Check } from "lucide-react";

const bands = [
  { name: "Hot", range: "Up to 32 hours", color: "text-red-600", dot: "bg-red-500" },
  { name: "Recent", range: "Over 32 to 64 hours", color: "text-blue-600", dot: "bg-blue-400" },
  { name: "Older", range: "Over 64 hours", color: "text-slate-400", dot: "bg-slate-400" },
];

function subscribeToTime(update: () => void) {
  const timer = window.setInterval(update, 60_000);
  return () => window.clearInterval(timer);
}

function currentMinute() {
  return Math.floor(Date.now() / 60_000);
}

function describeAge(minutes: number) {
  if (minutes < 1) return "Published just now";
  if (minutes < 60) return `Published ${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours >= 72) return `Published ${Math.floor(hours / 24)} days ago`;
  const rest = minutes % 60;
  return `Published ${hours}h${rest ? ` ${rest}m` : ""} ago`;
}

export default function PriorityBadge({ publishedAt }: { publishedAt: string }) {
  const now = useSyncExternalStore(subscribeToTime, currentMinute, () => null);
  const [mode, setMode] = useState<"closed" | "preview" | "pinned">("closed");
  const root = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const open = mode !== "closed";

  useEffect(() => {
    if (!open) return;
    function dismissOutside(event: Event) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) {
        setMode("closed");
      }
    }
    function dismissEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setMode("closed");
    }
    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("focusin", dismissOutside);
    document.addEventListener("keydown", dismissEscape);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("focusin", dismissOutside);
      document.removeEventListener("keydown", dismissEscape);
    };
  }, [open]);

  const age = (now ?? 0) - Math.floor(Date.parse(publishedAt) / 60_000);
  const current = now === null || !Number.isFinite(age) || age < 0
    ? null
    : bands[age <= 32 * 60 ? 0 : age <= 64 * 60 ? 1 : 2];
  const className = current?.color ?? "text-slate-400";
  const reason = current ? describeAge(age) : "Publication time unavailable";

  return (
    <div
      ref={root}
      className="absolute right-3 top-3 z-20"
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse" && !open) setMode("preview");
      }}
      onPointerLeave={() => {
        if (mode === "preview") setMode("closed");
      }}
    >
      <button
        type="button"
        aria-label={`${current?.name ?? "Unrated"} ? ${reason}. Show badge guide`}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-describedby={open ? panelId : undefined}
        onClick={() => setMode(mode === "pinned" ? "closed" : "pinned")}
        className="flex cursor-pointer items-center justify-center rounded-full border border-white/15 bg-black/45 p-1.5 shadow-sm backdrop-blur-md transition-colors hover:bg-black/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <svg
          viewBox="0 0 24 28"
          aria-hidden
          className={`h-4 w-4 drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)] ${className}`}
        >
          <g transform="translate(0 -2)">
            <path
              d="M12 3.2L13.9 5.6L16.9 5.2L17.8 8.1L20.6 9.1L20.2 12.1L22.6 13.9L20.2 15.7L20.6 18.7L17.8 19.7L16.9 22.6L13.9 22.2L12 24.8L10.1 22.2L7.1 22.6L6.2 19.7L3.4 18.7L3.8 15.7L1.4 13.9L3.8 12.1L3.4 9.1L6.2 8.1L7.1 5.2L10.1 5.6Z"
              fill="currentColor"
            />
            <circle
              cx="12"
              cy="12"
              r="4.6"
              fill="white"
            />
          </g>
          <path
            d="M7 16.2L4.4 23.8L8 22.9L9.6 26.2L12 19.9"
            fill="currentColor"
          />
          <path
            d="M17 16.2L19.6 23.8L16 22.9L14.4 26.2L12 19.9"
            fill="currentColor"
          />
        </svg>
      </button>
      {open && (
        <div id={panelId} className="absolute right-0 top-full w-56 max-w-[calc(100vw-5rem)] pt-2">
          <div className="rounded-2xl border border-white/20 bg-slate-950/70 p-2 text-xs leading-4 text-white shadow-lg backdrop-blur-xl backdrop-saturate-150">
            <p className="mx-1.5 mb-1.5 border-b border-white/15 pb-2 pt-1 font-semibold">
              {reason}
            </p>
            <ul>
              {bands.map((band) => (
                <li
                  key={band.name}
                  aria-current={current === band ? "true" : undefined}
                  className={`flex items-center gap-1.5 rounded-lg px-1.5 py-1.5 ${current === band ? "bg-white/15" : ""}`}
                >
                  <span className={`size-2 shrink-0 rounded-full ${band.dot}`} />
                  <span className="font-semibold">{band.name}</span>
                  {current === band && <Check size={12} aria-hidden />}
                  <span className="ml-auto text-[11px] text-slate-100">{band.range}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
