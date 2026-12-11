import { useEffect, useMemo } from 'react';
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

export interface MapGym {
  id: string;
  name: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
}

function MapView({ points, selected }: { points: [number, number][]; selected: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (selected) {
      map.flyTo(selected, 15);
    } else if (points.length > 0) {
      map.fitBounds(points, { padding: [40, 40], maxZoom: 14 });
    }
  }, [map, points, selected]);
  return null;
}

interface GymsMapProps {
  gyms: MapGym[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export default function GymsMap({ gyms, selectedId, onSelect }: GymsMapProps) {
  const located = useMemo(
    () => gyms.filter((gym) => gym.latitude !== null && gym.longitude !== null),
    [gyms],
  );
  const points = useMemo(
    () => located.map((gym) => [gym.latitude!, gym.longitude!] as [number, number]),
    [located],
  );
  const selected = useMemo(() => {
    const gym = located.find((item) => item.id === selectedId);
    return gym ? ([gym.latitude!, gym.longitude!] as [number, number]) : null;
  }, [located, selectedId]);

  return (
    <section className="overflow-hidden rounded-xl border border-border shadow-sm">
      <MapContainer center={[43.65, -79.38]} zoom={10} scrollWheelZoom={false} className="h-80 w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {located.map((gym) => {
          const color = gym.id === selectedId ? '#ea580c' : '#2563eb';
          return (
            <CircleMarker
              key={gym.id}
              center={[gym.latitude!, gym.longitude!]}
              radius={gym.id === selectedId ? 13 : 9}
              pathOptions={{ color, fillColor: color, fillOpacity: 0.6 }}
              eventHandlers={{ click: () => onSelect(gym.id) }}
            >
              <Popup>
                <strong>{gym.name}</strong>
                <br />
                {gym.address}
              </Popup>
            </CircleMarker>
          );
        })}
        <MapView points={points} selected={selected} />
      </MapContainer>
    </section>
  );
}
