import React from "react";
import { View, Text, Pressable } from "react-native";
import { Tabs } from "expo-router";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/context/ThemeContext";

const TAB_ICONS: Record<string, keyof typeof MaterialCommunityIcons.glyphMap> = {
  index: "map-marker-radius",
  lines: "clock-time-four-outline",
  report: "alert-octagon-outline",
  settings: "cog-outline",
};

function CustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { activeScheme } = useTheme();
  const dark = activeScheme === "dark";
  const ink = dark ? "#F4F2ED" : "#101010";
  const muted = dark ? "#A29C90" : "#7C776F";

  return (
    <View
      className="flex-row border-t-2 px-3 pt-2.5 gap-1.5"
      style={{
        paddingBottom: Math.max(insets.bottom, 14),
        backgroundColor: dark ? "#0E0E0E" : "#FBFAF7",
        borderTopColor: ink,
      }}
    >
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const label = (options.title ?? route.name) as string;
        const focused = state.index === index;

        return (
          <Pressable
            key={route.key}
            onPress={() => {
              const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={label}
            className="flex-1 items-center justify-center gap-1.5 py-2 rounded-2xl min-h-[48px]"
            style={{ backgroundColor: focused ? "#D7F25B" : "transparent" }}
          >
            <MaterialCommunityIcons
              name={TAB_ICONS[route.name] ?? "circle-outline"}
              size={20}
              color={focused ? "#101010" : muted}
            />
            <Text
              className="text-[0.6563rem] font-sans-medium"
              style={{ color: focused ? "#101010" : muted }}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  const { t } = useTranslation();

  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <CustomTabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: t("tabs.home") }} />
      <Tabs.Screen name="lines" options={{ title: t("tabs.lines") }} />
      <Tabs.Screen name="report" options={{ title: t("tabs.report") }} />
      <Tabs.Screen name="settings" options={{ title: t("tabs.settings") }} />
    </Tabs>
  );
}
