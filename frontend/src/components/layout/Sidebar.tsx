
import { NavLink } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  Home,
  Users,
  CalendarDays,
  UserRound,
  Trophy,
  MapPin,
  X,
  Dumbbell,
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const mainNavigation = [
  { name: 'Home', path: '/', icon: Home, end: true },
  { name: 'Find Partners', path: '/matches', icon: Users },
  { name: 'Sessions', path: '/events', icon: CalendarDays },
  { name: 'Friends', path: '/friends', icon: UserRound },
  { name: 'Achievements', path: '/achievements', icon: Trophy },
  { name: 'Gyms', path: '/gyms', icon: MapPin },
];

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  return (
    <aside
      className={`
        fixed inset-y-0 left-0 z-40 flex w-64 flex-col
        border-r bg-card transition-transform duration-200
        lg:static lg:translate-x-0
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      `}
    >
      {/* Application branding */}
      <div className="flex h-16 items-center justify-between border-b px-6">
        <div className="flex items-center gap-2">
          <Dumbbell className="h-6 w-6 text-primary"/>
          <span className="text-lg font-bold">Sports Hub</span>
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </Button>
      </div>

      {/* Main navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto p-4">
        <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Main Menu
        </p>

        {mainNavigation.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              {...(item.end !== undefined ? { end: item.end } : {})}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                }`
              }
            >
              <Icon className="h-5 w-5" />
              {item.name}
            </NavLink>
          );
        })}
      </nav>

      {/* Account navigation */}
      <div className="border-t p-4">
        <NavLink
          to="/profile"
          onClick={onClose}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              isActive
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
            }`
          }
        >
          <UserRound className="h-5 w-5" />
          My Profile
        </NavLink>
      </div>
    </aside>
  );
}
