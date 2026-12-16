import {
  CheckCircle2,
  Download,
  RefreshCw,
  Image as ImageIcon,
  Globe,
  Monitor,
  Clock,
  X,
  ExternalLink,
} from "lucide-react";

import type { ScreenshotData } from "../types";

interface ScreenshotPreviewProps {
  screenshot: ScreenshotData;
  loading: boolean;
  onRetake: () => void;
  onDownload: () => void;
  onClose: () => void;
}

export default function ScreenshotPreview({
  screenshot,
  loading,
  onRetake,
  onDownload,
  onClose,
}: ScreenshotPreviewProps) {
  const hostname = new URL(screenshot.url).hostname;

  const capturedTime = new Date(
    screenshot.capturedAt
  ).toLocaleTimeString();

  return (
    <div className="space-y-4">

      <div className="flex items-center justify-between">

        <div className="flex items-center gap-2 text-success">
          <CheckCircle2 size={19} />

          <span className="text-sm font-semibold">
            Screenshot captured
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          aria-label="Close screenshot"
          className="rounded-lg p-1.5 text-muted transition-colors hover:bg-surface hover:text-foreground"
        >
          <X size={17} />
        </button>

      </div>

      <section className="overflow-hidden rounded-xl border border-border bg-surface">

        <div className="flex min-h-[130px] items-center justify-center bg-black/10">

          <img
            src={screenshot.dataUrl}
            alt="Captured webpage"
            className="max-h-[240px] w-full object-contain"
          />

        </div>

        <div className="flex items-center justify-between border-t border-border px-3 py-2.5">

          <div className="flex items-center gap-2">

            <ImageIcon
              size={15}
              className="text-muted"
            />

            <span className="text-[11px] font-medium">
              Screenshot.png
            </span>

          </div>

          <span className="text-[10px] text-muted">
            {screenshot.width} × {screenshot.height}
          </span>

        </div>

      </section>

      <section className="space-y-3 rounded-xl border border-border bg-surface p-4">

        <h3 className="text-[10px] font-semibold tracking-widest text-muted">
          PAGE INFORMATION
        </h3>

        <div className="flex items-center justify-between gap-3">

          <div className="flex shrink-0 items-center gap-2 text-muted">
            <Globe size={15} />

            <span className="text-xs">
              Website
            </span>
          </div>

          <span
            title={screenshot.url}
            className="truncate text-xs font-medium"
          >
            {hostname}
          </span>

        </div>

        {screenshot.browserInfo && (
          <>
            <div className="flex items-center justify-between gap-3">

              <div className="flex items-center gap-2 text-muted">
                <Monitor size={15} />

                <span className="text-xs">
                  Browser
                </span>
              </div>

              <span className="text-xs font-medium">
                {screenshot.browserInfo.browser}
              </span>

            </div>

            <div className="flex items-center justify-between gap-3">

              <span className="text-xs text-muted">
                Operating system
              </span>

              <span className="text-xs font-medium">
                {
                  screenshot.browserInfo
                    .operatingSystem
                }
              </span>

            </div>
          </>
        )}

        <div className="flex items-center justify-between gap-3">

          <div className="flex items-center gap-2 text-muted">

            <Clock size={15} />

            <span className="text-xs">
              Captured at
            </span>

          </div>

          <span className="text-xs font-medium">
            {capturedTime}
          </span>

        </div>

        <div className="border-t border-border pt-3">

          <a
            href={screenshot.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-xs text-primary hover:underline"
          >
            <ExternalLink size={13} />

            Open original page
          </a>

        </div>

      </section>

      <div className="grid grid-cols-2 gap-2">

        <button
          type="button"
          onClick={onRetake}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-xl border border-border bg-surface px-3 py-3 text-xs font-semibold transition-colors hover:border-primary disabled:cursor-not-allowed disabled:opacity-50"
        >

          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />

          {loading ? "Capturing..." : "Retake"}

        </button>

        <button
          type="button"
          onClick={onDownload}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-xl bg-primary px-3 py-3 text-xs font-semibold text-white transition-colors hover:bg-primary-hover disabled:opacity-50"
        >

          <Download size={16} />

          Download PNG

        </button>

      </div>

    </div>
  );
}