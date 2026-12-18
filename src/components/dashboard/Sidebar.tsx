import { useRouter } from 'next/router';
import Link from 'next/link';
import { useState } from 'react';

const primaryNavItems = [
  { label: 'Overview', href: '/dashboard', icon: 'grid' },
  { label: 'Payments', href: '/dashboard/payments', icon: 'credit-card' },
  { label: 'Settlements', href: '/dashboard/settlements', icon: 'bank' },
  { label: 'Settings', href: '/dashboard/settings', icon: 'settings' },
];

const secondaryNavItems = [
  { label: 'Customers', href: '/dashboard/customers', icon: 'users' },
  { label: 'Invoices', href: '/dashboard/invoices', icon: 'file-text' },
  { label: 'Reports', href: '/dashboard/reports', icon: 'bar-chart' },
  { label: 'Developers', href: '/dashboard/developers', icon: 'code' },
];

function isActiveRoute(currentPath: string, href: string) {
  if (href === '/dashboard') {
    return currentPath === '/dashboard' || currentPath === '/dashboard/';
  }
  return currentPath === href || currentPath.startsWith(`${href}/`);
}

export default function Sidebar() {
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const currentPath = router.pathname;

  return (
    <>
      <aside className="hidden md:flex md:flex-col md:w-64 md:border-r md:border-gray-200 md:bg-white">
        <nav className="flex-1 space-y-1 p-4">
          {[...primaryNavItems, ...secondaryNavItems].map((item) => {
            const active = isActiveRoute(currentPath, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium ${
                  active
                    ? 'bg-gray-100 text-gray-900'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <span className="h-4 w-4" data-icon={item.icon} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      <div className="md:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="fixed left-4 top-4 z-40 rounded-md border border-gray-200 bg-white p-2 text-gray-600 shadow-sm"
          aria-label="Open navigation menu"
        >
          <span className="h-5 w-5" data-icon="menu" />
        </button>

        {drawerOpen && (
          <div className="fixed inset-0 z-50 flex">
            <div
              className="fixed inset-0 bg-black/40"
              onClick={() => setDrawerOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-10 flex h-full w-64 flex-col bg-white shadow-xl">
              <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
                <span className="text-sm font-semibold text-gray-900">Menu</span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-md p-1 text-gray-500 hover:bg-gray-100"
                  aria-label="Close navigation menu"
                >
                  <span className="h-5 w-5" data-icon="x" />
                </button>
              </div>
              <nav className="flex-1 space-y-1 overflow-y-auto p-4">
                {[...primaryNavItems, ...secondaryNavItems].map((item) => {
                  const active = isActiveRoute(currentPath, item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setDrawerOpen(false)}
                      className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium ${
                        active
                          ? 'bg-gray-100 text-gray-900'
                          : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                      }`}
                    >
                      <span className="h-4 w-4" data-icon={item.icon} />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </aside>
          </div>
        )}

        <nav
          className="fixed inset-x-0 bottom-0 z-40 flex border-t border-gray-200 bg-white pb-[env(safe-area-inset-bottom)]"
          aria-label="Primary navigation"
        >
          {primaryNavItems.map((item) => {
            const active = isActiveRoute(currentPath, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-1 flex-col items-center gap-1 py-2 text-xs font-medium ${
                  active ? 'text-gray-900' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                <span
                  className={`h-5 w-5 ${active ? 'text-gray-900' : 'text-gray-400'}`}
                  data-icon={item.icon}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </>
  );
}
