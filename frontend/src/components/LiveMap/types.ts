export type LiveMapRegion = {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
};

export type LiveMapMarkerIcon = "bus" | "metro" | "train" | "user" | "stop";

export type LiveMapMarker = {
  id: string;
  latitude: number;
  longitude: number;
  title: string;
  color?: string;
  icon?: LiveMapMarkerIcon;
  /** Short text drawn inside transit markers (the line number). */
  label?: string;
  /** Text colour for the label, readable on `color`. */
  labelColor?: string;
  onPress?: () => void;
};

export type LiveMapPolyline = {
  coordinates: { latitude: number; longitude: number }[];
  color: string;
  dashed?: boolean;
};

export type LiveMapArrow = {
  latitude: number;
  longitude: number;
  bearingDeg: number;
  color?: string;
};

export type LiveMapProps = {
  region: LiveMapRegion;
  markers: LiveMapMarker[];
  polyline?: LiveMapPolyline;
  arrow?: LiveMapArrow;
  showsUserLocation?: boolean;
  height?: number;
  /** Change this number to re-center the map on `region`. */
  recenterKey?: number;
  /** Extra space (px) hidden under overlays at the bottom, so centering accounts for it. */
  bottomInset?: number;
};
