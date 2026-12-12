import { useEffect, useMemo } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import 'leaflet/dist/leaflet.css';
import 'react-leaflet-cluster/dist/assets/MarkerCluster.css';
import GymLocationDetails from './GymLocationDetails';

export interface MapGym {
  id: string;
  name: string;
  address: string;
  city: string;
  sports: string[];
  latitude: number | null;
  longitude: number | null;
}

const gymIcon = L.divIcon({
  className: '',
  html: '<div class="h-4 w-4 rounded-full border-2 border-white bg-blue-600 shadow-md"></div>',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
  popupAnchor: [0, -8],
});

const selectedIcon = L.divIcon({
  className: '',
  html: '<div class="h-6 w-6 rounded-full border-[3px] border-white bg-orange-600 shadow-lg"></div>',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
  popupAnchor: [0, -12],
});

// nearby gyms merge into one bubble with a count until the map is zoomed in
function clusterIcon(cluster: { getChildCount(): number }) {
  return L.divIcon({
    className: '',
    html: `<div class="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-blue-600 text-sm font-semibold text-white shadow-md">${cluster.getChildCount()}</div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
}

function MapView({ points, selected }: { points: [number, number][]; selected: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (selected) {
      map.flyTo(selected, 15, { duration: 0.8 });
    } else if (points.length > 0) {
      map.fitBounds(points, { padding: [32, 32], maxZoom: 14 });
    }
  }, [map, points, selected]);
  return null;
}

function GymPopup({ gym }: { gym: MapGym }) {
  return (
    <Popup>
      <strong>{gym.name}</strong>
      <br />
      {gym.address}
      {gym.sports.length > 0 && (
        <>
          <br />
          <span className="text-muted-foreground">{gym.sports.join(', ')}</span>
        </>
      )}
      <div className="mt-2">
        <GymLocationDetails gym={gym} />
      </div>
    </Popup>
  );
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
  const selectedGym = located.find((gym) => gym.id === selectedId) ?? null;
  const selected = useMemo(
    () => (selectedGym ? ([selectedGym.latitude!, selectedGym.longitude!] as [number, number]) : null),
    [selectedGym],
  );

  return (
    <section className="isolate overflow-hidden rounded-xl border border-border shadow-sm">
      <MapContainer center={[43.45, -80.49]} zoom={11} scrollWheelZoom={false} className="h-[28rem] w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MarkerClusterGroup iconCreateFunction={clusterIcon} showCoverageOnHover={false} maxClusterRadius={40}>
          {located
            .filter((gym) => gym.id !== selectedId)
            .map((gym) => (
              <Marker
                key={gym.id}
                position={[gym.latitude!, gym.longitude!]}
                icon={gymIcon}
                eventHandlers={{ click: () => onSelect(gym.id) }}
              >
                <GymPopup gym={gym} />
              </Marker>
            ))}
        </MarkerClusterGroup>
        {/* the selected gym stays outside the clusters so it is always visible */}
        {selectedGym && (
          <Marker position={[selectedGym.latitude!, selectedGym.longitude!]} icon={selectedIcon} zIndexOffset={1000}>
            <GymPopup gym={selectedGym} />
          </Marker>
        )}
        <MapView points={points} selected={selected} />
      </MapContainer>
    </section>
  );
}
