import {
  Moon,
  Sun,
  ShieldCheck,
  HardDrive,
  Info,
} from "lucide-react";

import type { ThemeType } from "../types";

interface SettingsPageProps {
  theme: ThemeType;
  onToggleTheme: () => void;
}

export default function SettingsPage({
  theme,
  onToggleTheme,
}: SettingsPageProps) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold">
          Settings
        </h2>

        <p className="mt-1 text-xs text-muted">
          Customize your BugSnap experience.
        </p>
      </div>

      <section>
        <h3 className="mb-3 text-[10px] font-semibold tracking-widest text-muted">
          APPEARANCE
        </h3>

        <div className="flex items-center justify-between rounded-xl border border-border bg-surface p-4">
          <div className="flex items-center gap-3">
            {theme === "dark" ? (
              <Moon
                size={19}
                className="text-primary"
              />
            ) : (
              <Sun
                size={19}
                className="text-primary"
              />
            )}

            <div>
              <p className="text-xs font-semibold">
                Dark mode
              </p>

              <p className="mt-1 text-[11px] text-muted">
                Change your appearance
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-label="Dark mode"
            aria-checked={theme === "dark"}
            onClick={onToggleTheme}
            className={`relative h-6 w-11 rounded-full transition-colors ${
              theme === "dark"
                ? "bg-primary"
                : "bg-muted/40"
            }`}
          >
            <span
              className={`absolute top-1 left-1 size-4 rounded-full bg-white shadow transition-transform ${
                theme === "dark"
                  ? "translate-x-5"
                  : "translate-x-0"
              }`}
            />
          </button>
        </div>
      </section>

      <section>
        <h3 className="mb-3 text-[10px] font-semibold tracking-widest text-muted">
          PRIVACY & STORAGE
        </h3>

        <div className="divide-y divide-border rounded-xl border border-border bg-surface">
          <div className="flex items-center gap-3 p-4">
            <ShieldCheck
              size={21}
              className="shrink-0 text-success"
            />

            <div>
              <p className="text-xs font-semibold">
                Privacy first
              </p>

              <p className="mt-1 text-[11px] leading-relaxed text-muted">
                Reports are designed to stay
                on your device.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-4">
            <HardDrive
              size={20}
              className="shrink-0 text-muted"
            />

            <div>
              <p className="text-xs font-semibold">
                Local storage
              </p>

              <p className="mt-1 text-[11px] text-muted">
                No cloud account required
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="flex items-center gap-3 rounded-xl border border-border p-4">
        <Info
          size={20}
          className="text-muted"
        />

        <div>
          <p className="text-xs font-semibold">
            About BugSnap
          </p>

          <p className="mt-1 text-[11px] text-muted">
            Version 0.1.0 · Early development
          </p>
        </div>
      </div>
    </div>
  );
}