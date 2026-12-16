import type {
  NetworkRequestEntry,
} from "./network";

export type ConsoleLogLevel =
  | "log"
  | "info"
  | "warn"
  | "error"
  | "debug";

export interface ConsoleLogEntry {
  id: string;
  level: ConsoleLogLevel;
  message: string;
  timestamp: number;
  source?: string;
  lineNumber?: number;
}

export interface ConsoleState {
  consoleRecording: boolean;
  networkRecording: boolean;

  tabId: number | null;

  consoleStartedAt: number | null;
  networkStartedAt: number | null;

  logs: ConsoleLogEntry[];
  requests: NetworkRequestEntry[];
}

export type ConsoleAction =
  | "CONSOLE_START"
  | "CONSOLE_STOP"
  | "NETWORK_START"
  | "NETWORK_STOP"
  | "CONSOLE_GET_STATE"
  | "CONSOLE_CLEAR"
  | "NETWORK_CLEAR";

export interface ConsoleRequest {
  action: ConsoleAction;
  tabId?: number;
}

export interface ConsoleResponse {
  success: boolean;
  state?: ConsoleState;
  error?: string;
}

export const EMPTY_CONSOLE_STATE: ConsoleState = {
  consoleRecording: false,
  networkRecording: false,

  tabId: null,

  consoleStartedAt: null,
  networkStartedAt: null,

  logs: [],
  requests: [],
};