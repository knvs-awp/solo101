import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Users,
  Search,
  MapPin,
  Check,
  X,
  Clock,
  LoaderCircle,
  Trophy,
  UserPlus,
} from 'lucide-react';

import type { profile_summary } from '@solo101/contracts';
import { api_error, useApi } from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type FriendsTab = 'friends' | 'incoming' | 'sent' | 'players';

interface FriendRequest {
  friendListId: string;
  profile: profile_summary;
}

function matchesSearch(profile: profile_summary, search: string): boolean {
  return [profile.display_name, profile.bio, profile.city, profile.region, profile.country_code]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
    .includes(search);
}

export default function FriendsPage() {
  const api = useApi();
  const [searchParams] = useSearchParams();
  const [players, setPlayers] = useState<profile_summary[]>([]);
  const [friends, setFriends] = useState<profile_summary[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<FriendRequest[]>([]);
  const [sentRequests, setSentRequests] = useState<FriendRequest[]>([]);
  const [hasProfile, setHasProfile] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [activeTab, setActiveTab] = useState<FriendsTab>(searchParams.get('tab') === 'players' ? 'players' : 'friends');
  const [searchQuery, setSearchQuery] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const [busyRequestId, setBusyRequestId] = useState<string | null>(null);

  // every friends route answers 404 until the player creates a profile
  useEffect(() => {
    Promise.all([
      api<profile_summary[]>('/friends'),
      api<FriendRequest[]>('/friend-requests'),
      api<FriendRequest[]>('/friend-requests/sent'),
      api<profile_summary[]>('/users'),
    ])
      .then(([friendList, incoming, sent, playerList]) => {
        setFriends(friendList);
        setIncomingRequests(incoming);
        setSentRequests(sent);
        setPlayers(playerList);
      })
      .catch((cause: unknown) => {
        if (cause instanceof api_error && cause.status === 404) {
          setHasProfile(false);
        } else {
          setLoadError('Could not load your friends. Please try again later.');
        }
      })
      .finally(() => setIsLoading(false));
  }, [api]);

  const search = searchQuery.toLowerCase().trim();
  const filteredPlayers = players.filter((player) => matchesSearch(player, search));
  const playerStatus = new Map<string, string>();
  friends.forEach((friend) => playerStatus.set(friend.id, 'Already friends'));
  incomingRequests.forEach(({ profile }) => playerStatus.set(profile.id, 'Request in your inbox'));
  sentRequests.forEach(({ profile }) => playerStatus.set(profile.id, 'Request sent'));

  const filteredFriends = useMemo(
    () => friends.filter((friend) => matchesSearch(friend, search)),
    [friends, search],
  );

  const filteredIncomingRequests = useMemo(
    () => incomingRequests.filter((request) => matchesSearch(request.profile, search)),
    [incomingRequests, search],
  );

  const filteredSentRequests = useMemo(
    () => sentRequests.filter((request) => matchesSearch(request.profile, search)),
    [sentRequests, search],
  );

  async function sendRequest(profile: profile_summary) {
    setBusyRequestId(profile.id);
    setActionError('');
    setSuccessMessage('');
    try {
      const { friendListId } = await api<{ friendListId: string }>('/friend-requests', {
        method: 'POST',
        body: JSON.stringify({ friendId: profile.id }),
      });
      setSentRequests((current) => [...current, { friendListId, profile }]);
      setSuccessMessage(`Request sent to ${profile.display_name}.`);
    } catch (cause) {
      setActionError(cause instanceof api_error ? cause.message : 'Could not send the request.');
    } finally {
      setBusyRequestId(null);
    }
  }

  async function answerRequest(request: FriendRequest, accept: boolean) {
    setBusyRequestId(request.friendListId);
    setActionError('');
    setSuccessMessage('');
    try {
      await api(`/friend-requests/${encodeURIComponent(request.friendListId)}`, {
        method: 'PUT',
        body: JSON.stringify({ status: accept ? 'accepted' : 'declined' }),
      });
      setIncomingRequests((current) =>
        current.filter((item) => item.friendListId !== request.friendListId),
      );
      if (accept) {
        setFriends((current) => [...current, request.profile]);
      }
      setSuccessMessage(accept
        ? `You are now friends with ${request.profile.display_name}.`
        : 'Friend request declined.');
    } catch (cause) {
      setActionError(cause instanceof api_error
        ? `Could not answer the request: ${cause.message}.`
        : 'Could not answer the request.');
    } finally {
      setBusyRequestId(null);
    }
  }

  function changeTab(tab: FriendsTab) {
    setActiveTab(tab);
    setSearchQuery('');
    setSuccessMessage('');
    setActionError('');
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoaderCircle className="h-6 w-6 animate-spin text-primary" />
        <span className="ml-3 text-muted-foreground">Loading friends...</span>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="rounded-xl border bg-card p-8 text-center">
        <p className="font-medium">Unable to load friends</p>
        <p className="mt-2 text-sm text-muted-foreground">{loadError}</p>
      </div>
    );
  }

  if (!hasProfile) {
    return (
      <div className="rounded-xl border bg-card px-6 py-12 text-center">
        <Users className="mx-auto h-10 w-10 text-muted-foreground" />
        <h3 className="mt-4 font-semibold">Create your profile first</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          Other players need a profile to find and add you.
        </p>
        <Button size="lg" className="mt-4 px-4" nativeButton={false} render={<Link to="/profile" />}>
          Go to My Profile
        </Button>
      </div>
    );
  }

  const tabs: { id: FriendsTab; label: string; count: number }[] = [
    { id: 'friends', label: 'My Friends', count: friends.length },
    { id: 'players', label: 'Find Players', count: players.length },
    {
      id: 'incoming',
      label: 'Incoming Requests',
      count: incomingRequests.length,
    },
    { id: 'sent', label: 'Sent Requests', count: sentRequests.length },
  ];

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <section>
        <h2 className="text-2xl font-bold">Friends</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Connect with other players and manage your friend requests.
        </p>
      </section>

      {/* Summary cards */}
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">My Friends</p>
            <Users className="h-5 w-5 text-muted-foreground" />
          </div>
          <p className="mt-2 text-2xl font-bold">{friends.length}</p>
        </div>

        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Incoming Requests</p>
            <UserPlus className="h-5 w-5 text-muted-foreground" />
          </div>
          <p className="mt-2 text-2xl font-bold">
            {incomingRequests.length}
          </p>
        </div>

        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">Sent Requests</p>
            <Clock className="h-5 w-5 text-muted-foreground" />
          </div>
          <p className="mt-2 text-2xl font-bold">{sentRequests.length}</p>
        </div>
      </section>

      {/* Feedback */}
      {successMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-700 dark:text-green-400"
        >
          <Check className="h-4 w-4 shrink-0" />
          {successMessage}
        </div>
      )}

      {actionError && (
        <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
          {actionError}
        </p>
      )}

      {/* Tabs */}
      <section className="space-y-4">
        <div className="flex flex-wrap gap-2 border-b pb-3">
          {tabs.map((tab) => (
            <Button
              key={tab.id}
              variant={activeTab === tab.id ? 'default' : 'secondary'}
              size="lg"
              onClick={() => changeTab(tab.id)}
              className="px-4"
            >
              {tab.label}
              <span className="opacity-75">{tab.count}</span>
            </Button>
          ))}
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label="Search people"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search by name, bio, or location..."
            className="h-10 bg-background pl-10"
          />
        </div>

        {/* Friends list */}
        {activeTab === 'friends' && (
          filteredFriends.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredFriends.map((friend) => (
                <article
                  key={friend.id}
                  className="flex flex-col gap-4 rounded-xl border bg-card p-5"
                >
                  <PersonDetails profile={friend} />
                </article>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Users className="h-10 w-10" />}
              title="No friends found"
              description={friends.length > 0
                ? 'Try another search.'
                : 'Open Find Players to send a request.'}
            />
          )
        )}

        {activeTab === 'players' && (
          filteredPlayers.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredPlayers.map((player) => {
                const status = playerStatus.get(player.id);
                return (
                  <article key={player.id} className="flex flex-col gap-4 rounded-xl border bg-card p-5">
                    <PersonDetails profile={player} />
                    <div className="mt-auto border-t pt-4">
                      {status ? (
                        <p className="text-sm text-muted-foreground">{status}</p>
                      ) : (
                        <Button
                          variant="outline"
                          disabled={busyRequestId !== null}
                          onClick={() => void sendRequest(player)}
                        >
                          <UserPlus className="h-4 w-4" />
                          {busyRequestId === player.id ? 'Sending...' : 'Send friend request'}
                        </Button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={<Users className="h-10 w-10" />}
              title={players.length ? 'No players match your search' : 'No other players yet'}
              description={players.length ? 'Try another search.' : 'Other players will appear here after they save a profile.'}
            />
          )
        )}

        {/* Incoming requests */}
        {activeTab === 'incoming' && (
          filteredIncomingRequests.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredIncomingRequests.map((request) => {
                return (
                  <article
                    key={request.friendListId}
                    className="flex flex-col gap-4 rounded-xl border bg-card p-5"
                  >
                    <PersonDetails profile={request.profile} />

                    <div className="mt-auto flex flex-wrap gap-2 border-t pt-4">
                      <Button
                        size="lg"
                        disabled={busyRequestId !== null}
                        onClick={() => void answerRequest(request, true)}
                        className="flex-1"
                      >
                        <Check className="h-4 w-4" />
                        Accept
                      </Button>

                      <Button
                        variant="outline"
                        size="lg"
                        disabled={busyRequestId !== null}
                        onClick={() => void answerRequest(request, false)}
                        className="flex-1"
                      >
                        <X className="h-4 w-4" />
                        Decline
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={<UserPlus className="h-10 w-10" />}
              title="No incoming requests"
              description="New friend requests will appear here."
            />
          )
        )}

        {/* Sent requests */}
        {activeTab === 'sent' && (
          filteredSentRequests.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredSentRequests.map((request) => (
                <article
                  key={request.friendListId}
                  className="flex flex-col gap-4 rounded-xl border bg-card p-5"
                >
                  <PersonDetails profile={request.profile} />

                  <div className="mt-auto flex items-center gap-2 border-t pt-4 text-sm text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    Waiting for a reply
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Clock className="h-10 w-10" />}
              title="No sent requests"
              description="Friend requests you send will appear here."
            />
          )
        )}
      </section>
    </div>
  );
}

function PersonDetails({ profile }: { profile: profile_summary }) {
  const initials = profile.display_name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const location = [profile.city, profile.region, profile.country_code].filter(Boolean).join(', ');

  return (
    <>
      <div className="flex items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
          {initials}
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold">{profile.display_name}</h3>
          <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="h-3.5 w-3.5" />
            {location || 'Location not provided'}
          </p>
        </div>

        <Badge variant="outline">
          <Trophy />
          {profile.points} pts
        </Badge>
      </div>

      <p className="text-sm text-muted-foreground">{profile.bio || 'No bio yet.'}</p>
    </>
  );
}

function EmptyState({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border bg-card px-6 py-12 text-center">
      <div className="mx-auto flex justify-center text-muted-foreground">
        {icon}
      </div>
      <h3 className="mt-4 font-semibold">{title}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
