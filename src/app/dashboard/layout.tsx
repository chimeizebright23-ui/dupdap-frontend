'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  CreditCard,
  Banknote,
  Settings,
  LogOut,
  Webhook,
  BarChart3,
  Menu,
  X,
  Shield,
  PlayCircle,
  Plus,
  Link2,
  Receipt,
  ChevronDown,
} from 'lucide-react';
import { useAuthStore } from '@/lib/store';
import { isAdmin } from '@/lib/auth';
import { isNavItemActive } from '@/lib/nav-active';
import { cn } from '@/lib/utils';
import { DashboardBreadcrumb } from '@/components/DashboardBreadcrumb';
import { SandboxModeBanner } from '@/components/SandboxModeBanner';
import { ThemeToggle } from '@/components/ThemeToggle';
import WhatsNewBanner from '@/components/WhatsNewBanner';
import { useLocale } from '@/lib/locale';
import { useAdminGuard, useAdminRedirect } from '@/lib/useAdminGuard';
import { useFocusTrap } from '@/lib/useFocusTrap';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';

declare global {
  interface Window {
    /**
     * Set by dashboard forms that have unsaved changes, so the layout can guard
     * browser-level navigation (reload, tab close, external link) (#349).
     */
    __dashboardHasUnsavedChanges?: boolean;
  }
}

const UNSAVED_CHANGES_MESSAGE =
  'You have unsaved changes. Are you sure you want to leave this page?';

// Merchant onboarding walkthrough (#582). The video covers registration
// through first payment; the transcript keeps it accessible.
const ONBOARDING_VIDEO_URL =
  'https://www.youtube.com/playlist?list=PLdupdup-onboarding';
const ONBOARDING_VIDEO_EMBED_URL =
  'https://www.youtube.com/embed/videoseries?list=PLdupdup-onboarding';
const ONBOARDING_TRANSCRIPT = [
  'Welcome to DupDub. In this walkthrough we take you from registration to your first payment.',
  'Step 1: Create your merchant account and verify your business details.',
  'Step 2: Connect your settlement bank account in Settings.',
  'Step 3: Create an API key and configure your webhook endpoint.',
  'Step 4: Send a test payment from the Payments page and confirm it appears in your dashboard.',
  'That is it — you are ready to accept live payments.',
];

function LoadingState() {
  return (
    <div
      role="status"
      className="min-h-screen flex items-center justify-center bg-gray-50"
      aria-busy="true"
      aria-label="Loading"
    >
      <div className="w-8 h-8 rounded-full border-4 border-brand-200 border-t-brand-600 animate-spin" />
    </div>
  );
}

/**
 * Merchant avatar shown in the dashboard nav (#553). Falls back to the first
 * letter of the business name when no avatar has been uploaded.
 */
function MerchantAvatar({
  avatarUrl,
  name,
  size = 'md',
}: {
  avatarUrl?: string | null;
  name?: string | null;
  size?: 'sm' | 'md';
}) {
  const dimension = size === 'sm' ? 'w-8 h-8 text-sm' : 'w-10 h-10 text-base';
  const initial = (name?.trim()?.[0] ?? '?').toUpperCase();
  if (avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarUrl}
        alt={name ? `${name} logo` : 'Merchant logo'}
        className={cn(
          dimension,
          'rounded-full object-cover border border-gray-200 dark:border-gray-700'
        )}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        dimension,
        'rounded-full flex items-center justify-center font-semibold bg-brand-100 text-brand-700 dark:bg-brand-900 dark:text-brand-200'
      )}
    >
      {initial}
    </span>
  );
}

/**
 * Quick-action dropdown in the dashboard header (#1004). Exposes the most
 * common merchant tasks without requiring full navigation. Keyboard
 * accessible: Enter/Space opens, ArrowUp/ArrowDown move between items,
 * Escape closes and returns focus to the trigger.
 */
