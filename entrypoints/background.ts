import { browser } from "wxt/browser";
import {
  EMPTY_CONSOLE_STATE,
  type ConsoleLogEntry,
  type ConsoleLogLevel,
  type ConsoleRequest,
  type ConsoleResponse,
  type ConsoleState,
} from "./types/console";
import {
  finishPendingRequests,
  processNetworkEvent,
} from "./services/network.service";
import type { NetworkEvent } from "./types/network";

const STORAGE_KEY = "bugsnap-console-session";

const MAX_LOGS = 300;
const MAX_MESSAGE_LENGTH = 1500;

interface RuntimeArgument {
  type?: string;
  value?: unknown;
  description?: string;
  unserializableValue?: string;
}

interface RuntimeEvent {
  type?: string;

  args?: RuntimeArgument[];

  timestamp?: number;

  stackTrace?: {
    callFrames?: {
      url?: string;
      lineNumber?: number;
    }[];
  };

  exceptionDetails?: {
    text?: string;
    url?: string;
    lineNumber?: number;

    exception?: RuntimeArgument;
  };
}

export default defineBackground(() => {
  let state: ConsoleState = {
    ...EMPTY_CONSOLE_STATE,
    logs: [],
  };

  let busy = false;

  let persistQueue = Promise.resolve();

  const ready = restoreState();

  async function restoreState() {
    try {
      const result = await browser.storage.session.get(STORAGE_KEY);

      const saved = result[STORAGE_KEY] as
        | (ConsoleState & {
            recording?: boolean;
            startedAt?: number;
          })
        | undefined;

      if (saved) {
        // Compatibility with previous version
        const oldRecording = saved.recording ?? false;

        state = {
          ...EMPTY_CONSOLE_STATE,
          ...saved,

          consoleRecording: saved.consoleRecording ?? oldRecording,

          networkRecording: saved.networkRecording ?? oldRecording,

          consoleStartedAt: saved.consoleStartedAt ?? saved.startedAt ?? null,

          networkStartedAt: saved.networkStartedAt ?? saved.startedAt ?? null,

          requests: saved.requests ?? [],
          logs: saved.logs ?? [],
        };
      }

      const isRecording = state.consoleRecording || state.networkRecording;

      if (isRecording && state.tabId !== null) {
        const targets = await browser.debugger.getTargets();

        const attached = targets.some(
          (target) => target.tabId === state.tabId && target.attached,
        );

        if (!attached) {
          state.consoleRecording = false;
          state.networkRecording = false;
          state.tabId = null;

          state.consoleStartedAt = null;
          state.networkStartedAt = null;

          state.requests = finishPendingRequests(state.requests);

          await persistState();
        }
      }
    } catch (error) {
      console.error("Failed to restore console session:", error);

      state = {
        ...EMPTY_CONSOLE_STATE,
        logs: [],
        requests: [],
      };
    }
  }

  function persistState() {
    const snapshot = structuredClone(state);

    const task = persistQueue
      .catch(() => {})
      .then(async () => {
        await browser.storage.session.set({
          [STORAGE_KEY]: snapshot,
        });
      });

    persistQueue = task.catch((error) => {
      console.error("Failed to persist session:", error);
    });

    return task;
  }

  function sanitizeMessage(message: string): string {
    return message
      .replace(/Bearer\s+[^\s,;"']+/gi, "Bearer [REDACTED]")
      .replace(
        /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g,
        "[REDACTED JWT]",
      )
      .replace(
        /((?:password|token|api[_-]?key|authorization|secret)["']?\s*[:=]\s*)(?:"[^"]*"|'[^']*'|[^\s,;}]+)/gi,
        "$1[REDACTED]",
      )
      .slice(0, MAX_MESSAGE_LENGTH);
  }

  function sanitizeSource(source?: string): string | undefined {
    if (!source) {
      return undefined;
    }

    try {
      const url = new URL(source);

      if (url.protocol !== "http:" && url.protocol !== "https:") {
        return undefined;
      }

      return url.origin + url.pathname;
    } catch {
      return undefined;
    }
  }

  function formatArgument(argument: RuntimeArgument): string {
    if (argument.type === "object" || argument.type === "function") {
      return `[${argument.type}]`;
    }

    if (argument.value !== undefined) {
      return String(argument.value);
    }

    return (
      argument.unserializableValue ??
      argument.description ??
      argument.type ??
      "undefined"
    );
  }

  function normalizeLevel(level?: string): ConsoleLogLevel {
    switch (level) {
      case "error":
      case "assert":
        return "error";

      case "warning":
      case "warn":
        return "warn";

      case "info":
        return "info";

      case "debug":
        return "debug";

      default:
        return "log";
    }
  }

  function addLog(log: ConsoleLogEntry) {
    state.logs = [...state.logs, log].slice(-MAX_LOGS);

    void persistState().catch(() => {});
  }

  async function ensureDebuggerAttached(tabId: number) {
    const isRecording = state.consoleRecording || state.networkRecording;

    if (isRecording) {
      if (state.tabId !== tabId) {
        throw new Error("Another tab is currently being recorded.");
      }

      return;
    }

    const tab = await browser.tabs.get(tabId);

    if (!tab.url || !/^https?:\/\//i.test(tab.url)) {
      throw new Error("Open a regular website before recording.");
    }

    await browser.debugger.attach({ tabId }, "1.3");

    state.tabId = tabId;
  }

  async function releaseDebuggerIfIdle() {
    if (
      state.consoleRecording ||
      state.networkRecording ||
      state.tabId === null
    ) {
      return;
    }

    const tabId = state.tabId;

    try {
      await browser.debugger.detach({
        tabId,
      });
    } catch (error) {
      const targets = await browser.debugger.getTargets();

      const stillAttached = targets.some(
        (target) => target.tabId === tabId && target.attached,
      );

      if (stillAttached) {
        throw error;
      }
    }

    state.tabId = null;
    state.consoleStartedAt = null;
    state.networkStartedAt = null;

    await persistState();
  }

  async function startConsoleRecording(tabId: number) {
    if (state.consoleRecording) {
      throw new Error("Console recording is already active.");
    }

    await ensureDebuggerAttached(tabId);

    try {
      await browser.debugger.sendCommand({ tabId }, "Runtime.enable");

      state.consoleRecording = true;
      state.consoleStartedAt = Date.now();

      state.logs = [];

      await persistState();
    } catch (error) {
      await releaseDebuggerIfIdle().catch(console.error);

      throw error;
    }
  }

  async function startNetworkRecording(tabId: number) {
    if (state.networkRecording) {
      throw new Error("Network recording is already active.");
    }

    await ensureDebuggerAttached(tabId);

    try {
      await browser.debugger.sendCommand({ tabId }, "Network.enable");

      state.networkRecording = true;
      state.networkStartedAt = Date.now();

      state.requests = [];

      await persistState();
    } catch (error) {
      await releaseDebuggerIfIdle().catch(console.error);

      throw error;
    }
  }

  async function resetAfterDebuggerDetach(tabId: number) {
    if (state.tabId !== tabId) {
      return;
    }

    state.consoleRecording = false;
    state.networkRecording = false;

    state.consoleStartedAt = null;
    state.networkStartedAt = null;

    state.tabId = null;

    state.requests = finishPendingRequests(state.requests);

    await persistState();
  }

  async function stopConsoleRecording() {
    if (!state.consoleRecording) {
      return;
    }

    const tabId = state.tabId;

    state.consoleRecording = false;
    state.consoleStartedAt = null;

    if (state.networkRecording && tabId !== null) {
      try {
        await browser.debugger.sendCommand({ tabId }, "Runtime.disable");
      } catch (error) {
        console.warn("Failed to disable Runtime domain:", error);

        await browser.debugger
          .detach({
            tabId,
          })
          .catch(() => {});

        await resetAfterDebuggerDetach(tabId);

        return;
      }
    }

    await releaseDebuggerIfIdle();

    await persistState();
  }

  async function stopNetworkRecording() {
    if (!state.networkRecording) {
      return;
    }

    const tabId = state.tabId;

    state.networkRecording = false;
    state.networkStartedAt = null;

    if (state.consoleRecording && tabId !== null) {
      try {
        await browser.debugger.sendCommand({ tabId }, "Network.disable");
      } catch (error) {
        console.warn("Failed to disable Network domain:", error);

        await browser.debugger
          .detach({
            tabId,
          })
          .catch(() => {});

        await resetAfterDebuggerDetach(tabId);

        return;
      }
    }

    state.requests = finishPendingRequests(state.requests);

    await releaseDebuggerIfIdle();

    await persistState();
  }

  browser.debugger.onEvent.addListener((source, method, params) => {
    void ready.then(() => {
      if (source.tabId !== state.tabId) {
        return;
      }

      // NETWORK EVENTS

      if (method.startsWith("Network.")) {
        if (
          !state.networkRecording ||
          !params ||
          typeof params.requestId !== "string" ||
          typeof params.timestamp !== "number"
        ) {
          return;
        }

        const updatedRequests = processNetworkEvent(
          state.requests,
          method,
          params as unknown as NetworkEvent,
        );

        if (updatedRequests !== state.requests) {
          state.requests = updatedRequests;

          void persistState().catch(() => {});
        }

        return;
      }

      // CONSOLE EVENTS

      if (!state.consoleRecording) {
        return;
      }

      const event = params as RuntimeEvent | undefined;

      if (!event) {
        return;
      }

      if (method === "Runtime.consoleAPICalled") {
        const timestamp = Date.now();

        const frame = event.stackTrace?.callFrames?.[0];

        const message = (event.args ?? []).map(formatArgument).join(" ");

        addLog({
          id: crypto.randomUUID(),

          level: normalizeLevel(event.type),

          message: sanitizeMessage(message),

          timestamp,

          source: sanitizeSource(frame?.url),

          lineNumber:
            frame?.lineNumber !== undefined ? frame.lineNumber + 1 : undefined,
        });
      }

      if (method === "Runtime.exceptionThrown") {
        const details = event.exceptionDetails;

        addLog({
          id: crypto.randomUUID(),

          level: "error",

          message: sanitizeMessage(
            details?.exception?.description ??
              details?.text ??
              "JavaScript exception",
          ),

          timestamp: Date.now(),

          source: sanitizeSource(details?.url),

          lineNumber:
            details?.lineNumber !== undefined
              ? details.lineNumber + 1
              : undefined,
        });
      }
    });
  });

  browser.debugger.onDetach.addListener((source) => {
    if (source.tabId === undefined) {
      return;
    }

    void ready
      .then(() => resetAfterDebuggerDetach(source.tabId!))
      .catch(console.error);
  });

  browser.tabs.onRemoved.addListener((tabId) => {
    void ready
      .then(async () => {
        if (tabId === state.tabId) {
          await resetAfterDebuggerDetach(tabId);
        }
      })
      .catch(console.error);
  });

  async function handleMessage(
    request: ConsoleRequest,
  ): Promise<ConsoleResponse> {
    await ready;

    if (request.action === "CONSOLE_GET_STATE") {
      return {
        success: true,
        state,
      };
    }

    if (busy) {
      return {
        success: false,
        error: "Another operation is in progress.",
      };
    }

    busy = true;

    try {
      switch (request.action) {
        case "CONSOLE_START":
          if (typeof request.tabId !== "number") {
            throw new Error("Invalid tab ID.");
          }

          await startConsoleRecording(request.tabId);

          break;

        case "CONSOLE_STOP":
          await stopConsoleRecording();

          break;

        case "NETWORK_START":
          if (typeof request.tabId !== "number") {
            throw new Error("Invalid tab ID.");
          }

          await startNetworkRecording(request.tabId);

          break;

        case "NETWORK_STOP":
          await stopNetworkRecording();

          break;

        case "CONSOLE_CLEAR":
          state.logs = [];

          await persistState();

          break;

        case "NETWORK_CLEAR":
          state.requests = [];

          await persistState();

          break;
      }

      return {
        success: true,
        state,
      };
    } catch (error) {
      return {
        success: false,

        error: error instanceof Error ? error.message : String(error),
      };
    } finally {
      busy = false;
    }
  }

  browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
    const request = message as ConsoleRequest;

    const actions = [
      "CONSOLE_START",
      "CONSOLE_STOP",
      "NETWORK_START",
      "NETWORK_STOP",
      "CONSOLE_GET_STATE",
      "CONSOLE_CLEAR",
      "NETWORK_CLEAR",
    ];

    if (
      sender.id !== browser.runtime.id ||
      !sender.url?.startsWith(browser.runtime.getURL("/")) ||
      !request ||
      !actions.includes(request.action)
    ) {
      return false;
    }

    void handleMessage(request)
      .then(sendResponse)
      .catch((error) => {
        sendResponse({
          success: false,
          error: String(error),
        });
      });

    return true;
  });
});
