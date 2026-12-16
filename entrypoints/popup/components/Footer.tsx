import { ShieldCheck } from "lucide-react";

export default function Footer() {
  return (
    <footer className="flex items-center justify-between border-t border-border px-5 py-3">
      <div className="flex items-center gap-1.5">
        <ShieldCheck size={13} className="text-success" />

        <span className="text-[11px] text-muted">
          BugSnap v0.1.0
        </span>
      </div>

      <span className="rounded-md bg-primary/10 px-2 py-1 text-[10px] font-semibold text-primary">
        Free plan
      </span>
    </footer>
  );
}