import React, { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { LiveMapMarker, LiveMapProps } from "./types";
import { useTheme } from "@/context/ThemeContext";

// One-time stylesheet for the custom markers. The user-position halo only
// breathes when the OS allows motion.
const STYLE_ID = "wassalni-map-style";
if (typeof document !== "undefined" && !document.getElementById(STYLE_ID)) {
  const el = document.createElement("style");
  el.id = STYLE_ID;
  el.textContent = `
    .wsl-marker{background:transparent;border:0}
    .wsl-pin{display:flex;align-items:center;justify-content:center;height:26px;min-width:34px;padding:0 7px;border-radius:8px;
      font:700 12.5px/1 ReadexPro_700Bold,system-ui,sans-serif;border:2px solid #fff;box-shadow:0 2px 6px rgba(21,23,28,.28);
      white-space:nowrap;transform:translate(-50%,-50%);position:absolute;left:50%;top:50%;cursor:pointer}
    .wsl-stop{width:12px;height:12px;border-radius:50%;background:#fff;border:3px solid #15171C;box-sizing:border-box;
      box-shadow:0 1px 3px rgba(21,23,28,.25)}
    .wsl-me{position:relative;width:18px;height:18px;border-radius:50%;background:#15171C;border:3px solid #fff;box-sizing:border-box;
      box-shadow:0 1px 4px rgba(21,23,28,.35)}
    .wsl-me::after{content:"";position:absolute;inset:-12px;border-radius:50%;background:rgba(21,23,28,.12)}
    @media (prefers-reduced-motion:no-preference){.wsl-me::after{animation:wsl-breathe 2.4s cubic-bezier(.23,1,.32,1) infinite}}
    @keyframes wsl-breathe{0%{transform:scale(.6);opacity:1}100%{transform:scale(1.25);opacity:0}}
    .leaflet-container{font-family:ReadexPro_400Regular,system-ui,sans-serif}
    .wsl-tiles-light{filter:saturate(.55) contrast(.95) brightness(1.03)}
    .wsl-tiles-dark{filter:invert(1) hue-rotate(180deg) saturate(.35) brightness(.82) contrast(.92)}
    .leaflet-control-attribution{font-size:10px;background:rgba(255,255,255,.8)!important;color:#4B5059}
    .leaflet-control-zoom{display:none}
  `;
  document.head.appendChild(el);
}

function iconFor(m: LiveMapMarker) {
  if (m.icon === "user") {
    return L.divIcon({ className: "wsl-marker", html: `<div class="wsl-me"></div>`, iconSize: [18, 18], iconAnchor: [9, 9] });
  }
  if (m.icon === "stop" || !m.label) {
    return L.divIcon({ className: "wsl-marker", html: `<div class="wsl-stop"></div>`, iconSize: [12, 12], iconAnchor: [6, 6] });
  }
  const safe = m.label.replace(/[<>&"]/g, "");
  return L.divIcon({
    className: "wsl-marker",
    html: `<div class="wsl-pin" style="background:${m.color ?? "#15171C"};color:${m.labelColor ?? "#fff"}">${safe}</div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function arrowIcon(color: string, bearingDeg: number) {
  return L.divIcon({
    className: "wsl-marker",
    html: `<svg width="22" height="22" viewBox="0 0 22 22" style="transform:rotate(${bearingDeg}deg)"><path d="M11 2 L19 19 L11 15 L3 19 Z" fill="${color}" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

// Region delta (degrees) -> Leaflet zoom. At zoom z a ~400px-wide map spans
// about 576 / 2^z degrees, so the zoom that fits `delta` is log2(576 / delta).
function zoomFromDelta(delta: number) {
  const z = Math.floor(Math.log2(576 / Math.max(delta, 0.0005)));
  return Math.min(17, Math.max(3, z));
}

function MapController({
  lat,
  lng,
  zoom,
  recenterKey,
  bottomInset,
}: {
  lat: number;
  lng: number;
  zoom: number;
  recenterKey?: number;
  bottomInset?: number;
}) {
  const map = useMap();
  useEffect(() => {
    const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const target = map.project([lat, lng], zoom).add([0, (bottomInset ?? 0) / 2]);
    map.setView(map.unproject(target, zoom), zoom, { animate: !reduce });
  }, [lat, lng, zoom, recenterKey, bottomInset, map]);
  useEffect(() => {
    const id = setTimeout(() => map.invalidateSize(), 150);
    return () => clearTimeout(id);
  }, [map]);
  return null;
}

export function LiveMap({ region, markers, polyline, arrow, height, recenterKey, bottomInset }: LiveMapProps) {
  const { activeScheme } = useTheme();
  const dark = activeScheme === "dark";
  const bg = dark ? "#0E1014" : "#ECEDE8";
  const zoom = zoomFromDelta(Math.max(region.latitudeDelta, region.longitudeDelta));
  return (
    // position+zIndex make the map its own stacking context, so Leaflet's
    // internal z-indexes (400+) cannot rise above the app's overlays.
    <div style={{ height: height ?? "100%", flex: height ? undefined : 1, width: "100%", backgroundColor: bg, position: "relative", zIndex: 0 }}>
      <MapContainer
        center={[region.latitude, region.longitude]}
        zoom={zoom}
        style={{ height: "100%", width: "100%", background: bg }}
        scrollWheelZoom
        zoomControl={false}
        minZoom={3}
        worldCopyJump
      >
        <TileLayer
          key={dark ? "dark" : "light"}
          className={dark ? "wsl-tiles-dark" : "wsl-tiles-light"}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        <MapController
          lat={region.latitude}
          lng={region.longitude}
          zoom={zoom}
          recenterKey={recenterKey}
          bottomInset={bottomInset}
        />

        {polyline && polyline.coordinates.length > 1 && (
          <>
            <Polyline
              positions={polyline.coordinates.map((c) => [c.latitude, c.longitude])}
              pathOptions={{ color: dark ? "#0C0E11" : "#FFFFFF", weight: 8, opacity: 0.9 }}
            />
            <Polyline
              positions={polyline.coordinates.map((c) => [c.latitude, c.longitude])}
              pathOptions={{ color: polyline.color, weight: 4.5, dashArray: polyline.dashed ? "2 9" : undefined, lineCap: "round" }}
            />
          </>
        )}

        {markers.map((m) => (
          <Marker
            key={m.id}
            position={[m.latitude, m.longitude]}
            icon={iconFor(m)}
            title={m.title}
            alt={m.title}
            keyboard={!!m.onPress}
            zIndexOffset={m.icon === "user" ? 1000 : m.label ? 500 : 0}
            eventHandlers={m.onPress ? { click: m.onPress } : undefined}
          />
        ))}

        {arrow && (
          <Marker position={[arrow.latitude, arrow.longitude]} icon={arrowIcon(arrow.color ?? "#15171C", arrow.bearingDeg)} />
        )}
      </MapContainer>
    </div>
  );
}
