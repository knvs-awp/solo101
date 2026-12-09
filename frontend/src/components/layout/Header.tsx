
import { Link, useLocation } from 'react-router-dom';
import { Bell, Menu, UserRound } from 'lucide-react';

interface HeaderProps {
  onMenuClick: () => void;
}

const pageTitles: Record<string, string> = {
  '/': 'Home',
  '/matches': 'Find Partners',
  '/events': 'Sessions',
  '/friends': 'Friends',
  '/achievements': 'Achievements',
  '/gyms': 'Gyms',
  '/profile': 'My Profile',
};

export default function Header({ onMenuClick }: HeaderProps) {
  const location = useLocation();

  const pageTitle =
    pageTitles[location.pathname] ?? 'Sports Hub';

  return (
    <header className="flex h-16 items-center justify-between border-b bg-card px-4 sm:px-6">
      {/* Left side */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="rounded-md p-2 hover:bg-accent lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>

        <h1 className="text-lg font-semibold sm:text-xl">
          {pageTitle}
        </h1>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-3">
        <button
          className="relative rounded-full p-2 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
          aria-label="Notifications"
          title="Notifications"
        >
          <Bell className="h-5 w-5" />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />
        </button>

        <Link
          to="/profile"
          className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-accent"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary">
            <UserRound className="h-4 w-4" />
          </div>

          <span className="hidden text-sm font-medium sm:inline">
            My Account
          </span>
        </Link>
      </div>
    </header>
  );
}
