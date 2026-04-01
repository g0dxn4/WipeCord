import { useAppStore, type Page } from '@/stores/app';
import { useAuthStore } from '@/stores/auth';
import { cn } from '@/lib/utils';

interface NavItem {
  id: Page;
  label: string;
  icon: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-4 0h4',
  },
  {
    id: 'servers',
    label: 'Servers',
    icon: 'M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2',
  },
  {
    id: 'dms',
    label: 'DMs',
    icon: 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z',
  },
  { id: 'history', label: 'History', icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z' },
];

export function Sidebar() {
  const { currentPage, setPage } = useAppStore();
  const { username } = useAuthStore();

  return (
    <aside className="flex h-full w-60 flex-col border-r border-zinc-800/50 bg-[#0f0f11]">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-5 py-5">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="h-7 w-7 text-[var(--color-discord)]"
        >
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="M9 12l2 2 4-4" />
        </svg>
        <span className="font-heading text-xl font-bold tracking-tight text-white">WipeCord</span>
      </div>

      <div className="mx-4 h-px bg-zinc-800/50" />

      {/* Nav */}
      <nav className="flex flex-col gap-0.5 px-2 py-4">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setPage(item.id)}
            className={cn(
              'flex items-center gap-3 px-3 py-2.5 text-sm transition-colors',
              currentPage === item.id
                ? 'bg-[var(--color-discord)]/10 text-white'
                : 'text-zinc-500 hover:bg-zinc-800/50 hover:text-zinc-300',
            )}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-[18px] w-[18px]"
            >
              <path d={item.icon} />
            </svg>
            {item.label}
          </button>
        ))}
      </nav>

      <div className="flex-1" />

      {/* Settings */}
      <div className="mx-4 h-px bg-zinc-800/50" />
      <button
        type="button"
        onClick={() => setPage('settings')}
        className={cn(
          'mx-2 flex items-center gap-3 px-3 py-2.5 text-sm transition-colors',
          currentPage === 'settings'
            ? 'bg-[var(--color-discord)]/10 text-white'
            : 'text-zinc-500 hover:bg-zinc-800/50 hover:text-zinc-300',
        )}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-[18px] w-[18px]"
        >
          <path d="M12.22 2h-.44a2 2 0 00-2 2v.18a2 2 0 01-1 1.73l-.43.25a2 2 0 01-2 0l-.15-.08a2 2 0 00-2.73.73l-.22.38a2 2 0 00.73 2.73l.15.1a2 2 0 011 1.72v.51a2 2 0 01-1 1.74l-.15.09a2 2 0 00-.73 2.73l.22.38a2 2 0 002.73.73l.15-.08a2 2 0 012 0l.43.25a2 2 0 011 1.73V20a2 2 0 002 2h.44a2 2 0 002-2v-.18a2 2 0 011-1.73l.43-.25a2 2 0 012 0l.15.08a2 2 0 002.73-.73l.22-.39a2 2 0 00-.73-2.73l-.15-.08a2 2 0 01-1-1.74v-.5a2 2 0 011-1.74l.15-.09a2 2 0 00.73-2.73l-.22-.38a2 2 0 00-2.73-.73l-.15.08a2 2 0 01-2 0l-.43-.25a2 2 0 01-1-1.73V4a2 2 0 00-2-2z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
        Settings
      </button>

      {/* User */}
      {username && (
        <div className="flex items-center gap-2.5 px-4 py-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-discord)] text-xs font-bold text-white">
            {username[0]?.toUpperCase()}
          </div>
          <div className="flex flex-col">
            <span className="text-[13px] font-medium text-white">{username}</span>
            <span className="font-mono text-[10px] text-[var(--color-success)]">Connected</span>
          </div>
        </div>
      )}
    </aside>
  );
}
