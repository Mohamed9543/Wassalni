import React, { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { LiveMapMarkerIcon, LiveMapProps } from "./types";

const GLYPH: Record<LiveMapMarkerIcon, string> = {
  bus: "🚌",
  metro: "🚋",
  train: "🚆",
  user: "●",
  stop: "📍",
};

function markerIcon(color: string, glyph: string, size = 30) {
  return L.divIcon({
    className: "wassalni-marker",
    html: `<div style="width:${size}px;height:${size}px;border-radius:50%;background:${color};display:flex;align-items:center;justify-content:center;border:2.5px solid #FBFAF7;font-size:${
      size * 0.5
    }px;line-height:1;box-shadow:0 2px 6px rgba(16,16,16,.35)">${glyph}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function arrowIcon(color: string, bearingDeg: number) {
  return L.divIcon({
    className: "wassalni-marker",
    html: `<div style="transform:rotate(${bearingDeg}deg);font-size:26px;color:${color};filter:drop-shadow(0 1px 2px rgba(16,16,16,.4))">➤</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

// delta-of-view -> rough Leaflet zoom level equivalent to react-native-maps' region deltas.
function zoomFromDelta(delta: number) {
  if (delta <= 0.006) return 16;
  if (delta <= 0.012) return 15;
  if (delta <= 0.025) return 14;
  if (delta <= 0.05) return 13;
  if (delta <= 0.1) return 12;
  if (delta <= 0.2) return 11;
  if (delta <= 0.5) return 9;
  return 7;
}

function MapController({ lat, lng, zoom }: { lat: number; lng: number; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], zoom, { animate: true });
  }, [lat, lng, zoom, map]);
  useEffect(() => {
    const id = setTimeout(() => map.invalidateSize(), 150);
    return () => clearTimeout(id);
  }, [map]);
  return null;
}

export function LiveMap({ region, markers, polyline, arrow, height }: LiveMapProps) {
  return (
    <div style={{ height: height ?? "100%", flex: height ? undefined : 1, width: "100%" }}>
      <MapContainer
        center={[region.latitude, region.longitude]}
        zoom={zoomFromDelta(region.latitudeDelta)}
        style={{ height: "100%", width: "100%" }}
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapController
          lat={region.latitude}
          lng={region.longitude}
          zoom={zoomFromDelta(region.latitudeDelta)}
        />

        {polyline && (
          <Polyline
            positions={polyline.coordinates.map((c) => [c.latitude, c.longitude])}
            pathOptions={{ color: polyline.color, weight: 4, dashArray: polyline.dashed ? "9 7" : undefined }}
          />
        )}

        {markers.map((m) => (
          <Marker
            key={m.id}
            position={[m.latitude, m.longitude]}
            icon={markerIcon(m.color ?? "#101010", GLYPH[m.icon ?? "stop"])}
            eventHandlers={m.onPress ? { click: m.onPress } : undefined}
          />
        ))}

        {arrow && (
          <Marker
            position={[arrow.latitude, arrow.longitude]}
            icon={arrowIcon(arrow.color ?? "#2D6BFF", arrow.bearingDeg)}
          />
        )}
      </MapContainer>
    </div>
  );
}
