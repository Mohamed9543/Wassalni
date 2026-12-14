import React from "react";
import { View, Text, Pressable, useWindowDimensions } from "react-native";
import { Tabs } from "expo-router";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNotificationSettings } from "@/context/NotificationContext";
import { cls, haptic, usePalette } from "@/ui";

type Icon = keyof typeof MaterialCommunityIcons.glyphMap;
const TAB_ICONS: Record<string, [Icon, Icon]> = {
  index: ["map-outline", "map"],
  explore: ["magnify", "magnify"],
  departures: ["ticket-outline", "ticket"],
  alerts: ["bell-outline", "bell"],
  settings: ["account-circle-outline", "account-circle"],
};

export const RAIL_BREAKPOINT = 900;
export const RAIL_WIDTH = 88;

/** Material 3 navigation: a bottom bar on phones, a side rail on wide screens.
 *  Tab switches are instant by design (peers, not a hierarchy). */
function NavBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const p = usePalette();
  const { width } = useWindowDimensions();
  const { unreadCount } = useNotificationSettings();
  const rail = width >= RAIL_BREAKPOINT;
  const activeFg = p.scheme === "dark" ? "#0C0E11" : "#FFFFFF";

  const items = state.routes.map((route, index) => {
    const { options } = descriptors[route.key];
    const label = (options.title ?? route.name) as string;
    const focused = state.index === index;
    const [icon, iconActive] = TAB_ICONS[route.name] ?? ["circle-outline", "circle"];
    const badge = route.name === "alerts" && unreadCount > 0 ? unreadCount : 0;
    return (
      <Pressable
        key={route.key}
        onPress={() => {
          const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) {
            haptic.tap();
            navigation.navigate(route.name);
          }
        }}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={badge ? `${label}, ${badge}` : label}
        className={rail ? "items-center gap-1 py-1.5 w-full" : "flex-1 items-center gap-1 pt-2.5 pb-1 min-h-[56px]"}
      >
        <View
          className={`h-8 w-14 rounded-full items-center justify-center ${focused ? "bg-ink dark:bg-night-ink" : ""}`}
        >
          <MaterialCommunityIcons name={focused ? iconActive : icon} size={21} color={focused ? activeFg : p.ink2} />
          {badge > 0 && (
            <View className="absolute top-0 end-2.5 min-w-[16px] h-4 px-1 rounded-full bg-alert items-center justify-center border-2 border-stub dark:border-night-stub">
              <Text className="text-white font-sans-bold text-[0.6rem] leading-[0.7rem]">{badge > 9 ? "9+" : badge}</Text>
            </View>
          )}
        </View>
        <Text
          numberOfLines={1}
          className={`text-caption ${focused ? `font-sans-semibold ${cls.ink}` : `font-sans-medium ${cls.ink2}`}`}
        >
          {label}
        </Text>
      </Pressable>
    );
  });

  if (rail) {
    return (
      <View
        accessibilityRole="tablist"
        className={`absolute top-0 bottom-0 start-0 items-center gap-3 border-e ${cls.rule} ${cls.stub}`}
        style={{ width: RAIL_WIDTH, paddingTop: insets.top + 20 }}
      >
        <View className="w-11 h-11 rounded-xl bg-ink dark:bg-night-ink items-center justify-center mb-4">
          <Text className="font-sans-bold text-title text-stub dark:text-night">w</Text>
        </View>
        {items}
      </View>
    );
  }

  return (
    <View
      accessibilityRole="tablist"
      className={`flex-row border-t ${cls.rule} ${cls.stub} px-1`}
      style={{ paddingBottom: Math.max(insets.bottom, 8) }}
    >
      {items}
    </View>
  );
}

export default function TabsLayout() {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const rail = width >= RAIL_BREAKPOINT;
  return (
    <Tabs
      screenOptions={{ headerShown: false, lazy: true }}
      sceneContainerStyle={rail ? { paddingStart: RAIL_WIDTH } : undefined}
      tabBar={(props) => <NavBar {...props} />}
    >
      <Tabs.Screen name="index" options={{ title: t("tabs.map") }} />
      <Tabs.Screen name="explore" options={{ title: t("tabs.explore") }} />
      <Tabs.Screen name="departures" options={{ title: t("tabs.departures") }} />
      <Tabs.Screen name="alerts" options={{ title: t("tabs.alerts") }} />
      <Tabs.Screen name="settings" options={{ title: t("tabs.profile") }} />
    </Tabs>
  );
}
