import React, { useCallback, useRef, useState } from "react";
import { Modal, Pressable, View } from "react-native";
import { useTranslation } from "react-i18next";
import { haptic } from "./foundation";
import { Button, SHADOW, T } from "./primitives";
import { cls } from "./foundation";

type ConfirmOptions = { title: string; body?: string; confirmLabel?: string; destructive?: boolean };

/**
 * Cross-platform confirmation dialog. `Alert.alert` does nothing on web, so
 * destructive admin actions use this instead.
 *
 *   const [confirmUI, confirm] = useConfirm();
 *   if (await confirm({ title, body, destructive: true })) { ... }
 *   return <>{confirmUI}...</>;
 */
export function useConfirm(): [React.ReactNode, (opts: ConfirmOptions) => Promise<boolean>] {
  const { t } = useTranslation();
  const [opts, setOpts] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);

  const ask = useCallback((o: ConfirmOptions) => {
    setOpts(o);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const close = (value: boolean) => {
    if (value && opts?.destructive) haptic.commit();
    resolver.current?.(value);
    resolver.current = null;
    setOpts(null);
  };

  const ui = (
    <Modal visible={!!opts} transparent animationType="fade" onRequestClose={() => close(false)}>
      <Pressable className="flex-1 items-center justify-center px-6 bg-[#0C0E11]/55" onPress={() => close(false)}>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          accessibilityViewIsModal
          accessibilityRole="alert"
          style={SHADOW.float}
          className={`w-full max-w-[400px] rounded-plate p-5 gap-3 ${cls.stub} border ${cls.rule}`}
        >
          <T variant="title">{opts?.title}</T>
          {opts?.body ? <T tone="ink2">{opts.body}</T> : null}
          <View className="flex-row justify-end gap-2.5 mt-3">
            <Button label={t("admin.cancel")} variant="secondary" onPress={() => close(false)} />
            <Button
              label={opts?.confirmLabel ?? t("admin.delete")}
              variant={opts?.destructive ? "danger" : "primary"}
              onPress={() => close(true)}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );

  return [ui, ask];
}
