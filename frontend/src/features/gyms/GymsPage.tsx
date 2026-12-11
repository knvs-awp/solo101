import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Building2,
  Clock,
  Dumbbell,
  MapPin,
  Search,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { availableGymSports, initialGyms } from './gymsData';
import GymsMap from './GymsMap';

export default function GymsPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSport, setSelectedSport] = useState('All Sports');
  const [selectedCity, setSelectedCity] = useState('All Locations');
  const [searchParams] = useSearchParams();
  // ?gym=<id> opens that gym, for links from sessions
  const [expandedGymId, setExpandedGymId] = useState<string | null>(searchParams.get('gym'));

  const cities = useMemo(
    () => [...new Set(initialGyms.map((gym) => gym.city))].sort(),
    [],
  );

  const filteredGyms = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return initialGyms.filter((gym) => {
      const matchesSearch =
        !query ||
        gym.name.toLowerCase().includes(query) ||
        gym.description.toLowerCase().includes(query) ||
        gym.city.toLowerCase().includes(query) ||
        gym.address.toLowerCase().includes(query);

      const matchesSport =
        selectedSport === 'All Sports' || gym.sports.includes(selectedSport);

      const matchesCity =
        selectedCity === 'All Locations' || gym.city === selectedCity;

      return matchesSearch && matchesSport && matchesCity;
    });
  }, [searchQuery, selectedSport, selectedCity]);

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedSport('All Sports');
    setSelectedCity('All Locations');
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedSport !== 'All Sports' ||
    selectedCity !== 'All Locations';

  return (
    <div className="space-y-8">
      {/* Page heading */}
      <div>
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary/10 p-3 text-primary">
            <Building2 className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Find Gyms
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Discover facilities where you can train, play, and meet other athletes.
            </p>
          </div>
        </div>
      </div>

      {/* Search and filters */}
      <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="relative md:col-span-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search gyms or locations..."
              className="h-11 w-full rounded-lg border border-input bg-background pl-10 pr-4 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <select
            value={selectedSport}
            onChange={(event) => setSelectedSport(event.target.value)}
            className="h-11 rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          >
            <option value="All Sports">All Sports</option>
            {availableGymSports.map((sport) => (
              <option key={sport} value={sport}>
                {sport}
              </option>
            ))}
          </select>

          <select
            value={selectedCity}
            onChange={(event) => setSelectedCity(event.target.value)}
            className="h-11 rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          >
            <option value="All Locations">All Locations</option>
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            Showing{' '}
            <span className="font-semibold text-foreground">
              {filteredGyms.length}
            </span>{' '}
            {filteredGyms.length === 1 ? 'gym' : 'gyms'}
          </p>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-sm font-medium text-primary transition hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>
      </section>

      <GymsMap gyms={filteredGyms} selectedId={expandedGymId} onSelect={setExpandedGymId} />

      {/* Gym results */}
      {filteredGyms.length > 0 ? (
        <div className="grid gap-5 lg:grid-cols-2">
          {filteredGyms.map((gym) => {
            const isExpanded = expandedGymId === gym.id;

            return (
              <article
                key={gym.id}
                className="overflow-hidden rounded-xl border border-border bg-card shadow-sm transition hover:border-primary/40"
              >
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="text-lg font-semibold text-foreground">
                        {gym.name}
                      </h2>
                      <div className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
                        <MapPin className="h-4 w-4 shrink-0" />
                        <span>
                          {gym.city}, {gym.region}
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0 rounded-lg bg-primary/10 p-2.5 text-primary">
                      <Dumbbell className="h-5 w-5" />
                    </div>
                  </div>

                  <p className="mt-4 text-sm leading-6 text-muted-foreground">
                    {gym.description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {gym.sports.map((sport) => (
                      <span
                        key={sport}
                        className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground"
                      >
                        {sport}
                      </span>
                    ))}
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                    <span className="text-xs text-muted-foreground">
                      {gym.address}
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedGymId(isExpanded ? null : gym.id)
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-primary transition hover:bg-primary/10"
                      aria-expanded={isExpanded}
                    >
                      {isExpanded ? 'Show Less' : 'View Details'}
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="mt-4 space-y-4 border-t border-border pt-4">

                      <div>
                        <h3 className="text-sm font-semibold text-foreground">
                          Opening Hours
                        </h3>
                        <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                          <Clock className="h-4 w-4" />
                          {gym.openingHours}
                        </p>
                      </div>

                      <div>
                        <h3 className="text-sm font-semibold text-foreground">
                          Membership
                        </h3>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {gym.membershipInfo}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-muted-foreground">
            <Search className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-foreground">
            No gyms found
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Try changing your search or filters to find more gyms.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90"
          >
            Clear Filters
          </button>
        </div>
      )}
    </div>
  );
}