
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, UserRound, LogOut } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { Button } from '@/components/ui/button';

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
  const navigate = useNavigate();
  const { enabled, sign_out } = useAuth();

  const handleSignOut = () => {
    if (enabled) {
      void sign_out();
      return;
    }
    navigate('/login');
  };

  const pageTitle =
    pageTitles[location.pathname] ?? 'Sports Hub';

  return (
    <header className="flex h-16 items-center justify-between border-b bg-card px-4 sm:px-6">
      {/* Left side */}
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={onMenuClick}
          className="lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </Button>

        <h1 className="text-lg font-semibold sm:text-xl">
          {pageTitle}
        </h1>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-3">

        <Button variant="ghost" onClick={handleSignOut} className="text-muted-foreground">
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </Button>
      </div>
    </header>
  );
}
