import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  Clock,
  LoaderCircle,
  MapPin,
  Users,
  Plus,
  Search,
  X,
  Check,
} from 'lucide-react';

import type { activity_type, profile_response, skill_level } from '@solo101/contracts';
import { api_error, useApi } from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import GymLocationDetails from '../gyms/GymLocationDetails';

interface ApiEvent {
  sessionId: string;
  sessionName: string;
  sessionBio: string;
  activityType: activity_type;
  skillLevel: skill_level | null;
  startsAt: string;
  organizerId: string;
  organizerName: string;
  sportId: string;
  sportName: string;
  locationId: string;
  locationName: string;
  address: string;
  participantCount: number;
  joined: boolean;
}

interface Sport {
  sportId: string;
  sportName: string;
}

interface Gym {
  locationId: string;
  locationName: string;
  address: string;
  cityName: string;
}

// 'all' stands for an event that welcomes every skill level
interface SessionFormData {
  sessionName: string;
  sportId: string;
  sessionBio: string;
  date: string;
  time: string;
  locationId: string;
  skillLevel: skill_level | 'all';
  activityType: activity_type;
}

const skillOptions: Record<skill_level | 'all', string> = {
  all: 'All Levels',
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};

const activityOptions: Record<activity_type, string> = {
  training: 'Training',
  'friendly game': 'Friendly game',
  sparring: 'Sparring',
};

const emptyForm: SessionFormData = {
  sessionName: '',
  sportId: '',
  sessionBio: '',
  date: '',
  time: '',
  locationId: '',
  skillLevel: 'all',
  activityType: 'training',
};

