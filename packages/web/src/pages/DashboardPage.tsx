import { useSelectionStore } from '@/stores/selection';
import { useAppStore } from '@/stores/app';
import type { MessageInfo } from '@wipecord/core';
import { useMemo } from 'react';

interface ServerGroup {
  name: string;
  total: number;
  channels: { name: string; id: string; count: number }[];
}

export function DashboardPage() {
  const { messages, totalMessages, channelCount } = useSelectionStore();
  const { setPage } = useAppStore();

  const servers = useMemo(() => groupByServer(messages), [messages]);
  const dmCount = useMemo(() => messages.filter((m) => !m.serverName).length, [messages]);
  const serverCount = useMemo(
    () => new Set(messages.filter((m) => m.serverName).map((m) => m.serverName)).size,
    [messages],
  );

  const maxChannelCount = useMemo(
    () => Math.max(...servers.flatMap((s) => s.channels.map((c) => c.count)), 1),
    [servers],
  );

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-3xl font-bold text-white">Dashboard</h1>
        {totalMessages > 0 && (
          <button
            type="button"
            onClick={() => setPage('wipe')}
            className="btn-sharp flex items-center gap-2 bg-[var(--color-danger)] px-5 py-2.5 text-sm font-bold tracking-wider text-white transition-colors hover:bg-[var(--color-danger-hover)]"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
            >
              <path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
            </svg>
            START WIPE
          </button>
        )}
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard label="TOTAL MESSAGES" value={totalMessages.toLocaleString()} accent />
        <StatCard label="SERVERS" value={serverCount.toString()} />
        <StatCard label="CHANNELS" value={channelCount.toString()} />
        <StatCard label="DMs" value={dmCount.toString()} />
      </div>

      {/* Empty state */}
      {totalMessages === 0 && (
        <div className="glass-card flex flex-col items-center gap-4 p-12 text-center">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className="h-12 w-12 text-zinc-600"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
            />
          </svg>
          <h3 className="font-heading text-lg font-semibold text-zinc-400">
            No messages scanned yet
          </h3>
          <p className="max-w-sm text-sm text-zinc-600">
            Upload your Discord data export or run a live scan to discover your messages across
            servers and DMs.
          </p>
          <button
            type="button"
            onClick={() => setPage('settings')}
            className="btn-sharp mt-2 border border-[var(--color-discord)] px-6 py-2 text-sm font-semibold text-[var(--color-discord)] hover:bg-[var(--color-discord)]/10"
          >
            IMPORT DATA EXPORT
          </button>
        </div>
      )}

      {/* Server cards */}
      {servers.length > 0 && (
        <>
          <h2 className="font-mono text-xs font-medium uppercase tracking-widest text-zinc-500">
            Your Servers
          </h2>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {servers.map((server) => (
              <ServerCard key={server.name} server={server} maxCount={maxChannelCount} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function StatCard({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="glass-card flex flex-col gap-2 p-5">
      <span className="font-mono text-[10px] font-medium uppercase tracking-widest text-zinc-500">
        {label}
      </span>
      <span
        className={`font-mono text-3xl font-bold ${accent ? 'text-[var(--color-discord)]' : 'text-white'}`}
      >
        {value}
      </span>
    </div>
  );
}

function ServerCard({ server, maxCount }: { server: ServerGroup; maxCount: number }) {
  const isDM = server.name === 'Direct Messages';

  return (
    <div className="glass-card flex flex-col">
      <div className="flex items-center justify-between px-4 py-3">
        <span className="font-heading text-[15px] font-semibold text-white">{server.name}</span>
        <span className="bg-[var(--color-discord)]/15 px-2 py-0.5 font-mono text-xs font-semibold text-[var(--color-discord)]">
          {server.total.toLocaleString()}
        </span>
      </div>
      <div className="flex flex-col gap-2 px-4 pb-4">
        {server.channels.slice(0, 5).map((ch) => (
          <div key={ch.id} className="flex items-center gap-2 text-xs">
            <span className="w-20 shrink-0 truncate text-zinc-500">
              {isDM ? `@ ${ch.name}` : `# ${ch.name}`}
            </span>
            <div className="h-1.5 flex-1 bg-zinc-800">
              <div
                className={`h-full ${isDM ? 'bg-purple-400' : 'bg-[var(--color-discord)]'}`}
                style={{ width: `${(ch.count / maxCount) * 100}%` }}
              />
            </div>
            <span className="w-10 text-right font-mono text-zinc-600">
              {ch.count.toLocaleString()}
            </span>
          </div>
        ))}
        {server.channels.length > 5 && (
          <span className="text-[10px] text-zinc-600">
            +{server.channels.length - 5} more channels
          </span>
        )}
      </div>
    </div>
  );
}

function groupByServer(messages: MessageInfo[]): ServerGroup[] {
  const map = new Map<string, Map<string, { name: string; id: string; count: number }>>();

  for (const msg of messages) {
    const server = msg.serverName ?? 'Direct Messages';
    if (!map.has(server)) map.set(server, new Map());
    const channels = map.get(server)!;
    const existing = channels.get(msg.channelId);
    if (existing) {
      existing.count++;
    } else {
      channels.set(msg.channelId, { name: msg.channelName, id: msg.channelId, count: 1 });
    }
  }

  return [...map.entries()]
    .map(([name, channels]) => ({
      name,
      total: [...channels.values()].reduce((s, c) => s + c.count, 0),
      channels: [...channels.values()].sort((a, b) => b.count - a.count),
    }))
    .sort((a, b) => b.total - a.total);
}
