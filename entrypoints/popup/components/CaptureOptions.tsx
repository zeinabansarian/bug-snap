import {
  Image,
  Terminal,
  Activity,
  Monitor,
} from "lucide-react";

import type { CaptureOptionsType } from "../types";

interface CaptureOptionsProps {
  options: CaptureOptionsType;
  onChange: (
    key: keyof CaptureOptionsType
  ) => void;
}

const items = [
  {
    key: "screenshot",
    label: "Screenshot",
    icon: Image,
  },
  {
    key: "consoleLogs",
    label: "Console logs",
    icon: Terminal,
  },
  {
    key: "networkRequests",
    label: "Network requests",
    icon: Activity,
  },
  {
    key: "browserInfo",
    label: "Browser information",
    icon: Monitor,
  },
] as const;

export default function CaptureOptions({
  options,
  onChange,
}: CaptureOptionsProps) {
  return (
    <section>
      <h3 className="mb-3 text-[10px] font-semibold tracking-widest text-muted">
        INCLUDE IN REPORT
      </h3>

      <div className="space-y-1">
        {items.map(({ key, label, icon: Icon }) => (
          <label
            key={key}
            className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-2.5 transition-colors hover:bg-surface"
          >
            <div className="flex items-center gap-3">
              <Icon size={17} className="text-muted" />

              <span className="text-xs font-medium">
                {label}
              </span>
            </div>

            <input
              type="checkbox"
              checked={options[key]}
              onChange={() => onChange(key)}
              className="size-4 cursor-pointer accent-primary"
            />
          </label>
        ))}
      </div>
    </section>
  );
}