function getToday(): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function formatSessionDate(startsAt: string): string {
  return new Date(startsAt).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatSessionTime(startsAt: string): string {
  return new Date(startsAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

function errorText(cause: unknown, fallback: string): string {
  return cause instanceof api_error ? `${fallback}: ${cause.message}.` : `${fallback}.`;
}

export default function EventsPage() {
  const api = useApi();
  const [sessions, setSessions] = useState<ApiEvent[]>([]);
  const [sports, setSports] = useState<Sport[]>([]);
  const [gyms, setGyms] = useState<Gym[]>([]);
  const [myId, setMyId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSport, setSelectedSport] = useState('all');
  const [selectedSkill, setSelectedSkill] = useState('all');
  const [dateFilter, setDateFilter] = useState('All Upcoming');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState<SessionFormData>(emptyForm);
  const [formError, setFormError] = useState('');
  const [actionError, setActionError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [busySessionId, setBusySessionId] = useState<string | null>(null);

  const loadSessions = useCallback(
    () => api<ApiEvent[]>('/events').then(setSessions),
    [api],
  );

  // a 404 from /me means the player has no profile yet, so they cannot create or join
  useEffect(() => {
    const me = api<profile_response>('/me').catch((cause: unknown) => {
      if (cause instanceof api_error && cause.status === 404) return null;
      throw cause;
    });

    Promise.all([loadSessions(), api<Sport[]>('/sports'), api<Gym[]>('/gyms'), me])
      .then(([, sportList, gymList, profile]) => {
        setSports(sportList);
        setGyms([...gymList].sort((a, b) => a.locationName.localeCompare(b.locationName)));
        setMyId(profile?.id ?? null);
      })
      .catch(() => setLoadError('Could not load sessions. Please try again later.'))
      .finally(() => setIsLoading(false));
  }, [api, loadSessions]);

  const sportItems = useMemo(
    () => Object.fromEntries(sports.map((sport) => [sport.sportId, sport.sportName])),
    [sports],
  );

  const gymItems = useMemo(
    () => Object.fromEntries(gyms.map((gym) => [gym.locationId, `${gym.locationName}, ${gym.cityName}`])),
    [gyms],
  );
  const selectedGym = gyms.find((gym) => gym.locationId === formData.locationId);

  const filteredSessions = useMemo(() => {
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    const search = searchQuery.toLowerCase().trim();

    return sessions.filter((session) => {
      const matchesSearch =
        session.sessionName.toLowerCase().includes(search) ||
        session.sportName.toLowerCase().includes(search) ||
        session.locationName.toLowerCase().includes(search) ||
        session.organizerName.toLowerCase().includes(search);

      const matchesSport = selectedSport === 'all' || session.sportId === selectedSport;

      const matchesSkill =
        selectedSkill === 'all' ||
        session.skillLevel === null ||
        session.skillLevel === selectedSkill;

      const matchesDate =
        dateFilter === 'All Upcoming' || new Date(session.startsAt) <= nextWeek;

      return matchesSearch && matchesSport && matchesSkill && matchesDate;
    });
  }, [sessions, searchQuery, selectedSport, selectedSkill, dateFilter]);

  const hasActiveFilters =
    searchQuery !== '' ||
    selectedSport !== 'all' ||
    selectedSkill !== 'all' ||
    dateFilter !== 'All Upcoming';

  function clearFilters() {
    setSearchQuery('');
    setSelectedSport('all');
    setSelectedSkill('all');
    setDateFilter('All Upcoming');
  }

  function handleFormChange<K extends keyof SessionFormData>(field: K, value: SessionFormData[K]) {
    setFormData((current) => ({ ...current, [field]: value }));
  }

  function closeForm() {
    setShowCreateForm(false);
    setFormData(emptyForm);
    setFormError('');
  }

  async function handleCreateSession(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError('');
    setSuccessMessage('');

    if (!formData.sportId) {
      setFormError('Please choose a sport.');
      return;
    }
    if (!formData.locationId) {
      setFormError('Please choose a location.');
      return;
    }
    const startsAt = new Date(`${formData.date}T${formData.time}`);
    if (Number.isNaN(startsAt.getTime()) || startsAt.getTime() < Date.now()) {
      setFormError('Please choose a date and time in the future.');
      return;
    }

    setIsSaving(true);
    try {
      await api('/events', {
        method: 'POST',
        body: JSON.stringify({
          sessionName: formData.sessionName.trim(),
          sessionBio: formData.sessionBio.trim(),
          sportId: formData.sportId,
          locationId: formData.locationId,
          activityType: formData.activityType,
          skillLevel: formData.skillLevel === 'all' ? null : formData.skillLevel,
          startsAt: startsAt.toISOString(),
        }),
      });
      await loadSessions();
      clearFilters();
      closeForm();
      setSuccessMessage('Your session has been created successfully.');
    } catch (cause) {
      setFormError(errorText(cause, 'Could not create the session'));
    } finally {
      setIsSaving(false);
    }
  }

  // joining and leaving update the card in place
  async function handleParticipation(session: ApiEvent, join: boolean) {
    setBusySessionId(session.sessionId);
    setActionError('');
    setSuccessMessage('');
    try {
      await api(`/events/${session.sessionId}/participants${join ? '' : '/me'}`, {
        method: join ? 'POST' : 'DELETE',
      });
      setSessions((current) => current.map((item) => item.sessionId === session.sessionId
        ? { ...item, joined: join, participantCount: item.participantCount + (join ? 1 : -1) }
        : item));
      setSuccessMessage(join ? `You joined ${session.sessionName}.` : `You left ${session.sessionName}.`);
    } catch (cause) {
      setActionError(errorText(cause, join ? 'Could not join the session' : 'Could not leave the session'));
    } finally {
      setBusySessionId(null);
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoaderCircle className="h-6 w-6 animate-spin text-primary" />
        <span className="ml-3 text-muted-foreground">Loading sessions...</span>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="rounded-xl border bg-card p-8 text-center">
        <p className="font-medium">Unable to load sessions</p>
        <p className="mt-2 text-sm text-muted-foreground">{loadError}</p>
      </div>
    );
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

        <Button
          size="lg"
          className="px-4"
          disabled={!myId}
          onClick={() => {
            if (showCreateForm) {
              closeForm();
            } else {
              setShowCreateForm(true);
            }
            setSuccessMessage('');
          }}
        >
          {showCreateForm ? (
            <X className="h-4 w-4" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          {showCreateForm ? 'Close Form' : 'Create Session'}
        </Button>
      </section>

      {!myId && (
        <div className="rounded-lg border bg-card p-3 text-sm text-muted-foreground">
          <Link to="/profile" className="font-medium text-primary hover:underline">Create your profile</Link>{' '}
          to create and join sessions.
        </div>
      )}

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

      {/* Create session form */}
      {showCreateForm && (
        <section className="space-y-5 rounded-xl border bg-card p-5 sm:p-6">
          <div>
            <h3 className="text-lg font-semibold">Create a Session</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Provide the details for your upcoming sports activity.
            </p>
          </div>

          {formError && (
            <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
              {formError}
            </p>
          )}

          <form onSubmit={handleCreateSession} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="session-title">Session Title</Label>
                <Input
                  id="session-title"
                  required
                  maxLength={100}
                  value={formData.sessionName}
                  onChange={(event) => handleFormChange('sessionName', event.target.value)}
                  placeholder="e.g. Weekend Tennis Game"
                  className="h-10 bg-background"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="session-sport">Sport</Label>
                <Select
                  items={sportItems}
                  value={formData.sportId || null}
                  onValueChange={(value) => value && handleFormChange('sportId', value)}
                >
                  <SelectTrigger id="session-sport" className="h-10! w-full bg-background px-3">
                    <SelectValue placeholder="Choose a sport" />
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>
                    {sports.map((sport) => (
                      <SelectItem key={sport.sportId} value={sport.sportId}>{sport.sportName}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="session-activity">Activity Type</Label>
                <Select
                  items={activityOptions}
                  value={formData.activityType}
                  onValueChange={(value) => value && handleFormChange('activityType', value as activity_type)}
                >
                  <SelectTrigger id="session-activity" className="h-10! w-full bg-background px-3">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>
                    {Object.entries(activityOptions).map(([value, label]) => (
                      <SelectItem key={value} value={value}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="session-skill">Skill Level</Label>
                <Select
                  items={skillOptions}
                  value={formData.skillLevel}
                  onValueChange={(value) => value && handleFormChange('skillLevel', value as SessionFormData['skillLevel'])}
                >
                  <SelectTrigger id="session-skill" className="h-10! w-full bg-background px-3">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>
                    {Object.entries(skillOptions).map(([value, label]) => (
                      <SelectItem key={value} value={value}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="session-location">Location</Label>
                <Select
                  items={gymItems}
                  value={formData.locationId || null}
                  onValueChange={(value) => value && handleFormChange('locationId', value)}
                >
                  <SelectTrigger id="session-location" className="h-10! w-full bg-background px-3">
                    <SelectValue placeholder="Choose a gym" />
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false} className="max-h-72">
                    {gyms.map((gym) => (
                      <SelectItem key={gym.locationId} value={gym.locationId}>
                        {gym.locationName}, {gym.cityName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedGym && (
                  <GymLocationDetails gym={{
                    id: selectedGym.locationId,
                    name: selectedGym.locationName,
                    address: selectedGym.address,
                    city: selectedGym.cityName,
                  }} />
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="session-date">Date</Label>
                <Input
                  id="session-date"
                  type="date"
                  required
                  min={getToday()}
                  value={formData.date}
                  onChange={(event) => handleFormChange('date', event.target.value)}
                  className="h-10 bg-background"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="session-time">Time (your local time)</Label>
                <Input
                  id="session-time"
                  type="time"
                  required
                  value={formData.time}
                  onChange={(event) => handleFormChange('time', event.target.value)}
                  className="h-10 bg-background"
                />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="session-description">Description</Label>
                <Textarea
                  id="session-description"
                  rows={3}
                  maxLength={500}
                  value={formData.sessionBio}
                  onChange={(event) => handleFormChange('sessionBio', event.target.value)}
                  placeholder="Tell potential participants what to expect..."
                  className="resize-none bg-background"
                />
              </div>
            </div>

            <div className="flex flex-col-reverse justify-end gap-3 border-t pt-4 sm:flex-row">
              <Button variant="outline" size="lg" className="px-4" onClick={closeForm} disabled={isSaving}>
                Cancel
              </Button>

              <Button type="submit" size="lg" className="px-4" disabled={isSaving}>
                {isSaving && <LoaderCircle className="h-4 w-4 animate-spin" />}
                {isSaving ? 'Creating...' : 'Create Session'}
              </Button>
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

        <Input
          type="search"
          aria-label="Search sessions"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder="Search by title, sport, host, or location..."
          className="h-10 bg-background"
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="event-sport-filter">Sport</Label>
            <Select
              items={{ all: 'All Sports', ...sportItems }}
              value={selectedSport}
              onValueChange={(value) => setSelectedSport(value ?? 'all')}
            >
              <SelectTrigger id="event-sport-filter" className="h-10! w-full bg-background px-3">
                <SelectValue />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                <SelectItem value="all">All Sports</SelectItem>
                {sports.map((sport) => (
                  <SelectItem key={sport.sportId} value={sport.sportId}>{sport.sportName}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="event-skill-filter">Skill Level</Label>
            <Select
              items={skillOptions}
              value={selectedSkill}
              onValueChange={(value) => setSelectedSkill(value ?? 'all')}
            >
              <SelectTrigger id="event-skill-filter" className="h-10! w-full bg-background px-3">
                <SelectValue />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                {Object.entries(skillOptions).map(([value, label]) => (
                  <SelectItem key={value} value={value}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="event-date-filter">Date</Label>
            <Select value={dateFilter} onValueChange={(value) => setDateFilter(value ?? 'All Upcoming')}>
              <SelectTrigger id="event-date-filter" className="h-10! w-full bg-background px-3">
                <SelectValue />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                <SelectItem value="All Upcoming">All Upcoming</SelectItem>
                <SelectItem value="Next 7 Days">Next 7 Days</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex justify-end">
            <Button variant="link" onClick={clearFilters} className="h-auto p-0">
              Clear Filters
            </Button>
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

          <Badge variant="secondary">
            {filteredSessions.length} {filteredSessions.length === 1 ? 'Session' : 'Sessions'}
          </Badge>
        </div>

        {filteredSessions.length > 0 ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {filteredSessions.map((session) => {
              const isHost = session.organizerId === myId;
              const isBusy = busySessionId === session.sessionId;

              return (
                <article
                  key={session.sessionId}
                  className="flex flex-col gap-4 rounded-xl border bg-card p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap gap-2">
                        <Badge variant="secondary">{session.sportName}</Badge>
                        <Badge variant="outline">{activityOptions[session.activityType]}</Badge>
                      </div>

                      <h4 className="mt-3 text-lg font-semibold">
                        {session.sessionName}
                      </h4>

                      <p className="mt-1 text-sm text-muted-foreground">
                        Hosted by {isHost ? 'you' : session.organizerName}
                      </p>
                    </div>

                    <CalendarDays className="h-6 w-6 shrink-0 text-muted-foreground" />
                  </div>

                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {session.sessionBio || 'No description provided.'}
                  </p>

                  <div className="grid gap-3 text-sm sm:grid-cols-2">
                    <p className="flex items-center gap-2 text-muted-foreground">
                      <CalendarDays className="h-4 w-4 shrink-0" />
                      {formatSessionDate(session.startsAt)}
                    </p>

                    <p className="flex items-center gap-2 text-muted-foreground">
                      <Clock className="h-4 w-4 shrink-0" />
                      {formatSessionTime(session.startsAt)}
                    </p>

                    <p className="flex items-center gap-2 text-muted-foreground sm:col-span-2">
                      <MapPin className="h-4 w-4 shrink-0" />
                      <span>
                        {session.locationName}, {session.address}
                      </span>
                      <Link to={`/gyms?gym=${session.locationId}`} className="shrink-0 font-medium text-primary hover:underline">
                        View on map
                      </Link>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
                    <div className="space-y-1">
                      <Badge variant="outline">{skillOptions[session.skillLevel ?? 'all']}</Badge>

                      <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <Users className="h-4 w-4" />
                        {session.participantCount} {session.participantCount === 1 ? 'participant' : 'participants'}
                      </p>
                    </div>

                    {isHost ? (
                      <Badge variant="secondary">You're hosting</Badge>
                    ) : session.joined ? (
                      <Button
                        variant="outline"
                        size="lg"
                        className="px-4"
                        disabled={isBusy}
                        onClick={() => void handleParticipation(session, false)}
                      >
                        Leave Session
                      </Button>
                    ) : (
                      <Button
                        size="lg"
                        className="px-4"
                        disabled={isBusy || !myId}
                        onClick={() => void handleParticipation(session, true)}
                      >
                        Join Session
                      </Button>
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
            <Button onClick={clearFilters} size="lg" className="mt-4 px-4">
              Clear Filters
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
