import React, { useEffect, useRef } from "react";
import { View, Text } from "react-native";
import MapView, { Marker, Polyline } from "react-native-maps";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { LiveMapProps } from "./types";
import { useTheme } from "@/context/ThemeContext";

// Calm basemap: business POIs and transit icons off so the network's own
// markers carry the screen. Applies to Google Maps (Android); iOS ignores it.
const LIGHT_STYLE = [
  { featureType: "poi.business", stylers: [{ visibility: "off" }] },
  { featureType: "transit", elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { featureType: "road", elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { elementType: "geometry", stylers: [{ saturation: -40 }] },
];
const DARK_STYLE = [
  ...LIGHT_STYLE,
  { elementType: "geometry", stylers: [{ color: "#16191E" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#8A919B" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#0C0E11" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#232830" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#0B1622" }] },
];

export function LiveMap({
  region,
  markers,
  polyline,
  arrow,
  showsUserLocation,
  height,
  recenterKey,
  bottomInset,
}: LiveMapProps) {
  const { activeScheme } = useTheme();
  const dark = activeScheme === "dark";
  const ref = useRef<MapView>(null);

  useEffect(() => {
    if (recenterKey === undefined) return;
    ref.current?.animateToRegion(region, 350);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recenterKey]);

  return (
    <View style={{ height: height ?? undefined, flex: height ? undefined : 1 }}>
      <MapView
        ref={ref}
        style={{ flex: 1 }}
        initialRegion={region}
        showsUserLocation={showsUserLocation}
        showsMyLocationButton={false}
        toolbarEnabled={false}
        customMapStyle={dark ? DARK_STYLE : LIGHT_STYLE}
        mapPadding={{ top: 0, left: 0, right: 0, bottom: bottomInset ?? 0 }}
      >
        {polyline && polyline.coordinates.length > 1 && (
          <>
            <Polyline coordinates={polyline.coordinates} strokeColor={dark ? "#0C0E11" : "#FFFFFF"} strokeWidth={8} />
            <Polyline
              coordinates={polyline.coordinates}
              strokeColor={polyline.color}
              strokeWidth={4.5}
              lineCap="round"
              lineDashPattern={polyline.dashed ? [2, 9] : undefined}
            />
          </>
        )}
        {markers.map((m) => (
          <Marker
            key={m.id}
            coordinate={{ latitude: m.latitude, longitude: m.longitude }}
            title={m.title}
            onPress={m.onPress}
            anchor={{ x: 0.5, y: 0.5 }}
            tracksViewChanges={false}
            zIndex={m.icon === "user" ? 1000 : m.label ? 500 : 1}
          >
            {m.icon === "user" ? (
              <View
                style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: "#15171C", borderWidth: 3, borderColor: "#fff" }}
              />
            ) : m.label ? (
              <View
                style={{
                  height: 26,
                  minWidth: 34,
                  paddingHorizontal: 7,
                  borderRadius: 8,
                  backgroundColor: m.color ?? "#15171C",
                  borderWidth: 2,
                  borderColor: "#fff",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={{ fontFamily: "ReadexPro_700Bold", fontSize: 12.5, color: m.labelColor ?? "#fff" }}>
                  {m.label}
                </Text>
              </View>
            ) : (
              <View
                style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: "#fff", borderWidth: 3, borderColor: "#15171C" }}
              />
            )}
          </Marker>
        ))}
        {arrow && (
          <Marker coordinate={arrow} anchor={{ x: 0.5, y: 0.5 }} flat rotation={arrow.bearingDeg} tracksViewChanges={false}>
            <MaterialCommunityIcons name="navigation" size={22} color={arrow.color ?? "#15171C"} />
          </Marker>
        )}
      </MapView>
    </View>
  );
}
