import "../global.css";
import "@/i18n";
import React, { useCallback, useEffect } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import * as SplashScreen from "expo-splash-screen";
import { useReducedMotion } from "react-native-reanimated";
import {
  useFonts,
  ReadexPro_400Regular,
  ReadexPro_500Medium,
  ReadexPro_600SemiBold,
  ReadexPro_700Bold,
} from "@expo-google-fonts/readex-pro";
import { JetBrainsMono_500Medium, JetBrainsMono_700Bold } from "@expo-google-fonts/jetbrains-mono";
import { LanguageProvider } from "@/context/LanguageContext";
import { LocationProvider } from "@/context/LocationContext";
import { FavoritesProvider } from "@/context/FavoritesContext";
import { FavoritesSync } from "@/context/FavoritesSync";
import { NotificationProvider } from "@/context/NotificationContext";
import { ThemeProvider, useTheme } from "@/context/ThemeContext";
import { FontScaleProvider } from "@/context/FontScaleContext";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { ToastProvider } from "@/context/ToastContext";

SplashScreen.preventAutoHideAsync().catch(() => {});

function ThemedStatusBar() {
  const { activeScheme } = useTheme();
  return (
    <StatusBar
      style={activeScheme === "dark" ? "light" : "dark"}
      backgroundColor={activeScheme === "dark" ? "#0C0E11" : "#F1F2EE"}
    />
  );
}

// Waits for the auth check (stored token -> /auth/me) to resolve before
// mounting the Stack, so its initialRouteName can be picked correctly:
// signed-out opens straight on the login screen, signed-in opens on the map.
// Mounting the Stack earlier would lock in the wrong initial route, since
// React Navigation only reads initialRouteName once at mount time.
function AppNavigator({ onReady }: { onReady: () => void }) {
  const { status } = useAuth();
  const { activeScheme } = useTheme();
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (status !== "loading") onReady();
  }, [status, onReady]);

  if (status === "loading") return null;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: reduceMotion ? "fade" : "default",
        contentStyle: { backgroundColor: activeScheme === "dark" ? "#0C0E11" : "#F1F2EE" },
      }}
      initialRouteName={status === "signedOut" ? "auth/index" : "(tabs)"}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="line/[id]" />
      <Stack.Screen name="vehicle/[id]" />
      <Stack.Screen name="directions" />
      <Stack.Screen name="report" />
      <Stack.Screen name="auth/index" />
      <Stack.Screen name="assistant" options={{ presentation: "modal" }} />
      <Stack.Screen name="admin" />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    ReadexPro_400Regular,
    ReadexPro_500Medium,
    ReadexPro_600SemiBold,
    ReadexPro_700Bold,
    JetBrainsMono_500Medium,
    JetBrainsMono_700Bold,
  });

  // A font that fails to load must not block the app: fall back to system faces.
  const fontsReady = fontsLoaded || !!fontError;

  const hideSplash = useCallback(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  if (!fontsReady) return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <FontScaleProvider>
          <LanguageProvider>
            <LocationProvider>
              <AuthProvider>
                <ToastProvider>
                <FavoritesProvider>
                  <NotificationProvider>
                    <FavoritesSync />
                    <ThemedStatusBar />
                    <AppNavigator onReady={hideSplash} />
                  </NotificationProvider>
                </FavoritesProvider>
                </ToastProvider>
              </AuthProvider>
            </LocationProvider>
          </LanguageProvider>
        </FontScaleProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
