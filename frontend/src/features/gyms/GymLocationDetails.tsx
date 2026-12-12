import { Clock, MapPin } from 'lucide-react';

interface GymLocation {
  id: string;
  name: string;
  address: string;
  city: string;
}

const publishedHours: Partial<Record<string, { hours: string[]; source: string }>> = {
  'osm-node-2014573562': {
    hours: ['Weekdays 8:30 AM to 7 PM', 'Saturday 9 AM to 4 PM', 'Sunday closed'],
    source: 'https://www.kitchener.ca/recreation-and-sports/community-centres/downtown-community-centre/',
  },
  'osm-node-2508919554': {
    hours: ['Weekdays 4:30 AM to 11:30 PM', 'Weekends 6 AM to 10 PM'],
    source: 'https://www.goodlifefitness.com/clubs/club.036.html',
  },
  'osm-node-2351740956': {
    hours: ['Monday to Saturday 10 AM to 10 PM', 'Sunday 10 AM to 8 PM'],
    source: 'https://grandriverrocks.com/waterloo/',
  },
  'osm-way-69013076': {
    hours: ['Open 24 hours daily'],
    source: 'https://www.goodlifefitness.com/clubs/club.007.html',
  },
};

export default function GymLocationDetails({ gym }: { gym: GymLocation }) {
  const hours = publishedHours[gym.id];
  const params = new URLSearchParams({ api: '1', query: [gym.name, gym.address, gym.city].filter(Boolean).join(', ') });
  const mapsUrl = `https://www.google.com/maps/search/?${params}`;

  return (
    <div className="space-y-1.5 text-sm text-muted-foreground">
      {hours && (
        <div className="flex items-start gap-2">
          <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="m-0 font-medium text-foreground">Regular hours (Eastern time)</p>
            <ul className="space-y-0.5">
              {hours.hours.map((line) => <li key={line}>{line}</li>)}
            </ul>
            <a href={hours.source} target="_blank" rel="noreferrer" className="underline">Official hours and holiday closures</a>
          </div>
        </div>
      )}
      <a href={mapsUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 font-medium underline hover:text-primary">
        <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
        {hours ? 'Open in Google Maps' : 'Check hours on Google Maps'}
      </a>
    </div>
  );
}
