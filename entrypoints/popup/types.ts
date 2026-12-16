export type TabType =
  | "capture"
  | "console"
  | "network"
  | "history"
  | "settings";

export type ThemeType =
  | "dark"
  | "light";

export interface CaptureOptionsType {
  screenshot: boolean;
  consoleLogs: boolean;
  networkRequests: boolean;
  browserInfo: boolean;
}

export interface ActivePageInfo {
  title: string;
  url: string;
}

export interface BrowserInfo {
  browser: string;
  operatingSystem: string;
  userAgent: string;
  language: string;
  screenWidth: number;
  screenHeight: number;
  devicePixelRatio: number;
}

export interface ScreenshotData {
  id: string;
  dataUrl: string;
  title: string;
  url: string;
  width: number;
  height: number;
  capturedAt: string;
  browserInfo: BrowserInfo | null;
}