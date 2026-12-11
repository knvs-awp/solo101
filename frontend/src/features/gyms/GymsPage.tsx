import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Building2,
  Dumbbell,
  Globe,
  MapPin,
  Phone,
  Search,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useApi } from '@/lib/api';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import GymsMap from './GymsMap';

interface ApiGym {
  locationId: string;
  locationName: string;
  address: string;
  description: string;
  phone: string | null;
  website: string | null;
  latitude: number | null;
  longitude: number | null;
  cityName: string;
}

interface Gym {
  id: string;
  name: string;
  address: string;
  city: string;
  description: string;
  sports: string[];
  phone: string | null;
  website: string | null;
  latitude: number | null;
  longitude: number | null;
}

// the seed lists sports in the description, such as 'Sports: fitness, swimming.'
function to_gym(gym: ApiGym): Gym {
  const sports_text = /^Sports: (.+)\.$/.exec(gym.description)?.[1];
  const sports = sports_text
    ? sports_text.split(', ').map((sport) => sport.charAt(0).toUpperCase() + sport.slice(1))
    : [];
  return {
    id: gym.locationId,
    name: gym.locationName,
    address: gym.address,
    city: gym.cityName,
    description: sports_text ? '' : gym.description,
    sports,
    phone: gym.phone,
    website: gym.website,
    latitude: gym.latitude,
    longitude: gym.longitude,
  };
}

export default function GymsPage() {
  const api = useApi();
  const [gyms, setGyms] = useState<Gym[]>([]);
  const [loadError, setLoadError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSport, setSelectedSport] = useState('All Sports');
  const [selectedCity, setSelectedCity] = useState('All Locations');
  const [searchParams] = useSearchParams();
  // ?gym=<id> opens that gym, for links from sessions
  const [expandedGymId, setExpandedGymId] = useState<string | null>(searchParams.get('gym'));

  useEffect(() => {
    api<ApiGym[]>('/gyms')
      .then((rows) => setGyms(rows.map(to_gym)))
      .catch(() => setLoadError('Could not load gyms. Please try again later.'))
      .finally(() => setIsLoading(false));
  }, [api]);

  const cities = useMemo(
    () => [...new Set(gyms.map((gym) => gym.city))].sort(),
    [gyms],
  );

  const sports = useMemo(
    () => [...new Set(gyms.flatMap((gym) => gym.sports))].sort(),
    [gyms],
  );

  const filteredGyms = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return gyms.filter((gym) => {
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
  }, [gyms, searchQuery, selectedSport, selectedCity]);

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

          <Select value={selectedSport} onValueChange={(value) => setSelectedSport(value ?? 'All Sports')}>
            <SelectTrigger aria-label="Sport" className="h-11! w-full bg-background px-3">
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false} className="max-h-72">
              <SelectItem value="All Sports">All Sports</SelectItem>
              {sports.map((sport) => (
                <SelectItem key={sport} value={sport}>
                  {sport}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedCity} onValueChange={(value) => setSelectedCity(value ?? 'All Locations')}>
            <SelectTrigger aria-label="City" className="h-11! w-full bg-background px-3">
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              <SelectItem value="All Locations">All Locations</SelectItem>
              {cities.map((city) => (
                <SelectItem key={city} value={city}>
                  {city}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading gyms...</p>
      ) : loadError ? (
        <p className="text-sm text-destructive">{loadError}</p>
      ) : filteredGyms.length > 0 ? (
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
                        <span>{gym.city}</span>
                      </div>
                    </div>

                    <div className="shrink-0 rounded-lg bg-primary/10 p-2.5 text-primary">
                      <Dumbbell className="h-5 w-5" />
                    </div>
                  </div>

                  {gym.description && (
                    <p className="mt-4 text-sm leading-6 text-muted-foreground">
                      {gym.description}
                    </p>
                  )}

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
                    <div className="mt-4 space-y-2 border-t border-border pt-4">
                      <h3 className="text-sm font-semibold text-foreground">
                        Contact
                      </h3>
                      {!gym.phone && !gym.website && (
                        <p className="text-sm text-muted-foreground">No contact details listed.</p>
                      )}
                      {gym.phone && (
                        <a
                          href={`tel:${gym.phone}`}
                          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"
                        >
                          <Phone className="h-4 w-4" />
                          {gym.phone}
                        </a>
                      )}
                      {gym.website && (
                        <a
                          href={gym.website}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-2 break-all text-sm text-muted-foreground hover:text-primary"
                        >
                          <Globe className="h-4 w-4 shrink-0" />
                          {gym.website}
                        </a>
                      )}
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