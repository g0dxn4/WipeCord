import { useEffect, useRef } from 'react';
import { useWipeStore } from '@/stores/wipe';
import { useAppStore } from '@/stores/app';
import { formatDuration, cn } from '@/lib/utils';

export function WipePage() {
  const { phase, progress, rateLimited, activityLog, setPhase } = useWipeStore();
  const { setPage } = useAppStore();
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [activityLog]);

  useEffect(() => {
    if (phase === 'complete') {
      const timer = setTimeout(() => setPage('complete'), 1500);
      return () => clearTimeout(timer);
    }
  }, [phase, setPage]);

  useEffect(() => {
    if (phase === 'idle' && window.wipecord) {
      setPhase('wiping');
      window.wipecord.execute().catch(console.error);
    }
  }, []);

  const percent = progress?.percent ?? 0;
  const deleted = progress?.deleted ?? 0;
  const total = progress?.total ?? 0;
  const rate = progress?.rate ?? 0;
  const eta = progress?.estimatedRemaining ?? 0;
  const failed = progress?.failed ?? 0;
  const skipped = progress?.skipped ?? 0;

  return (
    <div className="space-y-6">
      {/* Header with controls */}
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-3xl font-bold text-white">Active Wipe</h1>
        <div className="flex gap-2">
          {phase === 'wiping' && (
            <button
              type="button"
              onClick={() => {
                window.wipecord?.pause();
                setPhase('paused');
              }}
              className="btn-sharp flex items-center gap-1.5 border border-[var(--color-warning)] px-4 py-2 text-xs font-bold text-[var(--color-warning)] hover:bg-[var(--color-warning)]/10"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-3.5 w-3.5"
              >
                <path d="M10 9v6M14 9v6" />
              </svg>
              PAUSE
            </button>
          )}
          {phase === 'paused' && (
            <button
              type="button"
              onClick={() => {
                window.wipecord?.resume();
                setPhase('wiping');
              }}
              className="btn-sharp flex items-center gap-1.5 bg-[var(--color-discord)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--color-discord-hover)]"
            >
              RESUME
            </button>
          )}
          {(phase === 'wiping' || phase === 'paused') && (
            <button
              type="button"
              onClick={() => {
                window.wipecord?.abort();
                setPhase('complete');
              }}
              className="btn-sharp flex items-center gap-1.5 border border-[var(--color-danger)] px-4 py-2 text-xs font-bold text-[var(--color-danger)] hover:bg-[var(--color-danger)]/10"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-3.5 w-3.5"
              >
                <rect x="6" y="6" width="12" height="12" />
              </svg>
              ABORT
            </button>
          )}
        </div>
      </div>

      {/* Progress + mini stats row */}
      <div className="flex gap-4">
        {/* Main progress */}
        <div className="glass-card flex-1 space-y-4 p-6">
          <div className="flex items-end justify-between">
            <span
              className={cn(
                'font-mono text-5xl font-bold',
                phase === 'paused' ? 'text-[var(--color-warning)]' : 'text-[var(--color-discord)]',
              )}
            >
              {percent}%
            </span>
            <div className="flex flex-col items-end gap-1">
              <span className="font-mono text-base font-semibold text-zinc-400">
                {deleted.toLocaleString()} / {total.toLocaleString()}
              </span>
              <span className="font-mono text-xs text-zinc-600">{rate} msg/min</span>
            </div>
          </div>

          <div className="h-2 w-full bg-zinc-800">
            <div
              className={cn(
                'h-full transition-all duration-500 ease-out',
                phase === 'paused' ? 'bg-[var(--color-warning)]' : 'bg-[var(--color-discord)]',
              )}
              style={{ width: `${percent}%` }}
            />
          </div>

          <div className="flex justify-between text-xs text-zinc-600">
            <span>
              {progress?.current ? (
                <>
                  {progress.current.serverName ? `${progress.current.serverName} > ` : ''}#
                  {progress.current.channelName}
                </>
              ) : (
                'Waiting...'
              )}
            </span>
            <span>ETA: {eta > 0 ? formatDuration(eta) + ' remaining' : '--'}</span>
          </div>

          {rateLimited && (
            <div className="border border-[var(--color-warning)]/30 bg-[var(--color-warning)]/5 px-3 py-2 text-xs text-[var(--color-warning)]">
              Rate limited — waiting {rateLimited.retryAfter.toFixed(1)}s (backoff level{' '}
              {rateLimited.backoffLevel})
            </div>
          )}
        </div>

        {/* Side stats */}
        <div className="flex w-48 flex-col gap-3">
          <MiniStat label="DELETED" value={deleted} color="text-[var(--color-success)]" />
          <MiniStat
            label="FAILED"
            value={failed}
            color={failed > 0 ? 'text-[var(--color-danger)]' : 'text-zinc-500'}
          />
          <MiniStat label="SKIPPED" value={skipped} color="text-zinc-500" />
        </div>
      </div>

      {/* Live feed */}
      <div className="space-y-2">
        <span className="font-mono text-xs font-medium uppercase tracking-widest text-zinc-500">
          Live Feed
        </span>
        <div
          ref={logRef}
          className="glass-card h-56 space-y-1.5 overflow-y-auto p-4 font-mono text-xs"
        >
          {activityLog.length === 0 && (
            <span className="text-zinc-600">Waiting for activity...</span>
          )}
          {activityLog.map((entry, i) => (
            <div key={i} className="flex gap-3">
              <span className="shrink-0 text-zinc-700">
                {new Date(entry.timestamp).toLocaleTimeString()}
              </span>
              <span className="text-zinc-500">{entry.message}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function MiniStat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="glass-card flex flex-col items-center gap-1 p-4">
      <span className={`font-mono text-2xl font-bold ${color}`}>{value.toLocaleString()}</span>
      <span className="font-mono text-[9px] font-medium uppercase tracking-widest text-zinc-500">
        {label}
      </span>
    </div>
  );
}
