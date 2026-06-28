import { APIProvider, Map, Marker } from "@vis.gl/react-google-maps";
import { MapContainer, Marker as LMarker, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import type { Issue } from "../types";
import { CATEGORY_META, MAP_CENTER } from "../data/mock";

const MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

interface Props {
  issues: Issue[];
  selectedId?: string;
  onSelect?: (id: string) => void;
  height?: number;
}

/** Emoji pin as a Leaflet divIcon, sized up when selected. */
function pinIcon(issue: Issue, active: boolean) {
  const meta = CATEGORY_META[issue.category];
  const size = active ? 40 : 30;
  return L.divIcon({
    className: "",
    html: `<div style="
      width:${size}px;height:${size}px;border-radius:9999px;display:grid;place-items:center;
      background:${meta.bg};box-shadow:0 2px 6px rgba(13,19,38,.25);border:2px solid #fff;
      font-size:${active ? 18 : 14}px;${active ? "animation:pulseDot 1.6s ease-in-out infinite;" : ""}
    ">${meta.icon}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function PanTo({ issue }: { issue?: Issue }) {
  const map = useMap();
  useEffect(() => {
    if (issue) map.panTo([issue.lat, issue.lng], { animate: true });
  }, [issue, map]);
  return null;
}

export default function MapView({ issues, selectedId, onSelect, height = 320 }: Props) {
  // --- Real Google Maps (only when a billed Maps Platform key is present) ---
  if (MAPS_KEY) {
    return (
      <div className="overflow-hidden rounded-2xl ring-1 ring-black/5" style={{ height }}>
        <APIProvider apiKey={MAPS_KEY}>
          <Map
            defaultCenter={MAP_CENTER}
            defaultZoom={15}
            disableDefaultUI
            gestureHandling="greedy"
            style={{ width: "100%", height: "100%" }}
          >
            {issues.map((i) => (
              <Marker key={i.id} position={{ lat: i.lat, lng: i.lng }} onClick={() => onSelect?.(i.id)} title={i.title} />
            ))}
          </Map>
        </APIProvider>
      </div>
    );
  }

  // --- Free interactive map: Leaflet + OpenStreetMap (no key, no billing) ---
  const selected = issues.find((i) => i.id === selectedId);
  return (
    <div className="relative isolate overflow-hidden rounded-2xl ring-1 ring-black/5" style={{ height }}>
      <MapContainer
        center={[MAP_CENTER.lat, MAP_CENTER.lng]}
        zoom={15}
        style={{ height: "100%", width: "100%" }}
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <PanTo issue={selected} />
        {issues.map((i) => (
          <LMarker
            key={i.id}
            position={[i.lat, i.lng]}
            icon={pinIcon(i, i.id === selectedId)}
            eventHandlers={{ click: () => onSelect?.(i.id) }}
          >
            <Popup>
              <strong>{i.category}</strong> · {i.severity}
              <br />
              {i.title}
            </Popup>
          </LMarker>
        ))}
      </MapContainer>
    </div>
  );
}
