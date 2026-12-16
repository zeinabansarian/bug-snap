import { Bug, Moon, Sun } from "lucide-react";
import type { ThemeType } from "../types";

interface HeaderProps {
  theme: ThemeType;
  onToggleTheme: () => void;
}

export default function Header({
  theme,
  onToggleTheme,
}: HeaderProps) {
  return (
    <header className="flex items-center justify-between border-b border-border px-5 py-4">
      <div className="flex items-center gap-3">
        <div className="flex size-11 items-center justify-center rounded-xl bg-primary shadow-lg shadow-primary/20">
          <Bug size={24} className="text-white" />
        </div>

        <div>
          <h1 className="text-lg font-bold tracking-tight">
            BugSnap
          </h1>

          <p className="text-[11px] text-muted">
            Capture. Report. Fix.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onToggleTheme}
        aria-label="Toggle theme"
        className="flex size-9 items-center justify-center rounded-lg border border-border text-muted transition-colors hover:bg-surface hover:text-foreground"
      >
        {theme === "dark" ? (
          <Sun size={17} />
        ) : (
          <Moon size={17} />
        )}
      </button>
    </header>
  );
}