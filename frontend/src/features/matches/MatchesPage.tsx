import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LoaderCircle,
  Search,
  MapPin,
  Trophy,
  Users,
  SlidersHorizontal,
  X,
} from 'lucide-react';

import type {
  activity_type,
  partner_type,
  profile_response,
  profile_summary,
  skill_level,
} from '@solo101/contracts';
import { api_error, useApi } from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

// the api returns one row per sport a partner shares with you, best matches first
interface MatchRow {
  profile: profile_summary;
  sportId: string;
  sportName: string;
  skillLevel: skill_level;
  activityType: activity_type;
  partnerType: partner_type;
}

interface Partner {
  profile: profile_summary;
  sports: MatchRow[];
}

const skillOptions: Record<skill_level | 'all', string> = {
  all: 'All Levels',
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};

const activityLabels: Record<activity_type, string> = {
  training: 'Training',
  'friendly game': 'Friendly game',
  sparring: 'Sparring',
};

const partnerLabels: Record<partner_type, string> = {
  partner: 'One partner',
  group: 'Group',
  either: 'Partner or group',
};

function groupByPartner(rows: MatchRow[]): Partner[] {
  const partners = new Map<string, Partner>();
  for (const row of rows) {
    const partner = partners.get(row.profile.id) ?? { profile: row.profile, sports: [] };
    partner.sports.push(row);
    partners.set(row.profile.id, partner);
  }
  return [...partners.values()];
}

