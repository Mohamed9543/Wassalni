import React, { useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Stack } from "expo-router";
import { useTranslation } from "react-i18next";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { askAssistant } from "@/services/api";

type ChatMessage = { id: string; role: "user" | "assistant" | "system"; text: string };

export default function AssistantScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);

  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sending, setSending] = useState(false);
  const [disabled, setDisabled] = useState(false);

  async function handleAsk() {
    const trimmed = question.trim();
    if (!trimmed || sending) return;

    const userMessage: ChatMessage = { id: `u-${Date.now()}`, role: "user", text: trimmed };
    setMessages((prev) => [...prev, userMessage]);
    setQuestion("");
    setSending(true);

    try {
      const res = await askAssistant(trimmed);
      setMessages((prev) => [...prev, { id: `a-${Date.now()}`, role: "assistant", text: res.answer }]);
    } catch (err: any) {
      const code = err?.response?.data?.code;
      if (code === "assistant_not_configured") {
        setDisabled(true);
        setMessages((prev) => [
          ...prev,
          { id: `s-${Date.now()}`, role: "system", text: t("assistant.notConfigured") },
        ]);
      } else if (err?.response?.status === 429) {
        setMessages((prev) => [...prev, { id: `s-${Date.now()}`, role: "system", text: t("assistant.rateLimited") }]);
      } else {
        setMessages((prev) => [...prev, { id: `s-${Date.now()}`, role: "system", text: t("assistant.error") }]);
      }
    } finally {
      setSending(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-paper dark:bg-night"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={insets.top}
    >
      <Stack.Screen options={{ title: t("assistant.title") }} />

      <ScrollView
        ref={scrollRef}
        className="flex-1 px-4"
        contentContainerStyle={{ paddingTop: 16, paddingBottom: 16, gap: 10 }}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
      >
        {messages.length === 0 && (
          <View className="items-center gap-3 py-10">
            <View className="w-14 h-14 rounded-full bg-lime items-center justify-center">
              <MaterialCommunityIcons name="chat-question-outline" size={26} color="#101010" />
            </View>
            <Text className="text-ink dark:text-paper font-sans-bold text-base text-center">
              {t("assistant.emptyTitle")}
            </Text>
            <Text className="text-muted font-sans text-[0.8125rem] text-center max-w-[260px]">
              {t("assistant.emptyBody")}
            </Text>
          </View>
        )}

        {messages.map((m) => (
          <View
            key={m.id}
            className={
              m.role === "user"
                ? "self-end bg-ink rounded-2xl rounded-br-md px-4 py-3 max-w-[85%]"
                : m.role === "assistant"
                  ? "self-start bg-canvas dark:bg-night-surface rounded-2xl rounded-bl-md px-4 py-3 max-w-[85%]"
                  : "self-center bg-orange/15 border border-orange rounded-2xl px-4 py-2.5 max-w-[90%]"
            }
          >
            <Text
              className={
                m.role === "user"
                  ? "text-paper font-sans text-[0.875rem] leading-5"
                  : m.role === "assistant"
                    ? "text-ink dark:text-paper font-sans text-[0.875rem] leading-5"
                    : "text-ink dark:text-paper font-sans text-[0.7813rem] leading-5 text-center"
              }
            >
              {m.text}
            </Text>
          </View>
        ))}

        {sending && (
          <View className="self-start bg-canvas dark:bg-night-surface rounded-2xl px-4 py-3">
            <ActivityIndicator color="#101010" size="small" />
          </View>
        )}
      </ScrollView>

      <View
        className="flex-row items-end gap-2.5 px-4 pt-2 border-t-2 border-hair dark:border-night-line"
        style={{ paddingBottom: insets.bottom + 12 }}
      >
        <TextInput
          value={question}
          onChangeText={setQuestion}
          placeholder={t("assistant.placeholder")}
          placeholderTextColor="#8A857C"
          accessibilityLabel={t("assistant.placeholder")}
          editable={!disabled}
          multiline
          className="flex-1 bg-canvas dark:bg-night-surface rounded-2xl px-4 py-3 text-ink dark:text-paper font-sans min-h-[48px] max-h-[100px]"
        />
        <Pressable
          onPress={handleAsk}
          disabled={disabled || sending || !question.trim()}
          accessibilityRole="button"
          accessibilityLabel={t("assistant.send")}
          className="bg-ink rounded-full w-12 h-12 items-center justify-center"
          style={{ opacity: disabled || sending || !question.trim() ? 0.5 : 1 }}
        >
          <MaterialCommunityIcons name="arrow-up" size={20} color="#FBFAF7" />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
