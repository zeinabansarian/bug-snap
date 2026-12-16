export type NetworkRequestState =
  | "pending"
  | "success"
  | "failed"
  | "cancelled";

export interface NetworkRequestEntry {
  id: string;
  requestId: string;
  method: string;
  url: string;
  resourceType: string;

  status: number | null;
  statusText: string;

  state: NetworkRequestState;

  startedAt: number;
  startedTimestamp: number;

  duration: number | null;
  size: number | null;

  error?: string;
}

export interface NetworkEvent {
  requestId: string;
  timestamp: number;
  wallTime?: number;
  type?: string;

  request?: {
    url: string;
    method: string;
  };

  response?: {
    status: number;
    statusText: string;
  };

  redirectResponse?: {
    status: number;
    statusText: string;
  };

  encodedDataLength?: number;
  errorText?: string;
  canceled?: boolean;
}