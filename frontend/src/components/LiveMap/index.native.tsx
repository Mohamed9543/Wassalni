import React from "react";
import { View } from "react-native";
import MapView, { Marker, Polyline } from "react-native-maps";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { LiveMapMarkerIcon, LiveMapProps } from "./types";

const ICON_GLYPH: Record<LiveMapMarkerIcon, keyof typeof MaterialCommunityIcons.glyphMap> = {
  bus: "bus",
  metro: "tram",
  train: "train",
  user: "account",
  stop: "map-marker",
};

export function LiveMap({ region, markers, polyline, arrow, showsUserLocation, height }: LiveMapProps) {
  return (
    <View style={height ? { height } : { flex: 1 }}>
      <MapView style={{ flex: 1 }} initialRegion={region} showsUserLocation={showsUserLocation}>
        {polyline && (
          <Polyline
            coordinates={polyline.coordinates}
            strokeColor={polyline.color}
            strokeWidth={4}
            lineDashPattern={polyline.dashed ? [10, 8] : undefined}
          />
        )}
        {markers.map((marker) =>
          marker.icon ? (
            <Marker
              key={marker.id}
              coordinate={{ latitude: marker.latitude, longitude: marker.longitude }}
              title={marker.title}
              onPress={marker.onPress}
              anchor={{ x: 0.5, y: 0.5 }}
            >
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  backgroundColor: marker.color ?? "#101010",
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 2.5,
                  borderColor: "#FBFAF7",
                }}
              >
                <MaterialCommunityIcons name={ICON_GLYPH[marker.icon]} size={17} color="#FBFAF7" />
              </View>
            </Marker>
          ) : (
            <Marker
              key={marker.id}
              coordinate={{ latitude: marker.latitude, longitude: marker.longitude }}
              title={marker.title}
              pinColor={marker.color}
              onPress={marker.onPress}
            />
          )
        )}
        {arrow && (
          <Marker
            coordinate={{ latitude: arrow.latitude, longitude: arrow.longitude }}
            anchor={{ x: 0.5, y: 0.5 }}
            flat
          >
            <View style={{ transform: [{ rotate: `${arrow.bearingDeg}deg` }] }}>
              <MaterialCommunityIcons name="navigation" size={30} color={arrow.color ?? "#2D6BFF"} />
            </View>
          </Marker>
        )}
      </MapView>
    </View>
  );
}
