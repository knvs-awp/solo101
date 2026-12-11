import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  Clock,
  MapPin,
  Search,
  Trophy,
  Users,
  Dumbbell,
  UserRound,
} from 'lucide-react';

import {
  upcomingSessions,
  suggestedPartners,
} from './homeData';
import { cn } from '@/lib/utils';
import { buttonVariants } from '@/components/ui/button';

export default function HomePage() {
  return (
    <div className="space-y-8">

      {/* Welcome section */}
      <section className="rounded-2xl bg-primary p-6 text-primary-foreground sm:p-8">
        <div className="max-w-2xl space-y-3">
          <p className="text-sm font-medium opacity-80">
            YOUR SPORTS COMMUNITY
          </p>

          <h2 className="text-2xl font-bold sm:text-3xl">
            Welcome back!
          </h2>

          <p className="text-sm opacity-90 sm:text-base">
            Find your next sports partner, organize a session,
            and keep working towards your goals.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/matches"
              className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'h-10 px-4 font-semibold text-foreground')}
            >
              <Search className="h-4 w-4" />
              Find Partners
            </Link>

            <Link
              to="/events"
              className={cn(
                buttonVariants({ variant: 'ghost', size: 'lg' }),
                'h-10 border-primary-foreground/30 px-4 font-semibold hover:bg-primary-foreground/10 hover:text-primary-foreground',
              )}
            >
              <CalendarDays className="h-4 w-4" />
              Browse Sessions
            </Link>
          </div>
        </div>
      </section>

      {/* Quick actions */}
        <section className="space-y-4">
        <div>
            <h2 className="text-lg font-semibold">Quick Actions</h2>
            <p className="text-sm text-muted-foreground">
            Manage your profile and explore your community.
            </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Link
            to="/profile"
            className="flex items-center gap-4 rounded-xl border bg-card p-5 transition-colors hover:bg-accent"
            >
            <div className="rounded-lg bg-primary/10 p-3 text-primary">
                <UserRound className="h-6 w-6" />
            </div>

            <div className="flex-1">
                <h3 className="font-semibold">My Profile</h3>
                <p className="text-sm text-muted-foreground">
                View and update your personal information.
                </p>
            </div>

            <ArrowRight className="h-5 w-5 text-muted-foreground" />
            </Link>

            <Link
            to="/friends"
            className="flex items-center gap-4 rounded-xl border bg-card p-5 transition-colors hover:bg-accent"
            >
            <div className="rounded-lg bg-primary/10 p-3 text-primary">
                <Users className="h-6 w-6" />
            </div>

            <div className="flex-1">
                <h3 className="font-semibold">Friends</h3>
                <p className="text-sm text-muted-foreground">
                Connect with your sports community.
                </p>
            </div>

            <ArrowRight className="h-5 w-5 text-muted-foreground" />
            </Link>

            <Link
            to="/gyms"
            className="flex items-center gap-4 rounded-xl border bg-card p-5 transition-colors hover:bg-accent"
            >
            <div className="rounded-lg bg-primary/10 p-3 text-primary">
                <Dumbbell className="h-6 w-6" />
            </div>

            <div className="flex-1">
                <h3 className="font-semibold">Explore Gyms</h3>
                <p className="text-sm text-muted-foreground">
                Discover places to stay active.
                </p>
            </div>

            <ArrowRight className="h-5 w-5 text-muted-foreground" />
            </Link>
        </div>
        </section>

      {/* Achievements summary */}
      <section className="flex flex-col gap-4 rounded-xl border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="rounded-xl bg-yellow-500/10 p-3 text-yellow-600">
            <Trophy className="h-7 w-7" />
          </div>

          <div>
            <h2 className="font-semibold">Keep up your progress!</h2>
            <p className="text-sm text-muted-foreground">
              Participate in sessions and earn points and achievements.
            </p>
          </div>
        </div>

        <Link
          to="/achievements"
          className="flex shrink-0 items-center gap-2 text-sm font-medium text-primary hover:underline"
        >
          View Achievements
          <ArrowRight className="h-4 w-4" />
        </Link>
      </section>

    </div>
  );
}