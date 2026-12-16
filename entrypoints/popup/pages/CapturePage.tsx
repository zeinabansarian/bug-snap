import {
  useEffect,
  useRef,
  useState,
} from "react";

import { browser } from "wxt/browser";

import {
  Globe,
  Scan,
  Info,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import CaptureOptions from "../components/CaptureOptions";

import ScreenshotPreview from "../components/ScreenshotPreview";



import type {
  ActivePageInfo,
  CaptureOptionsType,
  ScreenshotData,
} from "../types";
import { captureScreenshot, downloadScreenshot } from "@/entrypoints/services/screenshot.service";

interface CapturePageProps {
  options: CaptureOptionsType;

  onChangeOption: (
    key: keyof CaptureOptionsType
  ) => void;
}

export default function CapturePage({
  options,
  onChangeOption,
}: CapturePageProps) {
  const [page, setPage] =
    useState<ActivePageInfo | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [capturing, setCapturing] =
    useState(false);

  const [error, setError] =
    useState("");

  const [screenshot, setScreenshot] =
    useState<ScreenshotData | null>(null);

  const captureLock = useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function getActivePage() {
      try {
        const [tab] = await browser.tabs.query({
          active: true,
          currentWindow: true,
        });

        if (tab && !cancelled) {
          setPage({
            title: tab.title || "Unknown page",
            url: tab.url || "",
          });
        }
      } catch (error) {
        console.error(
          "Failed to get active page:",
          error
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void getActivePage();

    return () => {
      cancelled = true;
    };
  }, []);

  function getDomain(url: string) {
    try {
      return (
        new URL(url).hostname ||
        "Unavailable page"
      );
    } catch {
      return "Unavailable page";
    }
  }

  async function handleCapture() {
    if (captureLock.current) {
      return;
    }

    if (!options.screenshot) {
      setError(
        "Enable the Screenshot option before capturing."
      );

      return;
    }

    captureLock.current = true;

    setCapturing(true);
    setError("");

    try {
      const result = await captureScreenshot(
        options.browserInfo
      );

      setScreenshot(result);

    } catch (error) {
      console.error("Capture failed:", error);

      setError(
        error instanceof Error
          ? error.message
          : "Failed to capture screenshot."
      );

    } finally {
      captureLock.current = false;

      setCapturing(false);
    }
  }

  function handleDownload() {
    if (!screenshot) {
      return;
    }

    downloadScreenshot(screenshot);
  }

  function handleCloseScreenshot() {
    setScreenshot(null);

    setError("");
  }

  const errorMessage = error ? (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl border border-danger/20 bg-danger/10 p-3 text-xs text-danger"
    >
      <AlertCircle
        size={16}
        className="shrink-0"
      />

      <p className="leading-relaxed">
        {error}
      </p>
    </div>
  ) : null;

  if (screenshot) {
    return (
      <div className="space-y-4">

        {errorMessage}

        <ScreenshotPreview
          screenshot={screenshot}
          loading={capturing}
          onRetake={handleCapture}
          onDownload={handleDownload}
          onClose={handleCloseScreenshot}
        />

      </div>
    );
  }

  return (
    <div className="space-y-5">

      <section className="rounded-xl border border-border bg-surface p-4">

        <p className="mb-3 text-[10px] font-semibold tracking-widest text-muted">
          CURRENT PAGE
        </p>

        {loading ? (
          <div className="flex items-center gap-2 text-xs text-muted">

            <LoaderCircle
              size={16}
              className="animate-spin"
            />

            Loading page...

          </div>
        ) : (
          <div className="flex items-center gap-3">

            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">

              <Globe
                size={20}
                className="text-primary"
              />

            </div>

            <div className="min-w-0 flex-1">

              <h2 className="truncate text-sm font-semibold">
                {page
                  ? getDomain(page.url)
                  : "No active page"}
              </h2>

              <p
                className="mt-1 truncate text-[11px] text-muted"
                title={page?.title}
              >
                {page?.title ||
                  "Page information unavailable"}
              </p>

            </div>

          </div>
        )}

      </section>

      <button
        type="button"
        onClick={handleCapture}
        disabled={capturing || loading}
        className="group flex w-full flex-col items-center gap-2 rounded-xl bg-primary px-4 py-6 text-white shadow-lg shadow-primary/15 transition-all hover:bg-primary-hover active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
      >

        {capturing ? (
          <LoaderCircle
            size={34}
            strokeWidth={1.7}
            className="animate-spin"
          />
        ) : (
          <Scan
            size={34}
            strokeWidth={1.7}
            className="transition-transform group-hover:scale-110"
          />
        )}

        <span className="text-lg font-bold">

          {capturing
            ? "Capturing..."
            : "Capture a bug"}

        </span>

        <span className="text-[11px] text-white/80">

          {capturing
            ? "Creating your screenshot"
            : "Everything developers need to fix it."}

        </span>

      </button>

      {errorMessage}

      <CaptureOptions
        options={options}
        onChange={onChangeOption}
      />

      <div className="flex items-start gap-2 rounded-lg border border-border p-3 text-[11px] text-muted">

        <Info
          size={15}
          className="mt-0.5 shrink-0"
        />

        <p className="leading-relaxed">
          Screenshot capture is available.
          Console and network recording will
          be added in a future update.
        </p>

      </div>

    </div>
  );
}