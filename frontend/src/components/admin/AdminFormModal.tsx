import React from "react";
import { View, Pressable, Modal, KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { useTranslation } from "react-i18next";
import { useAdminShell } from "@/context/AdminShellContext";
import { IconButton, SHADOW, T, cls } from "@/ui";

// Create/edit forms: a centred card on wide screens, a bottom sheet on narrow
// ones, so the list behind stays in view. Backdrop tap dismisses.
export function AdminFormModal({
  visible,
  onClose,
  title,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  const { t } = useTranslation();
  const { isWide } = useAdminShell();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        className="flex-1 bg-[#0C0E11]/55"
        style={{ justifyContent: isWide ? "center" : "flex-end" }}
        onPress={onClose}
        accessibilityLabel={t("common.close")}
      >
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <Pressable
            onPress={(e) => e.stopPropagation()}
            accessibilityViewIsModal
            className={`${cls.stub} border ${cls.rule}`}
            style={[
              SHADOW.float,
              isWide
                ? { alignSelf: "center", width: 460, borderRadius: 18, maxHeight: "88%" }
                : { borderTopLeftRadius: 26, borderTopRightRadius: 26, maxHeight: "90%" },
            ]}
          >
            <View className="flex-row items-center justify-between ps-5 pe-2 pt-3 pb-1">
              <T variant="title" accessibilityRole="header">
                {title}
              </T>
              <IconButton icon="close" label={t("common.close")} onPress={onClose} />
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="px-5 pb-6 gap-3.5">
              {children}
            </ScrollView>
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
}
