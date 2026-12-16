"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import { X } from "lucide-react";
import LottiePlayer from "./LottiePlayer";

const DOWNLOADED_KEY = "nextnews_app_downloaded";
const DISMISSED_KEY = "nextnews_download_popup_dismissed_until";
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform?: string }>;
};

let downloadedFallback = false;
let dismissedUntilFallback = 0;

function readStorageValue(key: string) {
  if (typeof window === "undefined") return null;

  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorageValue(key: string, value: string) {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Keep the component functional in browsers that block localStorage.
  }
}

function markDownloaded() {
  downloadedFallback = true;
  writeStorageValue(DOWNLOADED_KEY, "true");
}

function dismissForOneDay() {
  dismissedUntilFallback = Date.now() + ONE_DAY_MS;
  writeStorageValue(DISMISSED_KEY, String(dismissedUntilFallback));
}

function shouldShowPopup() {
  const isDownloaded =
    downloadedFallback || readStorageValue(DOWNLOADED_KEY) === "true";
  if (isDownloaded) return false;

  const dismissedUntilRaw = readStorageValue(DISMISSED_KEY);
  const dismissedUntil = dismissedUntilRaw
    ? Number(dismissedUntilRaw)
    : dismissedUntilFallback;

  return Number.isFinite(dismissedUntil) && dismissedUntil > Date.now()
    ? false
    : true;
}

export default function DownloadNowPopup() {
  const [isVisible, setIsVisible] = useState(false);
  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const syncVisibility = () => setIsVisible(shouldShowPopup());
    const visibilityTimer = window.setTimeout(syncVisibility, 0);

    // Handle beforeinstallprompt event for PWA download functionality
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      deferredPromptRef.current = e as BeforeInstallPromptEvent;
      setIsVisible(shouldShowPopup());
    };

    // Handle standard browser install event detection
    const handleAppInstalled = () => {
      markDownloaded();
      setIsVisible(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.clearTimeout(visibilityTimer);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleDownload = async () => {
    const deferredPrompt = deferredPromptRef.current;

    if (deferredPrompt) {
      try {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === "accepted") {
          markDownloaded();
          setIsVisible(false);
        }
      } catch (err) {
        console.warn("PWA installation prompt error:", err);
        // Fallback: mark as downloaded anyway on click
        markDownloaded();
        setIsVisible(false);
      }
      deferredPromptRef.current = null;
    } else {
      // If deferredPrompt is not available (e.g. running in standalone mode or already installed),
      // fallback to marking as downloaded on button click
      markDownloaded();
      setIsVisible(false);
    }
  };

  const handleClose = () => {
    dismissForOneDay();
    setIsVisible(false);
  };

  const handleDragEnd = (_event: MouseEvent | TouchEvent, info: PanInfo) => {
    if (Math.abs(info.offset.x) > 90 || Math.abs(info.offset.y) > 90) {
      handleClose();
    }
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: -24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ type: "spring", stiffness: 420, damping: 30 }}
          className="fixed top-3 inset-x-0 z-[9999] flex justify-center px-3 sm:px-4 pointer-events-none"
        >
          <motion.div
            drag
            dragElastic={0.2}
            dragMomentum={false}
            onDragEnd={handleDragEnd}
            className="pointer-events-auto flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-xl bg-white/90 dark:bg-slate-900/85 border border-slate-200/90 dark:border-slate-700/80 shadow-[0_8px_24px_-6px_rgba(15,23,42,0.12)] dark:shadow-[0_10px_28px_-6px_rgba(0,0,0,0.65)] backdrop-blur-xl w-full max-w-[360px] sm:max-w-[420px] cursor-grab active:cursor-grabbing select-none"
          >
            <div className="flex items-center gap-2 min-w-0">
              {/* Close button */}
              <button
                type="button"
                onClick={handleClose}
                className="h-6 w-6 shrink-0 rounded-md flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 transition-colors duration-200 cursor-pointer"
                aria-label="Dismiss download banner"
              >
                <X className="h-3.5 w-3.5" />
              </button>

              {/* App icon */}
              <div className="h-6 w-6 shrink-0 rounded-md border border-slate-200/90 dark:border-slate-700/80 bg-white/95 dark:bg-slate-950 p-0.5 flex items-center justify-center shadow-xs">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo1.png"
                  alt="NextNews Logo"
                  className="h-full w-full object-contain rounded-[4px]"
                />
              </div>

              {/* Minimal prompt label */}
              <p className="text-[12.5px] font-medium text-slate-700 dark:text-slate-200 truncate">
                Install{" "}
                <span className="font-semibold text-slate-900 dark:text-white">
                  NextNews
                </span>{" "}
                app
              </p>
            </div>

            {/* Compact CTA button */}
            <button
              type="button"
              onClick={handleDownload}
              className="shrink-0 inline-flex items-center justify-center gap-1.5 rounded-lg border border-blue-500/15 bg-blue-500/10 hover:bg-blue-500/20 px-2.5 py-1 text-[11.5px] font-semibold text-blue-600 transition-colors duration-200 dark:border-blue-400/20 dark:bg-blue-500/15 dark:hover:bg-blue-500/25 dark:text-blue-400 cursor-pointer"
            >
              <span>Get App</span>
              <LottiePlayer
                src="/personalization/download.json"
                className="h-4 w-4"
              />
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
