import { browser } from "wxt/browser";
import type { BrowserInfo, ScreenshotData } from "../popup/types";


function getBrowserInfo(): BrowserInfo {
  const userAgent = navigator.userAgent;

  let browserName = "Unknown";

  if (userAgent.includes("Edg/")) {
    browserName = "Microsoft Edge";
  } else if (userAgent.includes("OPR/")) {
    browserName = "Opera";
  } else if (userAgent.includes("Chrome/")) {
    browserName = "Google Chrome";
  } else if (userAgent.includes("Firefox/")) {
    browserName = "Mozilla Firefox";
  } else if (userAgent.includes("Safari/")) {
    browserName = "Safari";
  }

  let operatingSystem = "Unknown";

  if (userAgent.includes("Windows")) {
    operatingSystem = "Windows";
  } else if (userAgent.includes("Android")) {
    operatingSystem = "Android";
  } else if (
    userAgent.includes("iPhone") ||
    userAgent.includes("iPad")
  ) {
    operatingSystem = "iOS";
  } else if (userAgent.includes("Mac")) {
    operatingSystem = "macOS";
  } else if (userAgent.includes("Linux")) {
    operatingSystem = "Linux";
  }

  return {
    browser: browserName,
    operatingSystem,
    userAgent,
    language: navigator.language,
    screenWidth: window.screen.width,
    screenHeight: window.screen.height,
    devicePixelRatio: window.devicePixelRatio,
  };
}

function getImageDimensions(
  dataUrl: string
): Promise<{
  width: number;
  height: number;
}> {
  return new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = () => {
      resolve({
        width: image.naturalWidth,
        height: image.naturalHeight,
      });
    };

    image.onerror = () => {
      reject(
        new Error("Failed to read screenshot dimensions.")
      );
    };

    image.src = dataUrl;
  });
}

export async function captureScreenshot(
  includeBrowserInfo = true
): Promise<ScreenshotData> {
  const [tab] = await browser.tabs.query({
    active: true,
    currentWindow: true,
  });

  if (!tab || tab.id === undefined) {
    throw new Error("No active tab found.");
  }

  if (!tab.url || !/^https?:\/\//i.test(tab.url)) {
    throw new Error(
      "Please open a regular website before capturing."
    );
  }

  const dataUrl =
    await browser.tabs.captureVisibleTab(
      tab.windowId,
      {
        format: "png",
      }
    );

  if (!dataUrl) {
    throw new Error("Failed to capture screenshot.");
  }

  const [currentTab] = await browser.tabs.query({
    active: true,
    windowId: tab.windowId,
  });

  if (
    currentTab?.id !== tab.id ||
    currentTab?.url !== tab.url
  ) {
    throw new Error(
      "The active page changed. Please try again."
    );
  }

  const dimensions =
    await getImageDimensions(dataUrl);

  return {
    id: crypto.randomUUID(),
    dataUrl,
    title: tab.title || "Untitled page",
    url: tab.url,
    width: dimensions.width,
    height: dimensions.height,
    capturedAt: new Date().toISOString(),
    browserInfo: includeBrowserInfo
      ? getBrowserInfo()
      : null,
  };
}

export function downloadScreenshot(
  screenshot: ScreenshotData
): void {
  const timestamp = screenshot.capturedAt
    .replace(/[:.]/g, "-");

  const link = document.createElement("a");

  link.href = screenshot.dataUrl;
  link.download = `bugsnap-${timestamp}.png`;

  document.body.appendChild(link);

  link.click();

  link.remove();
}