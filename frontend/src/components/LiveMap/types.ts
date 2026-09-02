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
};
