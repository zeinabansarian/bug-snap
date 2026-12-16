import { browser } from "wxt/browser";

import type {
  NetworkEvent,
  NetworkRequestEntry,
} from "../types/network";

import type {
  ConsoleResponse,
  ConsoleState,
} from "../types/console";

const MAX_REQUESTS = 200;

function sanitizeUrl(url: string): string {
  try {
    const parsed = new URL(url);

    if (!["http:", "https:"].includes(parsed.protocol)) {
      return "[Unsupported URL]";
    }

    return `${parsed.origin}${parsed.pathname}`
      .slice(0, 1000);

  } catch {
    return "[Invalid URL]";
  }
}

function getDuration(
  startedTimestamp: number,
  finishedTimestamp: number
): number {
  return Math.max(
    0,
    Math.round(
      (finishedTimestamp - startedTimestamp) * 1000
    )
  );
}

export function finishPendingRequests(
  requests: NetworkRequestEntry[]
): NetworkRequestEntry[] {
  return requests.map((request) =>
    request.state === "pending"
      ? {
          ...request,
          state: "cancelled",
          error: "Recording ended before request completed.",
        }
      : request
  );
}

export function processNetworkEvent(
  requests: NetworkRequestEntry[],
  method: string,
  event: NetworkEvent
): NetworkRequestEntry[] {
  if (!event.requestId) {
    return requests;
  }

  const previous = [...requests]
    .reverse()
    .find(
      (item) =>
        item.requestId === event.requestId &&
        item.state === "pending"
    );

  if (method === "Network.requestWillBeSent") {
    let updatedRequests = requests;

    if (previous && event.redirectResponse) {
      updatedRequests = requests.map((item) =>
        item.id === previous.id
          ? {
              ...item,
              status: event.redirectResponse!.status,
              statusText: event.redirectResponse!.statusText,
              state: "success",
              duration: getDuration(
                item.startedTimestamp,
                event.timestamp
              ),
            }
          : item
      );
    }

    if (!event.request) {
      return updatedRequests;
    }

    if (
      event.type !== "Fetch" &&
      event.type !== "XHR" &&
      !previous
    ) {
      return updatedRequests;
    }

    const entry: NetworkRequestEntry = {
      id: crypto.randomUUID(),
      requestId: event.requestId,
      method: event.request.method,
      url: sanitizeUrl(event.request.url),
      resourceType:
        event.type ?? previous?.resourceType ?? "Other",

      status: null,
      statusText: "",

      state: "pending",

      startedAt: event.wallTime
        ? event.wallTime * 1000
        : Date.now(),

      startedTimestamp: event.timestamp,

      duration: null,
      size: null,
    };

    return [
      ...updatedRequests,
      entry,
    ].slice(-MAX_REQUESTS);
  }

  if (!previous) {
    return requests;
  }

  if (
    method === "Network.responseReceived" &&
    event.response
  ) {
    return requests.map((item) =>
      item.id === previous.id
        ? {
            ...item,
            status: event.response!.status,
            statusText: event.response!.statusText,
          }
        : item
    );
  }

  if (method === "Network.loadingFinished") {
    return requests.map((item) =>
      item.id === previous.id
        ? {
            ...item,

            state:
              item.status !== null && item.status >= 400
                ? "failed"
                : "success",

            duration: getDuration(
              item.startedTimestamp,
              event.timestamp
            ),

            size: event.encodedDataLength ?? null,
          }
        : item
    );
  }

  if (method === "Network.loadingFailed") {
    return requests.map((item) =>
      item.id === previous.id
        ? {
            ...item,

            state: event.canceled
              ? "cancelled"
              : "failed",

            duration: getDuration(
              item.startedTimestamp,
              event.timestamp
            ),

            error: (
              event.errorText ?? "Request failed."
            ).slice(0, 300),
          }
        : item
    );
  }

  return requests;
}

export async function clearNetworkRequests():
  Promise<ConsoleState> {

  const response =
    (await browser.runtime.sendMessage({
      action: "NETWORK_CLEAR",
    })) as ConsoleResponse;

  if (!response?.success || !response.state) {
    throw new Error(
      response?.error ??
        "Failed to clear network requests."
    );
  }

  return response.state;
}

export function downloadNetworkRequests(
  requests: NetworkRequestEntry[]
): void {
  const blob = new Blob(
    [JSON.stringify(requests, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = `bugsnap-network-${Date.now()}.json`;

  document.body.appendChild(link);

  link.click();
  link.remove();

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}
async function sendNetworkAction(
  action: "NETWORK_START" | "NETWORK_STOP",
  tabId?: number
): Promise<ConsoleState> {
  const response =
    (await browser.runtime.sendMessage({
      action,
      ...(tabId !== undefined
        ? { tabId }
        : {}),
    })) as ConsoleResponse;

  if (
    !response?.success ||
    !response.state
  ) {
    throw new Error(
      response?.error ??
        "Network operation failed."
    );
  }

  return response.state;
}

export async function startNetworkRecording() {
  const [tab] = await browser.tabs.query({
    active: true,
    currentWindow: true,
  });

  if (tab?.id === undefined) {
    throw new Error(
      "No active tab found."
    );
  }

  return sendNetworkAction(
    "NETWORK_START",
    tab.id
  );
}

export async function stopNetworkRecording() {
  return sendNetworkAction(
    "NETWORK_STOP"
  );
}