import AsyncStorage from "@react-native-async-storage/async-storage";

type CacheEnvelope<T> = { data: T; savedAt: number };

const PREFIX = "wassalni:cache:";

export async function readCache<T>(key: string): Promise<CacheEnvelope<T> | null> {
  try {
    const raw = await AsyncStorage.getItem(PREFIX + key);
    if (!raw) return null;
    return JSON.parse(raw) as CacheEnvelope<T>;
  } catch {
    return null;
  }
}

export async function writeCache<T>(key: string, data: T): Promise<void> {
  const envelope: CacheEnvelope<T> = { data, savedAt: Date.now() };
  try {
    await AsyncStorage.setItem(PREFIX + key, JSON.stringify(envelope));
  } catch {
    // best-effort cache; ignore storage failures
  }
}