function QuickActionsMenu() {
  const router = useRouter();
  const { copy } = useCopyToClipboard();
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const actions = [
    {
      label: 'Create payment',
      icon: Plus,
      onSelect: () => router.push('/dashboard/payments/new'),
    },
    {
      label: 'Copy payment link',
      icon: Link2,
      onSelect: () => {
        const link = `${window.location.origin}/pay`;
        void copy(link);
      },
    },
    {
      label: 'View latest settlement',
      icon: Receipt,
      onSelect: () => router.push('/dashboard/settlements'),
    },
  ];

  useEffect(() => {
    if (!open) return;
    itemRefs.current[activeIndex]?.focus();
  }, [open, activeIndex]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        menuRef.current?.contains(event.target as Node) ||
        triggerRef.current?.contains(event.target as Node)
      ) {
        return;
      }
      setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [open]);

  const closeAndFocusTrigger = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setActiveIndex(0);
      setOpen(true);
    }
  };

  const handleMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeAndFocusTrigger();
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((i) => (i + 1) % actions.length);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((i) => (i - 1 + actions.length) % actions.length);
      return;
    }
    if (event.key === 'Home') {
      event.preventDefault();
      setActiveIndex(0);
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      setActiveIndex(actions.length - 1);
    }
  };

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Quick actions"
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
        className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
      >
        Quick actions
        <ChevronDown className="w-4 h-4" aria-hidden="true" />
      </button>
      {open && (
        <div
          ref={menuRef}
          role="menu"
          aria-label="Quick actions"
          onKeyDown={handleMenuKeyDown}
          className="absolute right-0 mt-2 w-56 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-lg py-1 z-50"
        >
          {actions.map((action, index) => {
            const Icon = action.icon;
            return (
              <button
                key={action.label}
                ref={(el) => {
                  itemRefs.current[index] = el;
                }}
                type="button"
                role="menuitem"
                tabIndex={-1}
                onClick={() => {
                  action.onSelect();
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 focus:bg-gray-100 dark:focus:bg-gray-800 focus:outline-none"
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                {action.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { merchant, logout, hasHydrated } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const { t } = useLocale();
  const [tutorialOpen, setTutorialOpen] = useState(false);

  // The admin authorization gate is shared with the admin layout so the
  // decision is made during render, not only by a redirect effect (#357).
  const adminStatus = useAdminGuard();
  useAdminRedirect(adminStatus);
  // The off-canvas mobile drawer is a modal surface: it reuses the shared
  // focus-trap so focus moves into the drawer on open, Tab cycles inside it,
  // and focus returns to the hamburger button on close (#356).
  const drawerRef = useFocusTrap<HTMLElement>(mobileNavOpen);
  const tutorialRef = useFocusTrap<HTMLDivElement>(tutorialOpen);

  // Escape closes the mobile drawer while it is open (#787).
  useEffect(() => {
    if (!mobileNavOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMobileNavOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileNavOpen]);

  // Nav items are derived inside the component so labels can be translated.
  const navItems = [
    {
      href: '/dashboard',
      label: t('nav.overview'),
      icon: LayoutDashboard,
      exact: true,
    },
    { href: '/dashboard/payments', label: t('nav.payments'), icon: CreditCard },
    {
      href: '/dashboard/settlements',
      label: t('nav.settlements'),
      icon: Banknote,
    },
    {
      href: '/dashboard/analytics',
      label: t('nav.analytics'),
      icon: BarChart3,
    },
    { href: '/dashboard/webhooks', label: t('nav.webhooks'), icon: Webhook },
    { href: '/dashboard/settings', label: t('nav.settings'), icon: Settings },
    {
      href: '/dashboard/admin/settlements',
      label: t('nav.adminSettlements'),
      icon: Shield,
      adminOnly: true,
    },
  ];

  useEffect(() => {
    if (!hasHydrated) return;
    if (!merchant) {
      const next = pathname ? `?next=${encodeURIComponent(pathname)}` : '';
      // push (not replace) keeps the dashboard entry in history so a back
      // navigation lands on the page the user came from (#490).
      router.push(`/auth/login${next}`);
    }
  }, [hasHydrated, merchant, router, pathname]);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  // Escape closes the mobile drawer, matching Modal.tsx / ConfirmDialog.tsx.
  useEffect(() => {
    if (!mobileNavOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMobileNavOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileNavOpen]);

  // Escape closes the tutorial modal.
  useEffect(() => {
    if (!tutorialOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setTutorialOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [tutorialOpen]);

  // Prevent the page behind the drawer from scrolling while it is open.
  useEffect(() => {
    if (!mobileNavOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileNavOpen]);

  // Warn before browser-level navigation (reload, tab close, external link)
  // while a form inside the dashboard has unsaved changes.
  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!window.__dashboardHasUnsavedChanges) return;
      event.preventDefault();
      event.returnValue = UNSAVED_CHANGES_MESSAGE;
      return UNSAVED_CHANGES_MESSAGE;
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  // Show a neutral loading state while Zustand rehydrates from localStorage.
  // This prevents both the blank-page flash and the premature r