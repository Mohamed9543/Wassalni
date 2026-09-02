import "../global.css";
import "@/i18n";
import React, { useCallback, useEffect } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import * as SplashScreen from "expo-splash-screen";
import {
  useFonts as useSpaceGrotesk,
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
} from "@expo-google-fonts/space-grotesk";
import {
  useFonts as useJetBrainsMono,
  JetBrainsMono_400Regular,
  JetBrainsMono_500Medium,
  JetBrainsMono_700Bold,
} from "@expo-google-fonts/jetbrains-mono";
import { LanguageProvider } from "@/context/LanguageContext";
import { LocationProvider } from "@/context/LocationContext";
import { FavoritesProvider } from "@/context/FavoritesContext";
import { FavoritesSync } from "@/context/FavoritesSync";
import { NotificationProvider } from "@/context/NotificationContext";
import { ThemeProvider, useTheme } from "@/context/ThemeContext";
import { FontScaleProvider } from "@/context/FontScaleContext";
import { AuthProvider } from "@/context/AuthContext";

SplashScreen.preventAutoHideAsync().catch(() => {});

function ThemedStatusBar() {
  const { activeScheme } = useTheme();
  return (
    <StatusBar
      style={activeScheme === "dark" ? "light" : "dark"}
      backgroundColor={activeScheme === "dark" ? "#0E0E0E" : "#FBFAF7"}
    />
  );
}

export default function RootLayout() {
  const [spaceGroteskLoaded] = useSpaceGrotesk({
    SpaceGrotesk_400Regular,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
  });
  const [jetBrainsMonoLoaded] = useJetBrainsMono({
    JetBrainsMono_400Regular,
    JetBrainsMono_500Medium,
    JetBrainsMono_700Bold,
  });

  const fontsReady = spaceGroteskLoaded && jetBrainsMonoLoaded;

  const onLayoutRootView = useCallback(async () => {
    if (fontsReady) await SplashScreen.hideAsync();
  }, [fontsReady]);

  useEffect(() => {
    onLayoutRootView();
  }, [onLayoutRootView]);

  if (!fontsReady) return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <FontScaleProvider>
          <LanguageProvider>
            <LocationProvider>
              <AuthProvider>
                <FavoritesProvider>
                  <NotificationProvider>
                    <FavoritesSync />
                    <ThemedStatusBar />
                    <Stack screenOptions={{ headerShown: false }}>
                      <Stack.Screen name="(tabs)" />
                      <Stack.Screen name="line/[id]" options={{ headerShown: true, headerTintColor: "#101010" }} />
                      <Stack.Screen
                        name="vehicle/[id]"
                        options={{ headerShown: true, headerTintColor: "#101010" }}
                      />
                      <Stack.Screen name="directions" options={{ headerShown: true, headerTintColor: "#101010" }} />
                      <Stack.Screen name="auth/index" options={{ presentation: "modal" }} />
                      <Stack.Screen
                        name="assistant"
                        options={{ headerShown: true, headerTintColor: "#101010", presentation: "modal" }}
                      />
                      <Stack.Screen name="admin/index" options={{ headerShown: true, headerTintColor: "#101010" }} />
                      <Stack.Screen
                        name="admin/reports"
                        options={{ headerShown: true, headerTintColor: "#101010" }}
                      />
                      <Stack.Screen name="admin/lines" options={{ headerShown: true, headerTintColor: "#101010" }} />
                      <Stack.Screen
                        name="admin/vehicles"
                        options={{ headerShown: true, headerTintColor: "#101010" }}
                      />
                      <Stack.Screen name="admin/users" options={{ headerShown: true, headerTintColor: "#101010" }} />
                    </Stack>
                  </NotificationProvider>
                </FavoritesProvider>
              </AuthProvider>
            </LocationProvider>
          </LanguageProvider>
        </FontScaleProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
