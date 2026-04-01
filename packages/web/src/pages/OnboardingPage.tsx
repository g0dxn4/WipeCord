import { useState } from 'react';
import { useAuthStore } from '@/stores/auth';
import { useAppStore } from '@/stores/app';
import { cn } from '@/lib/utils';

type OnboardingStep = 'welcome' | 'token' | 'export';

export function OnboardingPage() {
  const [step, setStep] = useState<OnboardingStep>('welcome');

  return (
    <div className="grid-bg flex min-h-screen items-center justify-center">
      <div className="w-full max-w-2xl px-6">
        {step === 'welcome' && <WelcomeStep onContinue={() => setStep('token')} />}
        {step === 'token' && (
          <TokenStep onContinue={() => setStep('export')} onBack={() => setStep('welcome')} />
        )}
        {step === 'export' && <ExportStep onBack={() => setStep('token')} />}
      </div>
    </div>
  );
}

/* ─── Step 1: Welcome ─────────────────────────────────────────── */

function WelcomeStep({ onContinue }: { onContinue: () => void }) {
  return (
    <div className="flex flex-col items-center gap-10 text-center">
      <div className="flex items-center gap-3">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="h-12 w-12 text-[var(--color-discord)]"
        >
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="M9 12l2 2 4-4" />
        </svg>
        <h1 className="font-heading text-5xl font-bold tracking-tight text-white">WipeCord</h1>
      </div>

      <p className="max-w-md text-lg leading-relaxed text-[var(--color-text-muted)]">
        Delete your Discord messages. Exercise your right to data erasure under GDPR, LFPDPPP, and
        other privacy laws.
      </p>

      <div className="grid w-full grid-cols-3 gap-4">
        <TrustCard
          icon="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
          title="100% Local"
          text="Your token never leaves your machine. No servers, no tracking, no accounts."
        />
        <TrustCard
          icon="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
          title="Account Safe"
          text="Human-like timing and conservative rate limits protect your Discord account."
        />
        <TrustCard
          icon="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
          title="Open Source"
          text="Every line of code is public on GitHub. Audit it yourself anytime."
        />
      </div>

      <button
        type="button"
        onClick={onContinue}
        className="btn-sharp accent-discord flex items-center gap-2 px-10 py-3.5 text-sm font-bold tracking-wider text-white transition-colors hover:bg-[var(--color-discord-hover)]"
      >
        GET STARTED
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-4 w-4"
        >
          <path d="M5 12h14M12 5l7 7-7 7" />
        </svg>
      </button>

      <p className="text-xs text-[var(--color-text-dark)]">
        No sign-up required. No data collected. MIT licensed.
      </p>
    </div>
  );
}

/* ─── Step 2: Your Token (guide + input) ──────────────────────── */

