import { Fragment, useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import clsx from 'clsx';
import {
  Bars3Icon,
  ChevronRightIcon,
  UserCircleIcon,
  Cog6ToothIcon,
  ArrowRightOnRectangleIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '@/hooks/useAuth';

interface NavbarProps {
  onMenuToggle: () => void;
}

const breadcrumbMap: Record<string, string> = {
  '/': 'Dashboard',
  '/containers': 'Containers',
  '/settings': 'Settings',
  '/login': 'Login',
  '/register': 'Register',
};

export default function Navbar({ onMenuToggle }: NavbarProps) {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getBreadcrumbs = () => {
    const segments = router.pathname.split('/').filter(Boolean);
    const crumbs: { label: string; href: string }[] = [];

    if (segments.length === 0) {
      return [{ label: 'Dashboard', href: '/' }];
    }

    let path = '';
    for (const segment of segments) {
      path += `/${segment}`;

      if (segment.startsWith('[')) {
        const param = router.query[segment.slice(1, -1)] as string;
        crumbs.push({ label: param || segment, href: path });
      } else {
        crumbs.push({
          label: breadcrumbMap[path] || segment.charAt(0).toUpperCase() + segment.slice(1),
          href: path,
        });
      }
    }

    return crumbs;
  };

  const breadcrumbs = getBreadcrumbs();

  const handleLogout = () => {
    logout();
    setDropdownOpen(false);
    router.push('/login');
  };

  return (
    <header className="sticky top-0 z-10 bg-white/80 dark:bg-surface-900/80 backdrop-blur-lg border-b border-surface-200 dark:border-surface-700">
      <div className="flex items-center justify-between h-16 px-4 lg:px-6">
        <div className="flex items-center gap-3">
          <button
            onClick={onMenuToggle}
            className="p-2 rounded-lg text-surface-500 hover:text-surface-700 hover:bg-surface-100 dark:text-surface-400 dark:hover:text-surface-200 dark:hover:bg-surface-800 lg:hidden"
            aria-label="Toggle menu"
          >
            <Bars3Icon className="w-5 h-5" />
          </button>

          <nav className="flex items-center gap-1.5 text-sm" aria-label="Breadcrumb">
            {breadcrumbs.map((crumb, idx) => (
              <Fragment key={crumb.href}>
                {idx > 0 && (
                  <ChevronRightIcon className="w-4 h-4 text-surface-400 flex-shrink-0" />
                )}
                <Link
                  href={crumb.href}
                  className={clsx(
                    'truncate max-w-[160px]',
                    idx === breadcrumbs.length - 1
                      ? 'text-surface-900 dark:text-surface-100 font-semibold'
                      : 'text-surface-500 dark:text-surface-400 hover:text-surface-700 dark:hover:text-surface-200'
                  )}
                >
                  {crumb.label}
                </Link>
              </Fragment>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {user && (
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
                aria-label="User menu"
                aria-expanded={dropdownOpen}
              >
                <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-primary-600 dark:text-primary-400 font-semibold text-sm overflow-hidden">
                  {user.avatar ? (
                    <img src={user.avatar} alt={user.username} className="w-full h-full object-cover" />
                  ) : (
                    user.username.charAt(0).toUpperCase()
                  )}
                </div>
                <span className="hidden sm:block text-sm font-medium text-surface-700 dark:text-surface-300">
                  {user.username}
                </span>
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-surface-800 rounded-xl shadow-lg border border-surface-200 dark:border-surface-700 py-1 animate-fade-in">
                  <div className="px-4 py-2.5 border-b border-surface-200 dark:border-surface-700">
                    <p className="text-sm font-medium text-surface-900 dark:text-surface-100">
                      {user.username}
                    </p>
                    <p className="text-xs text-surface-500 dark:text-surface-400 truncate">
                      {user.email}
                    </p>
                  </div>

                  <Link
                    href="/settings"
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-surface-700 dark:text-surface-300 hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors"
                  >
                    <Cog6ToothIcon className="w-4.5 h-4.5" />
                    Settings
                  </Link>

                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                  >
                    <ArrowRightOnRectangleIcon className="w-4.5 h-4.5" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
