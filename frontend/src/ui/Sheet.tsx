import React, { useEffect, useRef, useState } from "react";
import { Pressable, View, LayoutChangeEvent } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { useTranslation } from "react-i18next";
import { cls, haptic, useMotionOK } from "./foundation";
import { SHADOW } from "./primitives";

/**
 * Map bottom sheet with two detents. `peek` is always visible; `children`
 * appear below it when expanded. The sheet has a fixed height and moves by
 * transform only, so nothing re-lays-out while it travels.
 * Without a gesture library the handle toggles on tap (and is a real button
 * for screen readers).
 */
export function Sheet({
  height,
  expanded,
  onToggle,
  peek,
  children,
  bottomOffset = 0,
}: {
  height: number;
  expanded: boolean;
  onToggle: (next: boolean) => void;
  peek: React.ReactNode;
  children: React.ReactNode;
  bottomOffset?: number;
}) {
  const { t } = useTranslation();
  const motionOK = useMotionOK();
  const [peekH, setPeekH] = useState(0);
  const y = useSharedValue(height);
  const collapsedY = Math.max(0, height - peekH);

  // First placement is instant: the sheet is part of the screen, not an event,
  // so it should be there on first paint instead of sliding in late.
  const placed = useRef(false);

  useEffect(() => {
    if (!peekH) return;
    const target = expanded ? 0 : collapsedY;
    if (!placed.current) {
      placed.current = true;
      y.value = target;
      return;
    }
    y.value = motionOK
      ? withSpring(target, { damping: 26, stiffness: 300, mass: 0.9, overshootClamping: true })
      : withTiming(target, { duration: 0 });
  }, [expanded, collapsedY, peekH, motionOK, y]);

  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));

  return (
    <Animated.View
      style={[{ position: "absolute", left: 0, right: 0, bottom: bottomOffset, height }, SHADOW.float, style]}
      className={`${cls.stub} rounded-t-sheet border-t ${cls.rule}`}
    >
      <View onLayout={(e: LayoutChangeEvent) => setPeekH(Math.ceil(e.nativeEvent.layout.height))}>
        <Pressable
          onPress={() => {
            haptic.commit();
            onToggle(!expanded);
          }}
          accessibilityRole="button"
          accessibilityLabel={expanded ? t("map.collapse") : t("map.expand")}
          accessibilityState={{ expanded }}
          className="items-center pt-2.5 pb-2 min-h-[28px]"
          hitSlop={{ top: 8, bottom: 4 }}
        >
          <View className="w-10 h-1.5 rounded-full bg-perf dark:bg-night-rule" />
        </Pressable>
        {peek}
      </View>
      <View className="flex-1" accessibilityElementsHidden={!expanded} importantForAccessibility={expanded ? "auto" : "no-hide-descendants"}>
        {children}
      </View>
    </Animated.View>
  );
}
