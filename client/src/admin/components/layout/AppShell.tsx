import { Bell, ChevronDown, LogOut, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/admin/auth/useAuth';
import Sidebar from '@/admin/components/layout/Sidebar';
import WhatsNewModal from '@/admin/features/whats-new/WhatsNewModal';
import { hasSeenWhatsNew, markWhatsNewSeen } from '@/admin/features/whats-new/whatsNewData';

type AppShellProps = {
  children: React.ReactNode;
  title: string;
};

export default function AppShell({ children, title }: AppShellProps) {
  const { user, logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  // Shown once per release on any CMS page; the bell reopens it.
  const [whatsNewSeen, setWhatsNewSeen] = useState(hasSeenWhatsNew);
  const [whatsNewOpen, setWhatsNewOpen] = useState(() => !hasSeenWhatsNew());

  function closeWhatsNew() {
    markWhatsNewSeen();
    setWhatsNewSeen(true);
    setWhatsNewOpen(false);
  }

  useEffect(() => {
    if (!profileOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (!profileMenuRef.current?.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setProfileOpen(false);
    }

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [profileOpen]);

  const photoUrl = user?.central.photo_url;

  const initials = (user?.name ?? 'CMS')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex h-screen overflow-hidden bg-[#F1F5F9] text-[#1C2434]">
      <Sidebar onVersionClick={() => setWhatsNewOpen(true)} />

      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-[#E2E8F0] bg-white px-6">
          <div>
            <h1 className="text-xl font-bold text-[#1C2434]">{title}</h1>
          </div>

          <div className="flex items-center gap-4">
            {/* What's new */}
            <button
              className="relative grid h-9 w-9 place-items-center rounded-full border border-[#E2E8F0] text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#1C2434]"
              type="button"
              aria-label={whatsNewSeen ? "What's new" : "What's new (unread update)"}
              title="What's new"
              onClick={() => setWhatsNewOpen(true)}
            >
              <Bell size={18} />
              {!whatsNewSeen ? (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#EF4444] ring-2 ring-white" />
              ) : null}
            </button>

            {/* User Dropdown */}
            <div ref={profileMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((current) => !current)}
                className="flex items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-[#F1F5F9]"
                aria-expanded={profileOpen}
                aria-haspopup="menu"
              >
                {/* Avatar */}
                {photoUrl ? (
                  <img
                    className="h-9 w-9 rounded-full object-cover"
                    src={photoUrl}
                    alt={user?.name ?? 'CMS user'}
                    loading='lazy'
                  />
                ) : (
                  <div className="grid h-9 w-9 place-items-center rounded-full bg-[#3C50E0] text-sm font-semibold text-white">
                    {initials}
                  </div>
                )}

                {/* Name */}
                <div className="hidden sm:block">
                  <p className="max-w-44 truncate text-sm font-semibold text-[#1C2434]">
                    {user?.name ?? 'CMS User'}
                  </p>
                </div>

                <ChevronDown
                  size={16}
                  className={[
                    'text-[#64748B] transition-transform',
                    profileOpen ? 'rotate-180' : '',
                  ].join(' ')}
                />
              </button>

              {/* Dropdown */}
              {profileOpen ? (
                <div
                  className="absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden border border-[#E2E8F0] bg-white shadow-xl"
                  role="menu"
                >
                  {/* User Info */}
                  <div className="flex items-center gap-3 border-b border-[#E2E8F0] px-4 py-4">
                    {photoUrl ? (
                      <img
                        className="h-16 w-16 shrink-0 object-cover"
                        src={photoUrl}
                        alt={user?.name ?? 'CMS user'}
                        loading='lazy'
                      />
                    ) : (
                      <div className="grid h-16 w-16 shrink-0 place-items-center bg-[#F1F5F9] text-[#64748B]">
                        <User size={30} strokeWidth={1.5} />
                      </div>
                    )}

                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#1C2434]">
                        {user?.name ?? 'CMS User'}
                      </p>

                      <p className="mt-1 truncate text-xs text-[#64748B]">
                        {user?.role.label ?? user?.role.name ?? 'CMS User'}
                      </p>
                    </div>
                  </div>

                  {/* Menu */}
                  <div className="py-1.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileOpen(false);
                      }}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#1C2434]"
                    >
                      <User size={16} strokeWidth={1.8} />
                      <span>Profile</span>
                    </button>
                  </div>

                  {/* Logout */}
                  <div className="border-t border-[#E2E8F0] py-1.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => void logout()}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-[#EF4444] transition-colors hover:bg-[#EF4444]/5"
                    >
                      <LogOut size={16} strokeWidth={1.8} />
                      <span>Log Out</span>
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto bg-[#F1F5F9]">{children}</div>
      </main>

      <WhatsNewModal open={whatsNewOpen} onClose={closeWhatsNew} />
    </div>
  );
}
