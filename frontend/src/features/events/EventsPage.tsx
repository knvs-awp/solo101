import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  Clock,
  MapPin,
  Users,
  Plus,
  Search,
  X,
  Check,
  Pencil,
  Trash2,
} from 'lucide-react';

import {
  initialSessions,
  availableSessionSports,
  availableSessionLevels,
} from './eventData';

import type { SportsSession } from './eventData';
import { initialGyms } from '../gyms/gymsData';

const gymsById = new Map(initialGyms.map((gym) => [gym.id, gym]));

interface SessionFormData {
  title: string;
  sport: string;
  description: string;
  date: string;
  time: string;
  gymId: string;
  skillLevel: SportsSession['skillLevel'];
  maxParticipants: number;
}

const emptyForm: SessionFormData = {
  title: '',
  sport: 'Basketball',
  description: '',
  date: '',
  time: '',
  gymId: '',
  skillLevel: 'All Levels',
  maxParticipants: 6,
};

function getToday(): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function formatSessionDate(date: string): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function EventsPage() {
  const [sessions, setSessions] = useState<SportsSession[]>(initialSessions);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSport, setSelectedSport] = useState('All Sports');
  const [selectedSkill, setSelectedSkill] = useState('All Levels');
  const [dateFilter, setDateFilter] = useState('All Upcoming');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState<SessionFormData>(emptyForm);
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);

  // Filter sessions based on the selected search criteria.
  const filteredSessions = useMemo(() => {
    const today = getToday();
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    const nextWeekDate = [
      nextWeek.getFullYear(),
      String(nextWeek.getMonth() + 1).padStart(2, '0'),
      String(nextWeek.getDate()).padStart(2, '0'),
    ].join('-');

    return sessions.filter((session) => {
      const search = searchQuery.toLowerCase().trim();

      const matchesSearch =
        session.title.toLowerCase().includes(search) ||
        session.sport.toLowerCase().includes(search) ||
        (gymsById.get(session.gymId)?.name ?? '').toLowerCase().includes(search) ||
        session.host.toLowerCase().includes(search);

      const matchesSport =
        selectedSport === 'All Sports' ||
        session.sport === selectedSport;

      const matchesSkill =
        selectedSkill === 'All Levels' ||
        session.skillLevel === selectedSkill ||
        session.skillLevel === 'All Levels';

      const matchesDate =
        dateFilter === 'All Upcoming' ||
        (dateFilter === 'Next 7 Days' &&
          session.date >= today &&
          session.date <= nextWeekDate);

      return (
        session.date >= today &&
        matchesSearch &&
        matchesSport &&
        matchesSkill &&
        matchesDate
      );
    }).sort((a, b) => a.date.localeCompare(b.date));
  }, [sessions, searchQuery, selectedSport, selectedSkill, dateFilter]);

  const hasActiveFilters =
    searchQuery !== '' ||
    selectedSport !== 'All Sports' ||
    selectedSkill !== 'All Levels' ||
    dateFilter !== 'All Upcoming';

  function clearFilters() {
    setSearchQuery('');
    setSelectedSport('All Sports');
    setSelectedSkill('All Levels');
    setDateFilter('All Upcoming');
  }

  // Update a field in the create-session form.
  function handleFormChange(
    field: keyof SessionFormData,
    value: string | number,
  ) {
    setFormData((current) => ({
      ...current,
      [field]: value,
    }));
  }

    // Add a new session to the local session list.
    function handleSaveSession(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setFormError('');
        setSuccessMessage('');

        if (formData.date < getToday()) {
            setFormError('Please choose today or a future date.');
            return;
        }

        if (
            formData.maxParticipants < 2 ||
            formData.maxParticipants > 100
        ) {
            setFormError('Maximum participants must be between 2 and 100.');
            return;
        }

        if (editingSessionId) {
            setSessions((current) =>
            current.map((session) =>
                session.id === editingSessionId
                ? {
                    ...session,
                    ...formData,
                    }
                : session,
            ),
            );

            setSuccessMessage('Your session has been updated successfully.');
        } else {
            const newSession: SportsSession = {
            id: `session-${Date.now()}`,
            ...formData,
            host: 'You',
            participants: 1,
            isJoined: true,
            isHost: true,
            };

            setSessions((current) => [newSession, ...current]);
            clearFilters();

            setSuccessMessage('Your session has been created successfully.');
        }

        setFormData(emptyForm);
        setEditingSessionId(null);
        setShowCreateForm(false);
    }

    function handleEditSession(session: SportsSession) {
        setEditingSessionId(session.id);

        setFormData({
            title: session.title,
            sport: session.sport,
            description: session.description,
            date: session.date,
            time: session.time,
            gymId: session.gymId,
            skillLevel: session.skillLevel,
            maxParticipants: session.maxParticipants,
        });

        setFormError('');
        setSuccessMessage('');
        setShowCreateForm(true);

        window.scrollTo({ top: 0, behavior: 'smooth' });
        }

        function handleDeleteSession(sessionId: string) {
        const confirmed = window.confirm(
            'Are you sure you want to delete this session? This action cannot be undone.',
        );

        if (!confirmed) return;

        setSessions((current) =>
            current.filter((session) => session.id !== sessionId),
        );

        if (editingSessionId === sessionId) {
            setEditingSessionId(null);
            setFormData(emptyForm);
            setShowCreateForm(false);
        }

        setSuccessMessage('Your session has been deleted successfully.');
        setFormError('');
    }

  // Join a session if there is still room.
  function handleJoinSession(sessionId: string) {
    setSessions((current) =>
      current.map((session) => {
        if (session.id !== sessionId) return session;

        if (
          session.isJoined ||
          session.participants >= session.maxParticipants
        ) {
          return session;
        }

        return {
          ...session,
          participants: session.participants + 1,
          isJoined: true,
        };
      }),
    );

    setSuccessMessage('Your session participation has been updated.');
  }

  // Leave a session that the current user has joined.
  function handleLeaveSession(sessionId: string) {
    setSessions((current) =>
      current.map((session) => {
        if (session.id !== sessionId || !session.isJoined || session.isHost) {
          return session;
        }

        return {
          ...session,
          participants: Math.max(0, session.participants - 1),
          isJoined: false,
        };
      }),
    );

    setSuccessMessage('You have left the session.');
  }

  return (
    <div className="space-y-6">

      {/* Page heading */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold">Sports Sessions</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Discover activities, meet other players, and organize your own sessions.
          </p>
        </div>

        <button
            type="button"
            onClick={() => {
                if (showCreateForm) {
                    setShowCreateForm(false);
                    setEditingSessionId(null);
                    setFormData(emptyForm);
                } else {
                    setShowCreateForm(true);
                    setEditingSessionId(null);
                    setFormData(emptyForm);
                }

                setFormError('');
                setSuccessMessage('');
            }}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          {showCreateForm ? (
            <X className="h-4 w-4" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          {showCreateForm ? 'Close Form' : 'Create Session'}
        </button>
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

      {/* Create session form */}
      {showCreateForm && (
        <section className="space-y-5 rounded-xl border bg-card p-5 sm:p-6">
          <div>
            <h3 className="text-lg font-semibold">
                {editingSessionId ? 'Edit Session' : 'Create a Session'}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Provide the details for your upcoming sports activity.
            </p>
          </div>

          {formError && (
            <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
              {formError}
            </p>
          )}

          <form onSubmit={handleSaveSession} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <label htmlFor="session-title" className="text-sm font-medium">
                  Session Title
                </label>
                <input
                  id="session-title"
                  required
                  maxLength={100}
                  value={formData.title}
                  onChange={(event) =>
                    handleFormChange('title', event.target.value)
                  }
                  placeholder="e.g. Weekend Basketball Game"
                  className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="session-sport" className="text-sm font-medium">
                  Sport
                </label>
                <select
                  id="session-sport"
                  value={formData.sport}
                  onChange={(event) =>
                    handleFormChange('sport', event.target.value)
                  }
                  className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary"
                >
                  {availableSessionSports.map((sport) => (
                    <option key={sport} value={sport}>{sport}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label htmlFor="session-skill" className="text-sm font-medium">
                  Skill Level
                </label>
                <select
                  id="session-skill"
                  value={formData.skillLevel}
                  onChange={(event) =>
                    handleFormChange(
                      'skillLevel',
                      event.target.value as SessionFormData['skillLevel'],
                    )
                  }
                  className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary"
                >
                  {availableSessionLevels.map((level) => (
                    <option key={level} value={level}>{level}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label htmlFor="session-date" className="text-sm font-medium">
                  Date
                </label>
                <input
                  id="session-date"
                  type="date"
                  required
                  min={getToday()}
                  value={formData.date}
                  onChange={(event) =>
                    handleFormChange('date', event.target.value)
                  }
                  className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="session-time" className="text-sm font-medium">
                  Time
                </label>
                <input
                  id="session-time"
                  type="time"
                  required
                  value={formData.time}
                  onChange={(event) =>
                    handleFormChange('time', event.target.value)
                  }
                  className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="session-location" className="text-sm font-medium">
                  Location
                </label>
                <select
                  id="session-location"
                  required
                  value={formData.gymId}
                  onChange={(event) =>
                    handleFormChange('gymId', event.target.value)
                  }
                  className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="" disabled>
                    Choose a gym
                  </option>
                  {initialGyms.map((gym) => (
                    <option key={gym.id} value={gym.id}>
                      {gym.name}, {gym.city}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label htmlFor="session-capacity" className="text-sm font-medium">
                  Maximum Participants
                </label>
                <input
                  id="session-capacity"
                  type="number"
                  required
                  min={2}
                  max={100}
                  value={formData.maxParticipants}
                  onChange={(event) =>
                    handleFormChange('maxParticipants', Number(event.target.value))
                  }
                  className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <label htmlFor="session-description" className="text-sm font-medium">
                  Description
                </label>
                <textarea
                  id="session-description"
                  rows={3}
                  maxLength={500}
                  value={formData.description}
                  onChange={(event) =>
                    handleFormChange('description', event.target.value)
                  }
                  placeholder="Tell potential participants what to expect..."
                  className="w-full resize-none rounded-lg border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            <div className="flex flex-col-reverse justify-end gap-3 border-t pt-4 sm:flex-row">
              <button
                type="button"
                onClick={() => {
                    setShowCreateForm(false);
                    setFormData(emptyForm);
                    setEditingSessionId(null);
                    setFormError('');
                }}
                className="rounded-lg border px-4 py-2.5 text-sm font-medium hover:bg-accent"
              >
                Cancel
              </button>

              <button
                type="submit"
                className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                {editingSessionId ? 'Save Changes' : 'Create Session'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Search and filters */}
      <section className="space-y-4 rounded-xl border bg-card p-5">
        <div className="flex items-center gap-2">
          <Search className="h-5 w-5 text-muted-foreground" />
          <h3 className="font-semibold">Find a Session</h3>
        </div>

        <input
          type="search"
          aria-label="Search sessions"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder="Search by title, sport, host, or location..."
          className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary"
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <label htmlFor="event-sport-filter" className="text-sm font-medium">
              Sport
            </label>
            <select
              id="event-sport-filter"
              value={selectedSport}
              onChange={(event) => setSelectedSport(event.target.value)}
              className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary"
            >
              <option>All Sports</option>
              {availableSessionSports.map((sport) => (
                <option key={sport}>{sport}</option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label htmlFor="event-skill-filter" className="text-sm font-medium">
              Skill Level
            </label>
            <select
              id="event-skill-filter"
              value={selectedSkill}
              onChange={(event) => setSelectedSkill(event.target.value)}
              className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary"
            >
              <option>All Levels</option>
              {availableSessionLevels
                .filter((level) => level !== 'All Levels')
                .map((level) => (
                  <option key={level}>{level}</option>
                ))}
            </select>
          </div>

          <div className="space-y-2">
            <label htmlFor="event-date-filter" className="text-sm font-medium">
              Date
            </label>
            <select
              id="event-date-filter"
              value={dateFilter}
              onChange={(event) => setDateFilter(event.target.value)}
              className="w-full rounded-lg border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary"
            >
              <option>All Upcoming</option>
              <option>Next 7 Days</option>
            </select>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={clearFilters}
              className="text-sm font-medium text-primary hover:underline"
            >
              Clear Filters
            </button>
          </div>
        )}
      </section>

      {/* Session results */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold">Available Sessions</h3>
            <p className="text-sm text-muted-foreground">
              Find an activity that works for you.
            </p>
          </div>

          <span className="shrink-0 rounded-full bg-secondary px-3 py-1 text-sm font-medium">
            {filteredSessions.length} {filteredSessions.length === 1 ? 'Session' : 'Sessions'}
          </span>
        </div>

        {filteredSessions.length > 0 ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {filteredSessions.map((session) => {
              const isFull = session.participants >= session.maxParticipants;

              return (
                <article
                  key={session.id}
                  className="flex flex-col gap-4 rounded-xl border bg-card p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                        {session.sport}
                      </span>

                      <h4 className="mt-3 text-lg font-semibold">
                        {session.title}
                      </h4>

                      <p className="mt-1 text-sm text-muted-foreground">
                        Hosted by {session.host}
                      </p>
                    </div>

                    <CalendarDays className="h-6 w-6 shrink-0 text-muted-foreground" />
                  </div>

                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {session.description || 'No description provided.'}
                  </p>

                  <div className="grid gap-3 text-sm sm:grid-cols-2">
                    <p className="flex items-center gap-2 text-muted-foreground">
                      <CalendarDays className="h-4 w-4 shrink-0" />
                      {formatSessionDate(session.date)}
                    </p>

                    <p className="flex items-center gap-2 text-muted-foreground">
                      <Clock className="h-4 w-4 shrink-0" />
                      {session.time}
                    </p>

                    <p className="flex items-center gap-2 text-muted-foreground sm:col-span-2">
                      <MapPin className="h-4 w-4 shrink-0" />
                      <span>
                        {gymsById.get(session.gymId)?.name}, {gymsById.get(session.gymId)?.address}
                      </span>
                      <Link to={`/gyms?gym=${session.gymId}`} className="font-medium text-primary hover:underline">
                        View on map
                      </Link>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
                    <div className="space-y-1">
                      <span className="rounded-md bg-secondary px-2 py-1 text-xs font-medium">
                        {session.skillLevel}
                      </span>

                      <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <Users className="h-4 w-4" />
                        {session.participants} / {session.maxParticipants} participants
                      </p>
                    </div>

                    {session.isHost ? (
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-lg bg-secondary px-3 py-2 text-sm font-medium">
                            You're hosting
                            </span>

                            <button
                            type="button"
                            onClick={() => handleEditSession(session)}
                            className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-accent"
                            >
                            <Pencil className="h-4 w-4" />
                            Edit
                            </button>

                            <button
                            type="button"
                            onClick={() => handleDeleteSession(session.id)}
                            className="inline-flex items-center gap-2 rounded-lg border border-destructive/30 px-3 py-2 text-sm font-medium text-destructive hover:bg-destructive/10"
                            >
                            <Trash2 className="h-4 w-4" />
                            Delete
                            </button>
                        </div>
                    ) : session.isJoined ? (
                      <button
                        type="button"
                        onClick={() => handleLeaveSession(session.id)}
                        className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-accent"
                      >
                        Leave Session
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleJoinSession(session.id)}
                        disabled={isFull}
                        className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isFull ? 'Session Full' : 'Join Session'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border bg-card px-6 py-12 text-center">
            <CalendarDays className="mx-auto h-10 w-10 text-muted-foreground" />
            <h4 className="mt-4 font-semibold">No sessions found</h4>
            <p className="mt-2 text-sm text-muted-foreground">
              Try adjusting your filters or create a new session.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Clear Filters
            </button>
          </div>
        )}
      </section>
    </div>
  );
}