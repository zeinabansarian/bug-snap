import {
  Scan,
  Terminal,
  Activity,
  History,
  Settings,
} from "lucide-react";

import type { TabType } from "../types";

interface NavigationProps {
  activeTab: TabType;
  onChange: (tab: TabType) => void;
}

const tabs = [
  {
    id: "capture",
    label: "Capture",
    icon: Scan,
  },
  {
    id: "console",
    label: "Console",
    icon: Terminal,
  },
  {
    id: "network",
    label: "Network",
    icon: Activity,
  },
  {
    id: "history",
    label: "History",
    icon: History,
  },
  {
    id: "settings",
    label: "Settings",
    icon: Settings,
  },
] as const;

export default function Navigation({
  activeTab,
  onChange,
}: NavigationProps) {
  return (
    <nav className="grid grid-cols-5 gap-1 border-b border-border p-2">

      {tabs.map(
        ({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;

          return (
            <button
              key={id}
              type="button"
              aria-current={
                isActive ? "page" : undefined
              }
              onClick={() => onChange(id)}
              className={`flex flex-col items-center gap-1.5 rounded-lg px-1 py-2.5 text-[10px] font-medium transition-colors ${
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-muted hover:bg-surface hover:text-foreground"
              }`}
            >

              <Icon size={18} />

              {label}

            </button>
          );
        }
      )}

    </nav>
  );
}