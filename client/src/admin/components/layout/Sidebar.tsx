import { PanelLeftClose, PanelLeftOpen, SquareChartGantt } from 'lucide-react';
import { useState } from 'react';

import { APP_VERSION } from '@/admin/features/whats-new/whatsNewData';
import { SidebarMenu } from './SidebarMenu';

type SidebarProps = {
  /** Opens the "What's new" notes for this version. */
  onVersionClick?: () => void;
};

export default function Sidebar({ onVersionClick }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={[
        'sticky top-0 z-50 flex h-screen shrink-0 flex-col',
        'border-r border-[#333A48] bg-[#1C2434]',
        'transition-[width] duration-200 ease-in-out',
        collapsed ? 'w-16' : 'w-56',
      ].join(' ')}
      aria-label="Admin sidebar"
    >
      {/* Branding */}
      <div
        className={[
          'flex h-16 shrink-0 items-center gap-3 overflow-hidden',
          collapsed ? 'justify-center px-2' : 'px-4',
        ].join(' ')}
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-white">
          <SquareChartGantt size={24} strokeWidth={2} />
        </div>

        {!collapsed && (
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-none text-white">CMS MWS</p>
            <p className="mt-1 truncate text-xs leading-none text-[#AEB7C4]">Website Content CMS</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="relative z-10 min-h-0 flex-1">
        <SidebarMenu collapsed={collapsed} />

        {/* Collapse toggle */}
        <button
          type="button"
          className={[
            'absolute right-0 top-1/2 z-50',
            'grid h-7 w-7 -translate-y-1/2 translate-x-1/2',
            'place-items-center rounded-full',
            'bg-[#1C2434] text-[#AEB7C4]',
            'transition-colors hover:bg-[#333A48] hover:text-white',
            'focus-visible:outline-2 focus-visible:outline-offset-2',
            'focus-visible:outline-white',
          ].join(' ')}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          onClick={() => setCollapsed((current) => !current)}
        >
          {collapsed ? (
            <PanelLeftOpen size={15} strokeWidth={1.8} />
          ) : (
            <PanelLeftClose size={15} strokeWidth={1.8} />
          )}
        </button>
      </div>

      {/* App Version: opens What's new */}
      <button
        type="button"
        onClick={onVersionClick}
        title={`CMS MWS ${APP_VERSION} · What's new`}
        aria-label={`Version ${APP_VERSION}, see what's new`}
        className={[
          'shrink-0 border-t border-[#333A48] text-left transition-colors hover:bg-[#252F40]',
          'focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white',
          collapsed ? 'flex justify-center px-2 py-4' : 'px-4 py-4',
        ].join(' ')}
      >
        {collapsed ? (
          <span className="text-[10px] font-medium tracking-wide text-[#AEB7C4]">
            {APP_VERSION.replace('V', '')}
          </span>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-[#AEB7C4]">Version</span>
            <span className="rounded border border-[#414B5C] bg-[#252F40] px-2 py-1 text-[10px] font-semibold tracking-wide text-[#C7CFD9]">
              {APP_VERSION}
            </span>
          </div>
        )}
      </button>
    </aside>
  );
}