export default function MatchesPage() {
  const api = useApi();
  const [me, setMe] = useState<profile_response | null>(null);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMatches, setIsLoadingMatches] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSport, setSelectedSport] = useState('all');
  const [selectedSkill, setSelectedSkill] = useState('all');
  const [locationQuery, setLocationQuery] = useState('');

  // a 404 from /me means the player has no profile yet
  useEffect(() => {
    api<profile_response>('/me')
      .then(setMe)
      .catch((cause: unknown) => {
        if (!(cause instanceof api_error && cause.status === 404)) {
          setLoadError('Could not load your matches. Please try again later.');
        }
      })
      .catch(() => setLoadError('Could not load your matches. Please try again later.'))
      .finally(() => setIsLoading(false));
  }, [api]);

  // the sport and skill filters are applied by the api
  useEffect(() => {
    if (!me) return;
    const params = new URLSearchParams();
    if (selectedSport !== 'all') params.set('sportId', selectedSport);
    if (selectedSkill !== 'all') params.set('skillLevel', selectedSkill);

    let current = true;
    setIsLoadingMatches(true);
    api<MatchRow[]>(`/matches?${params.toString()}`)
      .then((rows) => current && setPartners(groupByPartner(rows)))
      .catch(() => current && setLoadError('Could not load your matches. Please try again later.'))
      .finally(() => current && setIsLoadingMatches(false));
    return () => {
      current = false;
    };
  }, [api, me, selectedSport, selectedSkill]);

  // only your own sports can have matches
  const sportItems = useMemo(
    () => ({ all: 'All Sports', ...Object.fromEntries((me?.sports ?? []).map((sport) => [sport.sportId, sport.sportName])) }),
    [me],
  );

  const filteredPartners = useMemo(() => {
    const search = searchQuery.toLowerCase().trim();
    const place = locationQuery.toLowerCase().trim();

    return partners.filter(({ profile, sports: shared }) => {
      const matchesSearch =
        profile.display_name.toLowerCase().includes(search) ||
        profile.bio.toLowerCase().includes(search) ||
        shared.some((sport) => sport.sportName.toLowerCase().includes(search));

      const location = [profile.city, profile.region, profile.country_code].filter(Boolean).join(' ').toLowerCase();

      return matchesSearch && location.includes(place);
    });
  }, [partners, searchQuery, locationQuery]);

  function clearFilters() {
    setSearchQuery('');
    setSelectedSport('all');
    setSelectedSkill('all');
    setLocationQuery('');
  }

  const hasActiveFilters =
    searchQuery !== '' ||
    selectedSport !== 'all' ||
    selectedSkill !== 'all' ||
    locationQuery !== '';

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoaderCircle className="h-6 w-6 animate-spin text-primary" />
        <span className="ml-3 text-muted-foreground">Loading partners...</span>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="rounded-xl border bg-card p-8 text-center">
        <p className="font-medium">Unable to load partners</p>
        <p className="mt-2 text-sm text-muted-foreground">{loadError}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Page heading */}
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary/10 p-3 text-primary">
            <Users className="h-7 w-7" />
          </div>

          <div>
            <h2 className="text-2xl font-bold">
              Find Sports Partners
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              {me?.city
                ? `Players who share your sports in ${me.city} or have yet to add a city.`
                : 'Connect with people who share your sporting interests.'}
            </p>
          </div>
        </div>
        <Button variant="outline" nativeButton={false} render={<Link to="/friends?tab=players" />}>
          Browse all players
        </Button>
      </section>

      {!me || me.sports.length === 0 ? (
        <div className="rounded-xl border bg-card px-6 py-12 text-center">
          <Users className="mx-auto h-10 w-10 text-muted-foreground" />
          <h3 className="mt-4 font-semibold">
            {me ? 'Add your sports first' : 'Create your profile first'}
          </h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Partners are matched on the sports you play, so add them to your profile.
          </p>
          <Button size="lg" className="mt-4 px-4" nativeButton={false} render={<Link to="/profile" />}>
            Go to My Profile
          </Button>
        </div>
      ) : (
        <>
          {/* Search and filters */}
          <section className="space-y-4 rounded-xl border bg-card p-5">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-5 w-5 text-muted-foreground" />
              <h3 className="font-semibold">Find Your Match</h3>
            </div>

            {/* Search field */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                type="text"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search by name, sport, or description..."
                aria-label="Search partners"
                className="h-10 bg-background pl-10"
              />
            </div>

            {/* Filter fields */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

              <div className="space-y-2">
                <Label htmlFor="sport-filter">Sport</Label>

                <Select items={sportItems} value={selectedSport} onValueChange={(value) => setSelectedSport(value ?? 'all')}>
                  <SelectTrigger id="sport-filter" className="h-10! w-full bg-background px-3">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>
                    <SelectItem value="all">All Sports</SelectItem>
                    {me.sports.map((sport) => (
                      <SelectItem key={sport.sportId} value={sport.sportId}>
                        {sport.sportName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="skill-filter">Skill Level</Label>

                <Select items={skillOptions} value={selectedSkill} onValueChange={(value) => setSelectedSkill(value ?? 'all')}>
                  <SelectTrigger id="skill-filter" className="h-10! w-full bg-background px-3">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent alignItemWithTrigger={false}>
                    {Object.entries(skillOptions).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="location-filter">Location</Label>

                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                  <Input
                    id="location-filter"
                    type="text"
                    value={locationQuery}
                    onChange={(event) =>
                      setLocationQuery(event.target.value)
                    }
                    placeholder="Enter city or region..."
                    className="h-10 bg-background pl-10"
                  />
                </div>
              </div>
            </div>

            {hasActiveFilters && (
              <div className="flex justify-end">
                <Button variant="ghost" onClick={clearFilters}>
                  <X className="h-4 w-4" />
                  Clear Filters
                </Button>
              </div>
            )}
          </section>

          {/* Search results */}
          <section className="space-y-4">

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-semibold">
                  Suggested Partners
                </h3>

                <p className="text-sm text-muted-foreground">
                  Players at your level and activity type are listed first.
                </p>
              </div>

              <Badge variant="secondary">
                {isLoadingMatches && <LoaderCircle className="animate-spin" />}
                {filteredPartners.length} {filteredPartners.length === 1 ? 'Partner' : 'Partners'}
              </Badge>
            </div>

            {filteredPartners.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {filteredPartners.map(({ profile, sports: shared }) => {
                  const initials = profile.display_name
                    .split(' ')
                    .filter(Boolean)
                    .map((part) => part[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();
                  const location = [profile.city, profile.region, profile.country_code].filter(Boolean).join(', ');

                  return (
                    <article
                      key={profile.id}
                      className="flex flex-col rounded-xl border bg-card p-5 transition-colors hover:border-primary/40"
                    >
                      {/* Partner information */}
                      <div className="flex items-center gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
                          {initials}
                        </div>

                        <div className="min-w-0 flex-1">
                          <h4 className="truncate font-semibold">
                            {profile.display_name}
                          </h4>

                          <p className="flex items-center gap-1 text-xs text-muted-foreground">
                            <MapPin className="h-3 w-3" />
                            {location || 'Location not provided'}
                          </p>
                        </div>

                        <Badge variant="outline">
                          <Trophy />
                          {profile.points} pts
                        </Badge>
                      </div>

                      {/* Partner bio */}
                      <p className="mt-4 min-h-12 text-sm leading-relaxed text-muted-foreground">
                        {profile.bio || 'No bio yet.'}
                      </p>

                      {/* Shared sports */}
                      <div className="mt-5 space-y-3">
                        <h5 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Sports You Share
                        </h5>

                        <ul className="space-y-2">
                          {shared.map((sport) => (
                            <li key={sport.sportId} className="flex flex-wrap items-center gap-1.5 text-sm">
                              <span className="mr-1 font-medium">{sport.sportName}</span>
                              <Badge variant="secondary">{skillOptions[sport.skillLevel]}</Badge>
                              <Badge variant="secondary">{activityLabels[sport.activityType]}</Badge>
                              <Badge variant="secondary">{partnerLabels[sport.partnerType]}</Badge>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border bg-card px-6 py-12 text-center">
                <Search className="mx-auto h-10 w-10 text-muted-foreground" />

                <h3 className="mt-4 font-semibold">
                  No partners found
                </h3>

                <p className="mt-2 text-sm text-muted-foreground">
                  {hasActiveFilters
                    ? 'Try changing your search terms or filters to find more people.'
                    : 'Nobody nearby plays your sports yet. Check back soon.'}
                </p>

                {hasActiveFilters && (
                  <Button onClick={clearFilters} size="lg" className="mt-4 px-4">
                    Clear Filters
                  </Button>
                )}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
