import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CalendarDays,
  Check,
  Clock,
  LoaderCircle,
  Mail,
  Search,
  Trophy,
  UserPlus,
  Users,
  Dumbbell,
  UserRound,
  X,
} from 'lucide-react';

import type { activity_type, profile_summary } from '@solo101/contracts';
import { api_error, useApi } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';

interface UpcomingEvent {
  sessionId: string;
  sessionName: string;
  activityType: activity_type;
  startsAt: string;
  sportName: string;
}

interface Invitation {
  invitationId: string;
  sessionId: string;
  sessionName: string;
  startsAt: string;
}

interface HomeData {
  profile: profile_summary;
  upcomingEvents: UpcomingEvent[];
  invitations: Invitation[];
  pendingFriendRequests: number;
  badgeCount: number;
}

const activityLabels: Record<activity_type, string> = {
  training: 'Training',
  'friendly game': 'Friendly game',
  sparring: 'Sparring',
};

function formatDate(startsAt: string): string {
  return new Date(startsAt).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

function formatTime(startsAt: string): string {
  return new Date(startsAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export default function HomePage() {
  const api = useApi();
  const [home, setHome] = useState<HomeData | null>(null);
  const [hasProfile, setHasProfile] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busyInvitationId, setBusyInvitationId] = useState<string | null>(null);

  const loadHome = useCallback(() => api<HomeData>('/home').then(setHome), [api]);

  // a 404 means the player has not created a profile yet
  useEffect(() => {
    loadHome()
      .catch((cause: unknown) => {
        if (cause instanceof api_error && cause.status === 404) {
          setHasProfile(false);
        } else {
          setLoadError('Could not load your dashboard. Please try again later.');
        }
      })
      .finally(() => setIsLoading(false));
  }, [loadHome]);

  // reloading moves an accepted invitation into the upcoming sessions
  async function answerInvitation(invitation: Invitation, accept: boolean) {
    setBusyInvitationId(invitation.invitationId);
    setActionError('');
    try {
      await api(`/events-invitations/${encodeURIComponent(invitation.invitationId)}`, {
        method: 'PUT',
        body: JSON.stringify({ status: accept ? 'accepted' : 'declined' }),
      });
      await loadHome();
    } catch (cause) {
      setActionError(cause instanceof api_error
        ? `Could not answer the invitation: ${cause.message}.`
        : 'Could not answer the invitation.');
    } finally {
      setBusyInvitationId(null);
    }
  }

  return (
    <div className="space-y-8">

      {/* Welcome section */}
      <section className="rounded-2xl bg-primary p-6 text-primary-foreground sm:p-8">
        <div className="max-w-2xl space-y-3">
          <p className="text-sm font-medium opacity-80">
            YOUR SPORTS COMMUNITY
          </p>

          <h2 className="text-2xl font-bold sm:text-3xl">
            {home
              ? `Welcome back, ${home.profile.display_name}!`
              : hasProfile ? 'Welcome back!' : 'Welcome to Sports Hub!'}
          </h2>

          <p className="text-sm opacity-90 sm:text-base">
            {hasProfile
              ? 'Find your next sports partner, organize a session, and keep working towards your goals.'
              : 'Create your profile and add the sports you play to start meeting partners.'}
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to={hasProfile ? '/matches' : '/profile'}
              className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'h-10 px-4 font-semibold text-foreground')}
            >
              {hasProfile ? <Search className="h-4 w-4" /> : <UserRound className="h-4 w-4" />}
              {hasProfile ? 'Find Partners' : 'Create Profile'}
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

      {/* the banner shows right away and the dashboard fills in below it */}
      {isLoading && (
        <div className="flex items-center justify-center py-10">
          <LoaderCircle className="h-6 w-6 animate-spin text-primary" />
          <span className="ml-3 text-muted-foreground">Loading your dashboard...</span>
        </div>
      )}

      {loadError && (
        <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          {loadError}
        </p>
      )}

      {home && (
        <>
          {/* Stats */}
          <section className="grid gap-4 sm:grid-cols-3">
            <StatCard to="/achievements" label="Points" value={home.profile.points} icon={<Trophy className="h-5 w-5" />} />
            <StatCard to="/achievements" label="Badges" value={home.badgeCount} icon={<Award className="h-5 w-5" />} />
            <StatCard
              to="/friends"
              label="Friend Requests"
              value={home.pendingFriendRequests}
              icon={<UserPlus className="h-5 w-5" />}
            />
          </section>

          {actionError && (
            <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
              {actionError}
            </p>
          )}

          {/* Invitations */}
          {home.invitations.length > 0 && (
            <section className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold">Session Invitations</h2>
                <p className="text-sm text-muted-foreground">
                  Other players invited you to join these sessions.
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {home.invitations.map((invitation) => {
                  const isBusy = busyInvitationId === invitation.invitationId;
                  return (
                    <article key={invitation.invitationId} className="flex flex-col gap-4 rounded-xl border bg-card p-5">
                      <div className="flex items-start gap-3">
                        <div className="rounded-lg bg-primary/10 p-2.5 text-primary">
                          <Mail className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-semibold">{invitation.sessionName}</h3>
                          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                            <Clock className="h-4 w-4" />
                            {formatDate(invitation.startsAt)} at {formatTime(invitation.startsAt)}
                          </p>
                        </div>
                      </div>

                      <div className="flex gap-2 border-t pt-4">
                        <Button
                          size="lg"
                          className="flex-1"
                          disabled={isBusy}
                          onClick={() => void answerInvitation(invitation, true)}
                        >
                          <Check className="h-4 w-4" />
                          Accept
                        </Button>
                        <Button
                          variant="outline"
                          size="lg"
                          className="flex-1"
                          disabled={isBusy}
                          onClick={() => void answerInvitation(invitation, false)}
                        >
                          <X className="h-4 w-4" />
                          Decline
                        </Button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* Upcoming sessions */}
          <section className="space-y-4">
            <div className="flex items-end justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">Your Upcoming Sessions</h2>
                <p className="text-sm text-muted-foreground">
                  Sessions you are hosting or have joined.
                </p>
              </div>

              <Link to="/events" className="flex shrink-0 items-center gap-1 text-sm font-medium text-primary hover:underline">
                All sessions
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {home.upcomingEvents.length > 0 ? (
              <div className="divide-y rounded-xl border bg-card">
                {home.upcomingEvents.map((event) => (
                  <div key={event.sessionId} className="flex flex-wrap items-center gap-4 p-4">
                    <div className="w-16 shrink-0 rounded-lg bg-primary/10 p-2 text-center text-primary">
                      <p className="text-xs font-medium uppercase">
                        {new Date(event.startsAt).toLocaleDateString(undefined, { month: 'short' })}
                      </p>
                      <p className="text-xl font-bold">{new Date(event.startsAt).getDate()}</p>
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold">{event.sessionName}</h3>
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        {formatDate(event.startsAt)} at {formatTime(event.startsAt)}
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <Badge variant="secondary">{event.sportName}</Badge>
                      <Badge variant="outline">{activityLabels[event.activityType]}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border bg-card px-6 py-10 text-center">
                <CalendarDays className="mx-auto h-10 w-10 text-muted-foreground" />
                <h3 className="mt-4 font-semibold">No upcoming sessions</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  Join a session or create your own to get playing.
                </p>
                <Link
                  to="/events"
                  className={cn(buttonVariants({ size: 'lg' }), 'mt-4 px-4')}
                >
                  Browse Sessions
                </Link>
              </div>
            )}
          </section>
        </>
      )}

      {/* Quick actions */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Quick Actions</h2>
          <p className="text-sm text-muted-foreground">
            Manage your profile and explore your community.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <QuickAction
            to="/profile"
            icon={<UserRound className="h-6 w-6" />}
            title="My Profile"
            description="View and update your personal information."
          />
          <QuickAction
            to="/friends"
            icon={<Users className="h-6 w-6" />}
            title="Friends"
            description="Connect with your sports community."
          />
          <QuickAction
            to="/gyms"
            icon={<Dumbbell className="h-6 w-6" />}
            title="Explore Gyms"
            description="Discover places to stay active."
          />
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

function StatCard({ to, label, value, icon }: { to: string; label: string; value: number; icon: ReactNode }) {
  return (
    <Link to={to} className="rounded-xl border bg-card p-4 transition-colors hover:bg-accent">
      <div className="flex items-center justify-between text-muted-foreground">
        <p className="text-sm">{label}</p>
        {icon}
      </div>
      <p className="mt-2 text-2xl font-bold">{value}</p>
    </Link>
  );
}

function QuickAction({ to, icon, title, description }: {
  to: string;
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Link
      to={to}
      className="flex items-center gap-4 rounded-xl border bg-card p-5 transition-colors hover:bg-accent"
    >
      <div className="rounded-lg bg-primary/10 p-3 text-primary">
        {icon}
      </div>

      <div className="flex-1">
        <h3 className="font-semibold">{title}</h3>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>

      <ArrowRight className="h-5 w-5 text-muted-foreground" />
    </Link>
  );
}
