import { useWipeStore } from '@/stores/wipe';
import { useAppStore } from '@/stores/app';
import { useSelectionStore } from '@/stores/selection';
import { formatDuration } from '@/lib/utils';

export function CompletePage() {
  const { result, clear: clearWipe } = useWipeStore();
  const { setPage } = useAppStore();
  const { clear: clearSelection } = useSelectionStore();

  function handleBackToDashboard() {
    clearWipe();
    clearSelection();
    setPage('dashboard');
  }

  if (!result) {
    return (
      <div className="flex flex-col items-center gap-4 py-20 text-center">
        <p className="text-zinc-500">No results to display.</p>
        <button
          type="button"
          onClick={handleBackToDashboard}
          className="btn-sharp accent-discord px-6 py-2.5 text-sm font-bold text-white"
        >
          BACK TO DASHBOARD
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-8 py-8">
      <div className="flex flex-col items-center gap-4 text-center">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-16 w-16 text-[var(--color-success)]"
        >
          <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
          <path d="M22 4L12 14.01l-3-3" />
        </svg>
        <h1 className="font-heading text-4xl font-bold text-white">
          {result.failed === 0 ? 'All Done!' : 'Completed'}
        </h1>
        <p className="text-[var(--color-text-muted)]">Your messages have been deleted.</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-4 gap-3">
        <ResultStat label="Deleted" value={result.deleted} color="text-[var(--color-success)]" />
        <ResultStat
          label="Failed"
          value={result.failed}
          color={result.failed > 0 ? 'text-[var(--color-danger)]' : 'text-zinc-500'}
        />
        <ResultStat label="Skipped" value={result.skipped} color="text-zinc-400" />
        <ResultStat label="Time" value={formatDuration(result.elapsed)} isText />
      </div>

      {/* Archive path */}
      {result.archivePath && (
        <div className="glass-card space-y-1 p-4">
          <span className="font-mono text-[10px] font-medium uppercase tracking-widest text-zinc-600">
            Archive saved to
          </span>
          <p className="break-all font-mono text-sm text-zinc-300">{result.archivePath}</p>
        </div>
      )}

      <div className="flex justify-center">
        <button
          type="button"
          onClick={handleBackToDashboard}
          className="btn-sharp accent-discord px-10 py-3 text-sm font-bold tracking-wider text-white hover:bg-[var(--color-discord-hover)]"
        >
          BACK TO DASHBOARD
        </button>
      </div>

      <p className="text-center text-xs text-zinc-600">
        Messages have been permanently deleted from Discord.
        {result.archivePath && ' A local backup was saved to your machine.'}
      </p>
    </div>
  );
}

function ResultStat({
  label,
  value,
  color = 'text-zinc-200',
  isText = false,
}: {
  label: string;
  value: number | string;
  color?: string;
  isText?: boolean;
}) {
  return (
    <div className="glass-card flex flex-col items-center gap-1 p-4">
      <span className={`font-mono text-2xl font-bold ${color}`}>
        {isText ? value : (value as number).toLocaleString()}
      </span>
      <span className="font-mono text-[10px] font-medium uppercase tracking-widest text-zinc-500">
        {label}
      </span>
    </div>
  );
}
