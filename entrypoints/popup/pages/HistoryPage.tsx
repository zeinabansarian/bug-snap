import {
  FolderOpen,
  Plus,
} from "lucide-react";

interface HistoryPageProps {
  onCreateReport: () => void;
}

export default function HistoryPage({
  onCreateReport,
}: HistoryPageProps) {
  return (
    <div>
      <div className="mb-5">
        <h2 className="text-lg font-bold">
          Reports
        </h2>

        <p className="mt-1 text-xs text-muted">
          Manage your captured bug reports.
        </p>
      </div>

      <div className="flex min-h-[290px] flex-col items-center justify-center rounded-xl border border-dashed border-border p-6 text-center">
        <div className="mb-5 flex size-20 items-center justify-center rounded-2xl bg-surface">
          <FolderOpen
            size={36}
            strokeWidth={1.5}
            className="text-muted"
          />
        </div>

        <h3 className="text-base font-semibold">
          No reports yet
        </h3>

        <p className="mt-2 max-w-[220px] text-xs leading-relaxed text-muted">
          Your captured bugs will appear here.
          Create your first report to get started.
        </p>

        <button
          type="button"
          onClick={onCreateReport}
          className="mt-5 flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-primary-hover"
        >
          <Plus size={16} />

          Create first report
        </button>
      </div>
    </div>
  );
}