import { browser } from "wxt/browser";

import type {
  ConsoleRequest,
  ConsoleResponse,
  ConsoleState,
  ConsoleLogEntry,
} from "../types/console";

async function sendRequest(
  request: ConsoleRequest
): Promise<ConsoleState> {
  const response =
    (await browser.runtime.sendMessage(
      request
    )) as ConsoleResponse;

  if (
    !response?.success ||
    !response.state
  ) {
    throw new Error(
      response?.error ??
        "Console operation failed."
    );
  }

  return response.state;
}

export async function startConsoleRecording() {
  const [tab] =
    await browser.tabs.query({
      active: true,
      currentWindow: true,
    });

  if (tab?.id === undefined) {
    throw new Error(
      "No active tab found."
    );
  }

  return sendRequest({
    action: "CONSOLE_START",

    tabId: tab.id,
  });
}

export async function stopConsoleRecording() {
  return sendRequest({
    action: "CONSOLE_STOP",
  });
}

export async function getConsoleState() {
  return sendRequest({
    action: "CONSOLE_GET_STATE",
  });
}

export async function clearConsoleLogs() {
  return sendRequest({
    action: "CONSOLE_CLEAR",
  });
}

export function downloadConsoleLogs(
  logs: ConsoleLogEntry[]
) {
  const blob = new Blob(
    [JSON.stringify(logs, null, 2)],
    {
      type: "application/json",
    }
  );

  const url =
    URL.createObjectURL(blob);

  const link =
    document.createElement("a");

  link.href = url;

  link.download =
    `bugsnap-console-${Date.now()}.json`;

  document.body.appendChild(link);

  link.click();

  link.remove();

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}