function TokenStep({ onContinue, onBack }: { onContinue: () => void; onBack: () => void }) {
  const [tokenInput, setTokenInput] = useState('');
  const [showToken, setShowToken] = useState(false);
  const { isValidating, error, setToken, setUser, setValidating, setError } = useAuthStore();

  async function handleConnect() {
    if (!tokenInput.trim()) {
      setError('Please paste your Discord token');
      return;
    }

    setValidating(true);
    setError(null);

    try {
      if (window.wipecord) {
        const result = await window.wipecord.validateToken(tokenInput);
        if (result.valid && result.user) {
          setToken(tokenInput);
          setUser(result.user.id, result.user.username);
          onContinue();
        } else {
          setError(result.error ?? 'Token is invalid. Check that you copied the full value.');
        }
      } else {
        setToken(tokenInput);
        setUser('web-user', 'User (web mode)');
        onContinue();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connection failed');
    } finally {
      setValidating(false);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="mb-4 text-sm text-zinc-500 hover:text-zinc-300"
        >
          &larr; Back
        </button>
        <h2 className="font-heading text-3xl font-bold text-white">Your Discord Token</h2>
        <p className="mt-2 leading-relaxed text-[var(--color-text-muted)]">
          WipeCord needs your token to delete messages on your behalf. It works like a password — it
          lets us act as you. It never leaves your computer.
        </p>
      </div>

      {/* Step-by-step guide */}
      <div className="glass-card divide-y divide-zinc-800/50">
        <GuideStep
          number={1}
          title="Open Discord in your browser"
          text="Go to discord.com/app and log in. Must be a browser (Chrome, Firefox, Edge), not the desktop app."
        />
        <GuideStep
          number={2}
          title="Open Developer Tools (F12)"
          text="Press F12 or Ctrl+Shift+I (Cmd+Option+I on Mac). Click the Network tab."
        />
        <GuideStep
          number={3}
          title="Find the Authorization header"
          text='Click any request to discord.com/api. In Headers, find "Authorization" — that value is your token. Copy it.'
        />
      </div>

      {/* Security warning */}
      <div className="flex items-start gap-3 border border-[var(--color-warning)]/20 bg-[var(--color-warning)]/5 p-4">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-warning)]"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
          />
        </svg>
        <div>
          <p className="text-sm font-medium text-[var(--color-warning)]">Keep your token secret</p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--color-text-dim)]">
            Anyone with your token has full access to your Discord account. Never share it publicly.
            WipeCord stores it only in memory — it's gone when you close the app.
          </p>
        </div>
      </div>

      {/* Token input */}
      <div>
        <label className="mb-2 block font-mono text-[10px] font-medium uppercase tracking-widest text-zinc-500">
          Paste Your Token
        </label>
        <div className="flex gap-2">
          <input
            type={showToken ? 'text' : 'password'}
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            placeholder="Paste your token here..."
            className="flex-1 border border-zinc-700 bg-zinc-900/50 px-4 py-3 font-mono text-sm text-zinc-200 placeholder:text-zinc-600 focus:border-[var(--color-discord)] focus:outline-none"
            onKeyDown={(e) => e.key === 'Enter' && handleConnect()}
            autoFocus
          />
          <button
            type="button"
            onClick={() => setShowToken(!showToken)}
            className="btn-sharp border border-zinc-700 bg-zinc-800 px-3 text-xs text-zinc-400 hover:bg-zinc-700 hover:text-zinc-200"
          >
            {showToken ? 'HIDE' : 'SHOW'}
          </button>
        </div>

        {error && (
          <div className="mt-3 border border-red-900/50 bg-red-950/30 px-4 py-2.5 text-sm text-red-400">
            {error}
          </div>
        )}
      </div>

      {/* Connect button */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="text-sm text-zinc-500 hover:text-zinc-300"
        >
          &larr; Back
        </button>
        <button
          type="button"
          onClick={handleConnect}
          disabled={isValidating || !tokenInput.trim()}
          className={cn(
            'btn-sharp flex items-center gap-2 px-8 py-3 text-sm font-bold tracking-wider text-white transition-colors',
            isValidating || !tokenInput.trim()
              ? 'cursor-not-allowed bg-zinc-700 text-zinc-500'
              : 'accent-discord hover:bg-[var(--color-discord-hover)]',
          )}
        >
          {isValidating ? 'CONNECTING...' : 'CONNECT'}
          {!isValidating && (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
            >
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}

/* ─── Step 3: Data Export (guide + enter dashboard) ───────────── */

function ExportStep({ onBack }: { onBack: () => void }) {
  const { completeOnboarding } = useAppStore();

  return (
    <div className="flex flex-col gap-8">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="mb-4 text-sm text-zinc-500 hover:text-zinc-300"
        >
          &larr; Back
        </button>
        <h2 className="font-heading text-3xl font-bold text-white">Discord Data Export</h2>
        <p className="mt-2 leading-relaxed text-[var(--color-text-muted)]">
          Your data export is a ZIP file from Discord containing every message you've ever sent. It
          makes scanning much faster and ensures no messages are missed.
        </p>
      </div>

      {/* Step-by-step guide */}
      <div className="glass-card divide-y divide-zinc-800/50">
        <GuideStep
          number={1}
          title="Open Discord Settings"
          text="Click the gear icon next to your username (browser or desktop app both work)."
        />
        <GuideStep
          number={2}
          title="Data & Privacy > Request Your Data"
          text='In the left sidebar, click "Data & Privacy", then scroll down to "Request Your Data" and click the Request Data button.'
        />
        <GuideStep
          number={3}
          title="Wait for the email, download the ZIP"
          text="Discord will email you when it's ready (usually 1-3 days). Save the ZIP — you can import it from the Dashboard or Settings anytime."
        />
      </div>

      {/* Screenshot showing where to find it */}
      <div className="glass-card overflow-hidden">
        <div className="border-b border-zinc-800/50 px-4 py-2">
          <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
            Here's what it looks like in Discord
          </span>
        </div>
        <img
          src="/images/discord-data-export.png"
          alt="Discord Settings > Data & Privacy > Request Your Data"
          className="w-full"
        />
      </div>

      {/* Skip info */}
      <div className="flex items-start gap-3 border border-[var(--color-discord)]/20 bg-[var(--color-discord)]/5 p-4">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-discord)]"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z"
          />
        </svg>
        <div>
          <p className="text-sm font-medium text-[var(--color-discord)]">
            Don't have the export yet?
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--color-text-dim)]">
            No problem — you can skip this and use live scanning instead. It searches Discord's API
            directly but is slower. You can always import the export later from Settings.
          </p>
        </div>
      </div>

      {/* Nav */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="text-sm text-zinc-500 hover:text-zinc-300"
        >
          &larr; Back
        </button>
        <button
          type="button"
          onClick={completeOnboarding}
          className="btn-sharp accent-discord flex items-center gap-2 px-8 py-3 text-sm font-bold tracking-wider text-white transition-colors hover:bg-[var(--color-discord-hover)]"
        >
          ENTER DASHBOARD
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4"
          >
            <path d="M5 12h14M12 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>
  );
}

/* ─── Shared components ───────────────────────────────────────── */

function TrustCard({ icon, title, text }: { icon: string; title: string; text: string }) {
  return (
    <div className="glass-card flex flex-col items-center gap-3 p-5 text-center">
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-6 w-6 text-[var(--color-discord)]"
      >
        <path d={icon} />
      </svg>
      <h3 className="font-heading text-sm font-semibold text-white">{title}</h3>
      <p className="text-xs leading-relaxed text-[var(--color-text-dim)]">{text}</p>
    </div>
  );
}

function GuideStep({ number, title, text }: { number: number; title: string; text: string }) {
  return (
    <div className="flex gap-4 px-5 py-4">
      <div
        className={cn(
          'flex h-7 w-7 shrink-0 items-center justify-center font-mono text-xs font-bold',
          number === 1
            ? 'bg-[var(--color-discord)] text-white'
            : 'border border-[var(--color-discord)] text-[var(--color-discord)]',
        )}
      >
        {number}
      </div>
      <div>
        <h4 className="text-sm font-semibold text-white">{title}</h4>
        <p className="mt-1 text-xs leading-relaxed text-[var(--color-text-dim)]">{text}</p>
      </div>
    </div>
  );
}
