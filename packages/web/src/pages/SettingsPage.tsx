import { useState } from 'react';
import { useAuthStore } from '@/stores/auth';
import { useAppStore } from '@/stores/app';
import { cn } from '@/lib/utils';

export function SettingsPage() {
  const { token, username, setToken, setUser, setError, error, clear: clearAuth } = useAuthStore();
  const { reset: resetApp } = useAppStore();
  const [tokenInput, setTokenInput] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [baseDelay, setBaseDelay] = useState('1000');
  const [maxRate, setMaxRate] = useState('30');
  const [burstLimit, setBurstLimit] = useState('5');
  const [archiveEnabled, setArchiveEnabled] = useState(true);
  const [resumeEnabled, setResumeEnabled] = useState(true);
  const [archiveDir, setArchiveDir] = useState('~/.wipecord/archives');

  const maskedToken = token ? token.slice(0, 8) + '...' + token.slice(-4) : '';

  async function handleUpdateToken() {
    if (!tokenInput.trim()) return;
    if (window.wipecord) {
      const result = await window.wipecord.validateToken(tokenInput);
      if (result.valid && result.user) {
        setToken(tokenInput);
        setUser(result.user.id, result.user.username);
        setTokenInput('');
        setError(null);
      } else {
        setError(result.error ?? 'Invalid token');
      }
    } else {
      setToken(tokenInput);
      setTokenInput('');
    }
  }

  function handleClearData() {
    clearAuth();
    resetApp();
  }

  return (
    <div className="max-w-3xl space-y-7">
      <h1 className="font-heading text-3xl font-bold text-white">Settings</h1>

      {/* Token */}
      <section className="glass-card space-y-4 p-6">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs font-medium uppercase tracking-widest text-zinc-500">
            Discord Token
          </span>
          {username && (
            <div className="flex items-center gap-1.5">
              <div className="h-2 w-2 rounded-full bg-[var(--color-success)]" />
              <span className="font-mono text-xs text-[var(--color-success)]">
                Valid — {username}
              </span>
            </div>
          )}
        </div>
        <div className="flex gap-2">
          <input
            type={showToken ? 'text' : 'password'}
            value={tokenInput || maskedToken}
            onChange={(e) => setTokenInput(e.target.value)}
            onFocus={() => {
              if (!tokenInput) setTokenInput('');
            }}
            onBlur={() => {
              if (!tokenInput) setTokenInput('');
            }}
            placeholder="Paste a new token..."
            className="flex-1 border border-zinc-700 bg-zinc-900/50 px-4 py-2.5 font-mono text-sm text-zinc-300 placeholder:text-zinc-600 focus:border-[var(--color-discord)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowToken(!showToken)}
            className="btn-sharp border border-zinc-700 bg-zinc-800 px-3 text-xs text-zinc-400 hover:bg-zinc-700"
          >
            {showToken ? 'HIDE' : 'SHOW'}
          </button>
          <button
            type="button"
            onClick={handleUpdateToken}
            disabled={!tokenInput.trim()}
            className={cn(
              'btn-sharp border border-zinc-700 px-4 text-xs font-semibold',
              tokenInput.trim()
                ? 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                : 'cursor-not-allowed bg-zinc-900 text-zinc-600',
            )}
          >
            UPDATE
          </button>
        </div>
        {error && (
          <div className="border border-red-900/50 bg-red-950/30 px-3 py-2 text-sm text-red-400">
            {error}
          </div>
        )}
      </section>

      {/* Rate Limiting */}
      <section className="glass-card space-y-4 p-6">
        <span className="font-mono text-xs font-medium uppercase tracking-widest text-zinc-500">
          Rate Limiting
        </span>
        <div className="grid grid-cols-3 gap-4">
          <SettingsField label="Base delay (ms)" value={baseDelay} onChange={setBaseDelay} />
          <SettingsField label="Max deletes/min" value={maxRate} onChange={setMaxRate} />
          <SettingsField label="Burst limit" value={burstLimit} onChange={setBurstLimit} />
        </div>
        <p className="text-xs text-zinc-600">
          Controls how fast messages are deleted. Lower = safer. Values cannot exceed safety
          maximums (30 msg/min, 1000ms min delay).
        </p>
      </section>

      {/* Archive & Data */}
      <section className="glass-card space-y-5 p-6">
        <span className="font-mono text-xs font-medium uppercase tracking-widest text-zinc-500">
          Archive & Data
        </span>

        <ToggleRow
          label="Archive messages before deletion"
          enabled={archiveEnabled}
          onToggle={() => setArchiveEnabled(!archiveEnabled)}
        />
        <ToggleRow
          label="Save resume state (for crash recovery)"
          enabled={resumeEnabled}
          onToggle={() => setResumeEnabled(!resumeEnabled)}
        />

        <div className="space-y-1.5">
          <label className="text-sm text-zinc-400">Archive directory</label>
          <input
            type="text"
            value={archiveDir}
            onChange={(e) => setArchiveDir(e.target.value)}
            className="w-full border border-zinc-700 bg-zinc-900/50 px-4 py-2.5 font-mono text-sm text-white focus:border-[var(--color-discord)] focus:outline-none"
          />
        </div>
      </section>

      {/* Danger Zone */}
      <section
        className="glass-card space-y-4 border-[var(--color-danger)]/50 p-6"
        style={{ borderColor: 'var(--color-danger)' }}
      >
        <span className="font-mono text-xs font-medium uppercase tracking-widest text-[var(--color-danger)]">
          Danger Zone
        </span>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-white">Clear all local data</p>
            <p className="text-xs text-zinc-500">
              Remove token, archives, and resume state from this machine.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClearData}
            className="btn-sharp border border-[var(--color-danger)] px-4 py-2 text-xs font-bold text-[var(--color-danger)] hover:bg-[var(--color-danger)]/10"
          >
            CLEAR DATA
          </button>
        </div>
      </section>
    </div>
  );
}

function SettingsField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm text-zinc-400">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border border-zinc-700 bg-zinc-900/50 px-4 py-2.5 font-mono text-sm text-white focus:border-[var(--color-discord)] focus:outline-none"
      />
    </div>
  );
}

function ToggleRow({
  label,
  enabled,
  onToggle,
}: {
  label: string;
  enabled: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-zinc-400">{label}</span>
      <button
        type="button"
        onClick={onToggle}
        className={cn(
          'flex h-[22px] w-10 items-center rounded-none p-0.5 transition-colors',
          enabled ? 'justify-end bg-[var(--color-discord)]' : 'justify-start bg-zinc-700',
        )}
      >
        <div className="h-[18px] w-[18px] rounded-full bg-white" />
      </button>
    </div>
  );
}
