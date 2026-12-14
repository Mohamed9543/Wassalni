import React, { createContext, useCallback, useContext, useRef, useState } from "react";
import { View, Text, Pressable } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

type ToastKind = "success" | "error" | "info";
type ToastState = { id: number; kind: ToastKind; message: string } | null;

type ToastContextValue = {
  showToast: (message: string, kind?: ToastKind) => void;
};

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const KIND_CONFIG: Record<ToastKind, { bg: string; icon: keyof typeof MaterialCommunityIcons.glyphMap }> = {
  success: { bg: "#15171C", icon: "check-circle-outline" },
  error: { bg: "#B12F17", icon: "alert-circle-outline" },
  info: { bg: "#15171C", icon: "information-outline" },
};

// App-wide lightweight snackbar: mounted once at the root, callable from
// anywhere via useToast(). Auto-dismisses; tapping it dismisses immediately.
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastState>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idRef = useRef(0);

  const showToast = useCallback((message: string, kind: ToastKind = "success") => {
    idRef.current += 1;
    const id = idRef.current;
    setToast({ id, kind, message });
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 3000);
  }, []);

  const dismiss = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast(null);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast && (
        <View
          pointerEvents="box-none"
          className="absolute left-0 right-0 bottom-0 px-4 pb-24 items-center"
        >
          <Pressable
            onPress={dismiss}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            className="flex-row items-center gap-2.5 rounded-2xl px-4 py-3.5 max-w-[480px] min-h-[48px] border border-white/10"
            style={{
              backgroundColor: KIND_CONFIG[toast.kind].bg,
              shadowColor: "#15171C",
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: 0.18,
              shadowRadius: 16,
              elevation: 6,
            }}
          >
            <MaterialCommunityIcons name={KIND_CONFIG[toast.kind].icon} size={18} color="#FFFFFF" />
            <Text className="text-white font-sans-medium text-label flex-shrink" numberOfLines={2}>
              {toast.message}
            </Text>
          </Pressable>
        </View>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within a ToastProvider");
  return ctx;
}
