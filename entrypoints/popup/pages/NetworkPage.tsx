import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Activity,
  CircleDot,
  Square,
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
  Search,
  ChevronDown,
  ChevronUp,
  Trash2,
  Download,
  Copy,
  Check,
} from "lucide-react";
import type { NetworkRequestState } from "@/entrypoints/types/network";
import { EMPTY_CONSOLE_STATE, type ConsoleState } from "@/entrypoints/types/console";
import { getConsoleState } from "@/entrypoints/services/console.service";
import { startNetworkRecording, stopNetworkRecording } from "@/entrypoints/services/network.service";
import { clearNetworkRequests, downloadNetworkRequests } from "@/entrypoints/services/network.service";



type FilterType = "all" | NetworkRequestState;

const filters: FilterType[] = [
  "all",
  "success",
  "failed",
  "pending",
  "cancelled",
];

const methodStyles: Record<string, string> = {
  GET: "text-blue-400",
  POST: "text-green-500",
  PUT: "text-amber-500",
  PATCH: "text-purple-400",
  DELETE: "text-red-500",
};

const statusStyles: Record<
  NetworkRequestState,
  string
> = {
  success: "text-success",
  failed: "text-danger",
  pending: "text-warning",
  cancelled: "text-muted",
};

export default function NetworkPage() {
  const [state, setState] =
    useState<ConsoleState>(
      EMPTY_CONSOLE_STATE
    );

  const [filter, setFilter] =
    useState<FilterType>("all");

  const [search, setSearch] =
    useState("");

  const [expandedId, setExpandedId] =
    useState<string | null>(null);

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
              : "Failed to load network requests."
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
      state.networkRecording
        ? stopNetworkRecording
        : startNetworkRecording
    );
  }

  function handleClear() {
    setExpandedId(null);

    return runOperation(
      clearNetworkRequests
    );
  }

  function toggleExpanded(id: string) {
    setExpandedId((previous) =>
      previous === id ? null : id
    );
  }

  const requests = state.requests ?? [];

  const successCount = requests.filter(
    (request) =>
      request.state === "success"
  ).length;

  const failedCount = requests.filter(
    (request) =>
      request.state === "failed"
  ).length;

  const filteredRequests = requests
    .filter((request) => {
      const matchesFilter =
        filter === "all" ||
        request.state === filter;

      const query =
        search.trim().toLowerCase();

      const matchesSearch =
        request.url
          .toLowerCase()
          .includes(query) ||
        request.method
          .toLowerCase()
          .includes(query) ||
        String(request.status ?? "")
          .includes(query);

      return matchesFilter && matchesSearch;
    })
    .reverse();

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(
        JSON.stringify(
          filteredRequests,
          null,
          2
        )
      );

      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 1500);

    } catch {
      setError("Failed to copy requests.");
    }
  }

  function getPath(url: string) {
    try {
      const parsed = new URL(url);

      return parsed.pathname || "/";
    } catch {
      return url;
    }
  }

  function formatSize(size: number | null) {
    if (size === null) {
      return "—";
    }

    if (size < 1024) {
      return `${size} B`;
    }

    if (size < 1024 * 1024) {
      return `${(size / 1024).toFixed(1)} KB`;
    }

    return `${(
      size / (1024 * 1024)
    ).toFixed(1)} MB`;
  }

  return (
    <div className="space-y-4">

      {/* Header */}

      <div className="flex items-start justify-between gap-2">

        <div>

          <h2 className="text-lg font-bold">
            Network Requests
          </h2>

          <p className="mt-1 text-[11px] text-muted">
            Monitor API activity.
          </p>

        </div>

        <div
          className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
            state.networkRecording
              ? "bg-danger/10 text-danger"
              : "bg-surface text-muted"
          }`}
        >

          <span
            className={`size-1.5 rounded-full ${
              state.networkRecording
                ? "animate-pulse bg-danger"
                : "bg-muted"
            }`}
          />

          {state.networkRecording
            ? "Recording"
            : "Idle"}

        </div>

      </div>

      {/* Recording button */}

      <button
        type="button"
        disabled={busy || loading}
        onClick={handleRecording}
        className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-xs font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
          state.networkRecording
            ? "bg-red-600 hover:bg-red-700"
            : "bg-primary hover:bg-primary-hover"
        }`}
      >

        {busy || loading ? (
          <LoaderCircle
            size={18}
            className="animate-spin"
          />
        ) : state.networkRecording ? (
          <Square size={17} />
        ) : (
          <CircleDot size={18} />
        )}

        {busy
          ? "Please wait..."
          : state.networkRecording
            ? "Stop recording"
            : "Start recording"}

      </button>

      {state.networkRecording && (
        <div className="rounded-lg border border-primary/20 bg-primary/10 p-3 text-[11px] leading-relaxed text-primary">

          Network requests are recorded independently
          in the selected tab. Console recording
          can be started or stopped separately.

        </div>
      )}

      {/* Error message */}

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

      {/* Statistics */}

      <div className="grid grid-cols-3 gap-2">

        <div className="rounded-xl border border-border bg-surface p-3">

          <div className="flex items-center gap-1.5 text-primary">

            <Activity size={14} />

            <span className="text-[10px]">
              Total
            </span>

          </div>

          <p className="mt-2 text-xl font-bold text-primary">
            {requests.length}
          </p>

        </div>

        <div className="rounded-xl border border-border bg-surface p-3">

          <div className="flex items-center gap-1.5 text-success">

            <CheckCircle2 size={14} />

            <span className="text-[10px]">
              Success
            </span>

          </div>

          <p className="mt-2 text-xl font-bold text-success">
            {successCount}
          </p>

        </div>

        <div className="rounded-xl border border-border bg-surface p-3">

          <div className="flex items-center gap-1.5 text-danger">

            <AlertCircle size={14} />

            <span className="text-[10px]">
              Failed
            </span>

          </div>

          <p className="mt-2 text-xl font-bold text-danger">
            {failedCount}
          </p>

        </div>

      </div>

      {/* Search */}

      <div className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2.5">

        <Search
          size={15}
          className="shrink-0 text-muted"
        />

        <input
          type="search"
          value={search}
          onChange={(event) =>
            setSearch(event.target.value)
          }
          placeholder="Search requests..."
          aria-label="Search network requests"
          className="min-w-0 flex-1 bg-transparent text-xs text-foreground outline-none placeholder:text-muted"
        />

      </div>

      {/* Filters */}

      <div className="flex flex-wrap gap-1">

        {filters.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setFilter(item)}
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

      {/* Request list */}

      <section className="max-h-[280px] min-h-[160px] space-y-2 overflow-y-auto rounded-xl border border-border p-2">

        {filteredRequests.length === 0 ? (
          <div className="flex min-h-[145px] flex-col items-center justify-center gap-2 text-center">

            <Activity
              size={30}
              strokeWidth={1.5}
              className="text-muted"
            />

            <p className="text-xs font-medium">
              No requests found
            </p>

            <p className="text-[10px] text-muted">

              {state.networkRecording
                ? "Waiting for matching API requests..."
                : "Start recording to monitor requests."}

            </p>

          </div>
        ) : (
          filteredRequests.map((request) => {
            const isExpanded =
              expandedId === request.id;

            return (
              <article
                key={request.id}
                className="overflow-hidden rounded-lg border border-border bg-surface"
              >

                <button
                  type="button"
                  onClick={() =>
                    toggleExpanded(request.id)
                  }
                  aria-expanded={isExpanded}
                  className="w-full space-y-2 p-3 text-left"
                >

                  <div className="flex items-center gap-2">

                    <span
                      className={`shrink-0 font-mono text-[10px] font-bold ${
                        methodStyles[request.method] ??
                        "text-muted"
                      }`}
                    >

                      {request.method}

                    </span>

                    <span
                      title={request.url}
                      className="min-w-0 flex-1 truncate text-[11px] font-medium"
                    >

                      {getPath(request.url)}

                    </span>

                    <span
                      className={`shrink-0 text-[10px] font-bold ${
                        statusStyles[request.state]
                      }`}
                    >

                      {request.status ??
                        (request.state === "pending"
                          ? "Pending"
                          : request.state)}

                    </span>

                    {isExpanded ? (
                      <ChevronUp
                        size={13}
                        className="shrink-0 text-muted"
                      />
                    ) : (
                      <ChevronDown
                        size={13}
                        className="shrink-0 text-muted"
                      />
                    )}

                  </div>

                  <div className="flex items-center gap-2 text-[10px] text-muted">

                    <span>
                      {request.resourceType}
                    </span>

                    <span>·</span>

                    <span className="capitalize">
                      {request.state}
                    </span>

                    <span>·</span>

                    <span>
                      {request.duration !== null
                        ? `${request.duration} ms`
                        : "—"}
                    </span>

                    <span>·</span>

                    <span>
                      {formatSize(request.size)}
                    </span>

                  </div>

                </button>

                {isExpanded && (
                  <div className="space-y-3 border-t border-border px-3 py-3 text-[11px]">

                    <div>

                      <p className="mb-1 text-muted">
                        Request URL
                      </p>

                      <p className="break-all font-mono text-[10px]">
                        {request.url}
                      </p>

                    </div>

                    <div className="flex justify-between gap-2">

                      <span className="text-muted">
                        Request method
                      </span>

                      <span>
                        {request.method}
                      </span>

                    </div>

                    <div className="flex justify-between gap-2">

                      <span className="text-muted">
                        Status code
                      </span>

                      <span className="text-right">

                        {request.status ?? "—"}{" "}
                        {request.statusText}

                      </span>

                    </div>

                    <div className="flex justify-between gap-2">

                      <span className="text-muted">
                        Started at
                      </span>

                      <span>

                        {new Date(
                          request.startedAt
                        ).toLocaleTimeString()}

                      </span>

                    </div>

                    {request.error && (
                      <div className="break-all rounded-md bg-danger/10 p-2 text-danger">

                        {request.error}

                      </div>
                    )}

                  </div>
                )}

              </article>
            );
          })
        )}

      </section>

      {/* Actions */}

      <div className="grid grid-cols-3 gap-2">

        <button
          type="button"
          disabled={
            busy || requests.length === 0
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
            filteredRequests.length === 0
          }
          onClick={handleCopy}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-border px-2 py-2.5 text-[11px] text-muted hover:text-primary disabled:opacity-40"
        >

          {copied ? (
            <Check size={14} />
          ) : (
            <Copy size={14} />
          )}

          {copied ? "Copied" : "Copy"}

        </button>

        <button
          type="button"
          disabled={
            filteredRequests.length === 0
          }
          onClick={() =>
            downloadNetworkRequests(
              filteredRequests
            )
          }
          className="flex items-center justify-center gap-1.5 rounded-lg bg-primary px-2 py-2.5 text-[11px] font-semibold text-white hover:bg-primary-hover disabled:opacity-40"
        >

          <Download size={14} />

          JSON

        </button>

      </div>

      <p className="text-[10px] leading-relaxed text-muted">

        Request headers, cookies and bodies
        are not collected. Review URLs before
        sharing diagnostic information.

      </p>

    </div>
  );
}