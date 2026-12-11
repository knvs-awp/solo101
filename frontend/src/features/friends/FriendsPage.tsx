
import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Users,
  UserRound,
  Search,
  MapPin,
  Check,
  X,
  Clock,
  UserPlus,
} from 'lucide-react';

import {
  initialFriends,
  initialIncomingRequests,
  initialSentRequests,
} from './friendsData';

import type { Friend, FriendRequest } from './friendsData';

type FriendsTab = 'friends' | 'incoming' | 'sent';

export default function FriendsPage() {
  const [friends, setFriends] = useState<Friend[]>(initialFriends);
  const [incomingRequests, setIncomingRequests] =
    useState<FriendRequest[]>(initialIncomingRequests);
  const [sentRequests] = useState<FriendRequest[]>(initialSentRequests);

  const [activeTab, setActiveTab] = useState<FriendsTab>('friends');
  const [searchQuery, setSearchQuery] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const filteredFriends = useMemo(() => {
    const search = searchQuery.toLowerCase().trim();

    return friends.filter((friend) =>
      [
        friend.name,
        friend.bio,
        friend.city,
        friend.region,
        ...friend.sports,
      ]
        .join(' ')
        .toLowerCase()
        .includes(search),
    );
  }, [friends, searchQuery]);

  const filteredIncomingRequests = useMemo(() => {
    const search = searchQuery.toLowerCase().trim();

    return incomingRequests.filter((request) =>
      [
        request.name,
        request.bio,
        request.city,
        request.region,
        ...request.sports,
      ]
        .join(' ')
        .toLowerCase()
        .includes(search),
    );
  }, [incomingRequests, searchQuery]);

  const filteredSentRequests = useMemo(() => {
    const search = searchQuery.toLowerCase().trim();

    return sentRequests.filter((request) =>
      [
        request.name,
        request.bio,
        request.city,
        request.region,
        ...request.sports,
      ]
        .join(' ')
        .toLowerCase()
        .includes(search),
    );
  }, [sentRequests, searchQuery]);

  function handleAcceptRequest(request: FriendRequest) {
    const newFriend: Friend = {
      id: request.id,
      name: request.name,
      bio: request.bio,
      city: request.city,
      region: request.region,
      sports: request.sports,
      skillLevel: 'Not specified',
    };

    setFriends((current) => [...current, newFriend]);
    setIncomingRequests((current) =>
      current.filter((item) => item.id !== request.id),
    );

    setSuccessMessage(`You are now friends with ${request.name}.`);
  }

  function handleDeclineRequest(requestId: string) {
    setIncomingRequests((current) =>
      current.filter((request) => request.id !== requestId),
    );

    setSuccessMessage('Friend request declined.');
  }

  function changeTab(tab: FriendsTab) {
    setActiveTab(tab);
    setSearchQuery('');
    setSuccessMessage('');
  }

  const tabs: { id: FriendsTab; label: string; count: number }[] = [
    { id: 'friends', label: 'My Friends', count: friends.length },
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

      {/* Success feedback */}
      {successMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-700 dark:text-green-400"
        >
          <Check className="h-4 w-4 shrink-0" />
          {successMessage}
        </div>
      )}

      {/* Tabs */}
      <section className="space-y-4">
        <div className="flex flex-wrap gap-2 border-b pb-3">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => changeTab(tab.id)}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-secondary-foreground hover:bg-accent'
              }`}
            >
              {tab.label}
              <span className="ml-2 opacity-75">{tab.count}</span>
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            aria-label="Search people"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search by name, sport, or location..."
            className="w-full rounded-lg border bg-background py-2.5 pl-10 pr-3 text-sm outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        {/* Friends list */}
        {activeTab === 'friends' && (
          <div className="space-y-4">
            {filteredFriends.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2">
                {filteredFriends.map((friend) => (
                  <article
                    key={friend.id}
                    className="flex flex-col gap-4 rounded-xl border bg-card p-5"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                        <UserRound className="h-6 w-6" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold">{friend.name}</h3>
                        <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                          <MapPin className="h-3.5 w-3.5" />
                          {friend.city}, {friend.region}
                        </p>
                      </div>
                    </div>

                    <p className="text-sm text-muted-foreground">
                      {friend.bio}
                    </p>

                    <div className="flex flex-wrap gap-2">
                      {friend.sports.map((sport) => (
                        <span
                          key={sport}
                          className="rounded-full bg-secondary px-3 py-1 text-xs font-medium"
                        >
                          {sport}
                        </span>
                      ))}
                    </div>

                    <div className="mt-auto border-t pt-3">
                      <p className="text-xs text-muted-foreground">
                        Skill Level: {friend.skillLevel}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={<Users className="h-10 w-10" />}
                title="No friends found"
                description="Try another search or connect with more players."
              />
            )}
          </div>
        )}

        {/* Incoming requests */}
        {activeTab === 'incoming' && (
          <div className="space-y-4">
            {filteredIncomingRequests.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2">
                {filteredIncomingRequests.map((request) => (
                  <article
                    key={request.id}
                    className="flex flex-col gap-4 rounded-xl border bg-card p-5"
                  >
                    <PersonRequestCard request={request} />

                    <div className="flex flex-wrap gap-2 border-t pt-4">
                      <button
                        type="button"
                        onClick={() => handleAcceptRequest(request)}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                      >
                        <Check className="h-4 w-4" />
                        Accept
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeclineRequest(request.id)}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-accent"
                      >
                        <X className="h-4 w-4" />
                        Decline
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={<UserPlus className="h-10 w-10" />}
                title="No incoming requests"
                description="New friend requests will appear here."
              />
            )}
          </div>
        )}

        {/* Sent requests */}
        {activeTab === 'sent' && (
          <div className="space-y-4">
            {filteredSentRequests.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2">
                {filteredSentRequests.map((request) => (
                  <article
                    key={request.id}
                    className="flex flex-col gap-4 rounded-xl border bg-card p-5"
                  >
                    <PersonRequestCard request={request} />

                    <div className="flex items-center gap-2 border-t pt-4 text-sm text-muted-foreground">
                      <Clock className="h-4 w-4" />
                      Request sent {request.sentAt}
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
            )}
          </div>
        )}
      </section>
    </div>
  );
}

function PersonRequestCard({ request }: { request: FriendRequest }) {
  return (
    <>
      <div className="flex items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <UserRound className="h-6 w-6" />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="font-semibold">{request.name}</h3>
          <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="h-3.5 w-3.5" />
            {request.city}, {request.region}
          </p>
        </div>
      </div>

      <p className="text-sm text-muted-foreground">{request.bio}</p>

      <div className="flex flex-wrap gap-2">
        {request.sports.map((sport) => (
          <span
            key={sport}
            className="rounded-full bg-secondary px-3 py-1 text-xs font-medium"
          >
            {sport}
          </span>
        ))}
      </div>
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
