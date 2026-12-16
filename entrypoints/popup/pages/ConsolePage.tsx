import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Terminal,
  CircleDot,
  Square,
  AlertCircle,
  AlertTriangle,
  Download,
  Trash2,
  LoaderCircle,
  Copy,
  Check,
} from "lucide-react";
import { EMPTY_CONSOLE_STATE, type ConsoleLogLevel, type ConsoleState } from "@/entrypoints/types/console";
import { clearConsoleLogs, downloadConsoleLogs, getConsoleState, startConsoleRecording, stopConsoleRecording } from "@/entrypoints/services/console.service";


type FilterType =
  | "all"
  | ConsoleLogLevel;

const filters: FilterType[] = [
  "all",
  "error",
  "warn",
  "log",
  "info",
  "debug",
];

const levelStyles: Record<
  ConsoleLogLevel,
  string
> = {
  error:
    "border-danger/20 bg-danger/10 text-danger",

  warn:
    "border-warning/20 bg-warning/10 text-warning",

  log:
    "border-border bg-surface text-muted",

  info:
    "border-primary/20 bg-primary/10 text-primary",

  debug:
    "border-border bg-surface text-muted",
};

export default function ConsolePage() {
  const [state, setState] =
    useState<ConsoleState>(
      EMPTY_CONSOLE_STATE
    );

  const [filter, setFilter] =
    useState<FilterType>("all");

  const [loading, setLoading] =
    useState(true);

  const [busy, setBusy] =
    useState(false);

  const [error, setError] =
    useState("");

  const [copied, setCopied] =
    useState(false);

  const operationLock = useRef(false);

  const requestVersion = useRef(0);

  useEffect(() => {
    let cancelled = false;

    async function refreshState() {
      if (operationLock.current) {
        return;
      }

      const version =
        ++requestVersion.current;

      try {
        const result =
          await getConsoleState();

        if (
          !cancelled &&
          version === requestVersion.current
        ) {
          setState(result);
        }

      } catch (error) {
        if (
          !cancelled &&
          version === requestVersion.current
        ) {
          setError(
            error instanceof Error
              ? error.message
              : "Failed to load logs."
          );
        }

      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void refreshState();

    const interval = setInterval(
      refreshState,
      1000
    );

    return () => {
      cancelled = true;

      clearInterval(interval);
    };

  }, []);

  async function runOperation(
    operation: () => Promise<ConsoleState>
  ) {
    if (operationLock.current) {
      return;
    }

    operationLock.current = true;

    requestVersion.current++;

    setBusy(true);

    setError("");

    try {
      const result = await operation();

      setState(result);

    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Operation failed."
      );

    } finally {
      operationLock.current = false;

      setBusy(false);
    }
  }

  function handleRecording() {
    return runOperation(
      state.consoleRecording
        ? stopConsoleRecording
        : startConsoleRecording
    );
  }

  function handleClear() {
    return runOperation(
      clearConsoleLogs
    );
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(
        JSON.stringify(
          filteredLogs,
          null,
          2
        )
      );

      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 1500);

    } catch {
      setError(
        "Failed to copy logs."
      );
    }
  }

  const errorCount = state.logs.filter(
    (log) => log.level === "error"
  ).length;

  const warningCount = state.logs.filter(
    (log) => log.level === "warn"
  ).length;

  const filteredLogs =
    filter === "all"
      ? state.logs
      : state.logs.filter(
          (log) =>
            log.level === filter
        );

  return (
    <div className="space-y-4">

      <div className="flex items-start justify-between gap-2">

        <div>
          <h2 className="text-lg font-bold">
            Console Logs
          </h2>

          <p className="mt-1 text-[11px] text-muted">
            Monitor JavaScript activity.
          </p>
        </div>

        <div
          className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
           state.consoleRecording
              ? "bg-danger/10 text-danger"
              : "bg-surface text-muted"
          }`}
        >

          <span
            className={`size-1.5 rounded-full ${
             state.consoleRecording
                ? "animate-pulse bg-danger"
                : "bg-muted"
            }`}
          />

          {state.consoleRecording
            ? "Recording"
            : "Idle"}

        </div>

      </div>

      <button
        type="button"
        disabled={busy || loading}
        onClick={handleRecording}
        className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-xs font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
         state.consoleRecording
            ? "bg-red-600 hover:bg-red-700"
            : "bg-primary hover:bg-primary-hover"
        }`}
      >

        {busy || loading ? (
          <LoaderCircle
            size={18}
            className="animate-spin"
          />
        ) : state.consoleRecording? (
          <Square size={17} />
        ) : (
          <CircleDot size={18} />
        )}

        {busy
          ? "Please wait..."
          : state.consoleRecording
            ? "Stop recording"
            : "Start recording"}

      </button>

      {state.consoleRecording && (
        <div className="rounded-lg border border-primary/20 bg-primary/10 p-3 text-[11px] leading-relaxed text-primary">

          Recording continues after closing
          this popup. Reproduce the issue
          and reopen BugSnap when finished.

        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-danger/20 bg-danger/10 p-3 text-xs text-danger"
        >

          <AlertCircle
            size={16}
            className="shrink-0"
          />

          <p>{error}</p>

        </div>
      )}

      <div className="grid grid-cols-3 gap-2">

        <div className="rounded-xl border border-border bg-surface p-3">

          <div className="flex items-center gap-1.5 text-danger">

            <AlertCircle size={14} />

            <span className="text-[10px]">
              Errors
            </span>

          </div>

          <p className="mt-2 text-xl font-bold text-danger">
            {errorCount}
          </p>

        </div>

        <div className="rounded-xl border border-border bg-surface p-3">

          <div className="flex items-center gap-1.5 text-warning">

            <AlertTriangle size={14} />

            <span className="text-[10px]">
              Warnings
            </span>

          </div>

          <p className="mt-2 text-xl font-bold text-warning">
            {warningCount}
          </p>

        </div>

        <div className="rounded-xl border border-border bg-surface p-3">

          <div className="flex items-center gap-1.5 text-primary">

            <Terminal size={14} />

            <span className="text-[10px]">
              Total
            </span>

          </div>

          <p className="mt-2 text-xl font-bold text-primary">
            {state.logs.length}
          </p>

        </div>

      </div>

      <div className="flex flex-wrap gap-1">

        {filters.map((item) => (
          <button
            type="button"
            key={item}
            onClick={() =>
              setFilter(item)
            }
            aria-pressed={filter === item}
            className={`rounded-md px-2.5 py-1.5 text-[10px] font-semibold capitalize transition-colors ${
              filter === item
                ? "bg-primary/15 text-primary"
                : "bg-surface text-muted hover:text-foreground"
            }`}
          >

            {item}

          </button>
        ))}

      </div>

      <section className="max-h-[240px] min-h-[160px] space-y-2 overflow-y-auto rounded-xl border border-border p-2">

        {filteredLogs.length === 0 ? (
          <div className="flex min-h-[145px] flex-col items-center justify-center gap-2 text-center">

            <Terminal
              size={30}
              strokeWidth={1.5}
              className="text-muted"
            />

            <p className="text-xs font-medium">
              No logs found
            </p>

            <p className="text-[10px] text-muted">
              {state.consoleRecording
                ? "Waiting for console activity..."
                : "Start recording to collect logs."}
            </p>

          </div>
        ) : (
          filteredLogs.map((log) => (
            <article
              key={log.id}
              className={`space-y-2 rounded-lg border p-2.5 ${levelStyles[log.level]}`}
            >

              <div className="flex items-center justify-between gap-2">

                <span className="text-[10px] font-bold uppercase">
                  {log.level}
                </span>

                <time className="text-[10px] text-muted">

                  {new Date(
                    log.timestamp
                  ).toLocaleTimeString()}

                </time>

              </div>

              <p className="whitespace-pre-wrap break-all font-mono text-[10px] leading-relaxed text-foreground">

                {log.message ||
                  "(empty message)"}

              </p>

              {log.source && (
                <p
                  title={log.source}
                  className="truncate text-[9px] text-muted"
                >

                  {log.source}

                  {log.lineNumber
                    ? `:${log.lineNumber}`
                    : ""}

                </p>
              )}

            </article>
          ))
        )}

      </section>

      <div className="grid grid-cols-3 gap-2">

        <button
          type="button"
          disabled={
            busy ||
            state.logs.length === 0
          }
          onClick={handleClear}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-border px-2 py-2.5 text-[11px] text-muted hover:text-danger disabled:opacity-40"
        >

          <Trash2 size={14} />

          Clear

        </button>

        <button
          type="button"
          disabled={
            filteredLogs.length === 0
          }
          onClick={handleCopy}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-border px-2 py-2.5 text-[11px] text-muted hover:text-primary disabled:opacity-40"
        >

          {copied ? (
            <Check size={14} />
          ) : (
            <Copy size={14} />
          )}

          {copied
            ? "Copied"
            : "Copy"}

        </button>

        <button
          type="button"
          disabled={
            filteredLogs.length === 0
          }
          onClick={() =>
            downloadConsoleLogs(
              filteredLogs
            )
          }
          className="flex items-center justify-center gap-1.5 rounded-lg bg-primary px-2 py-2.5 text-[11px] font-semibold text-white hover:bg-primary-hover disabled:opacity-40"
        >

          <Download size={14} />

          JSON

        </button>

      </div>

      <p className="text-[10px] leading-relaxed text-muted">

        Logs are temporarily stored on
        your device. Review sensitive
        information before sharing.

      </p>

    </div>
  );
}