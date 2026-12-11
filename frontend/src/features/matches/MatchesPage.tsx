import { useMemo, useState } from 'react';
import {
  Search,
  MapPin,
  Users,
  SlidersHorizontal,
  X,
} from 'lucide-react';

import {
  suggestedPartners,
  availableSports,
  availableSkillLevels,
} from './matchData';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function MatchesPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSport, setSelectedSport] = useState('All Sports');
  const [selectedSkill, setSelectedSkill] = useState('All Levels');
  const [locationQuery, setLocationQuery] = useState('');

  // Apply all active filters to the partner list.
  const filteredPartners = useMemo(() => {
    return suggestedPartners.filter((partner) => {
      const search = searchQuery.toLowerCase().trim();

      const matchesSearch =
        partner.name.toLowerCase().includes(search) ||
        partner.bio.toLowerCase().includes(search) ||
        partner.sports.some((sport) =>
          sport.sport.toLowerCase().includes(search),
        );

      const matchesSport =
        selectedSport === 'All Sports' ||
        partner.sports.some((sport) => sport.sport === selectedSport);

      const matchesSkill =
        selectedSkill === 'All Levels' ||
        partner.sports.some(
          (sport) =>
            sport.skillLevel === selectedSkill &&
            (selectedSport === 'All Sports' ||
              sport.sport === selectedSport),
        );

      const location = `${partner.city} ${partner.region} ${partner.country_code}`
        .toLowerCase();

      const matchesLocation = location.includes(
        locationQuery.toLowerCase().trim(),
      );

      return (
        matchesSearch &&
        matchesSport &&
        matchesSkill &&
        matchesLocation
      );
    });
  }, [searchQuery, selectedSport, selectedSkill, locationQuery]);

  // Reset all search filters.
  function clearFilters() {
    setSearchQuery('');
    setSelectedSport('All Sports');
    setSelectedSkill('All Levels');
    setLocationQuery('');
  }

  const hasActiveFilters =
    searchQuery !== '' ||
    selectedSport !== 'All Sports' ||
    selectedSkill !== 'All Levels' ||
    locationQuery !== '';

  return (
    <div className="space-y-6">

      {/* Page heading */}
      <section>
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary/10 p-3 text-primary">
            <Users className="h-7 w-7" />
          </div>

          <div>
            <h2 className="text-2xl font-bold">
              Find Sports Partners
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Connect with people who share your sporting interests.
            </p>
          </div>
        </div>
      </section>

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

            <Select value={selectedSport} onValueChange={(value) => setSelectedSport(value ?? 'All Sports')}>
              <SelectTrigger id="sport-filter" className="h-10! w-full bg-background px-3">
                <SelectValue />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                <SelectItem value="All Sports">All Sports</SelectItem>
                {availableSports.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="skill-filter">Skill Level</Label>

            <Select value={selectedSkill} onValueChange={(value) => setSelectedSkill(value ?? 'All Levels')}>
              <SelectTrigger id="skill-filter" className="h-10! w-full bg-background px-3">
                <SelectValue />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false}>
                <SelectItem value="All Levels">All Levels</SelectItem>
                {availableSkillLevels.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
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
              Browse people who may share your interests.
            </p>
          </div>

          <Badge variant="secondary">
            {filteredPartners.length} {filteredPartners.length === 1 ? 'Partner' : 'Partners'}
          </Badge>
        </div>

        {filteredPartners.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredPartners.map((partner) => {
              const initials = partner.name
                .split(' ')
                .map((part) => part[0])
                .join('')
                .slice(0, 2)
                .toUpperCase();

              return (
                <article
                  key={partner.id}
                  className="flex flex-col rounded-xl border bg-card p-5 transition-colors hover:border-primary/40"
                >
                  {/* Partner information */}
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
                      {initials}
                    </div>

                    <div className="min-w-0">
                      <h4 className="truncate font-semibold">
                        {partner.name}
                      </h4>

                      <p className="flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="h-3 w-3" />
                        {partner.city}, {partner.region}
                      </p>
                    </div>
                  </div>

                  {/* Partner bio */}
                  <p className="mt-4 min-h-12 text-sm leading-relaxed text-muted-foreground">
                    {partner.bio}
                  </p>

                  {/* Sports and skill levels */}
                  <div className="mt-5 space-y-3">
                    <h5 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Sports & Skill Levels
                    </h5>

                    <div className="flex flex-wrap gap-2">
                      {partner.sports.map((sport) => (
                        <Badge key={sport.sport} variant="secondary">
                          {sport.sport}
                          <span className="font-normal text-muted-foreground">
                            · {sport.skillLevel}
                          </span>
                        </Badge>
                      ))}
                    </div>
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
              Try changing your search terms or filters to find more people.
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