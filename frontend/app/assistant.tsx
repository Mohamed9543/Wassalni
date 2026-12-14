import React, { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from "react-native";
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { askAssistant } from "@/services/api";
import { Chip, IconButton, ScreenHeader, T, cls, haptic, useLocale, useMotionOK, usePalette } from "@/ui";

type ChatMessage = { id: string; role: "user" | "assistant" | "system"; text: string };

export default function AssistantScreen() {
  const { t } = useTranslation();
  const { isRTL } = useLocale();
  const p = usePalette();
  const motionOK = useMotionOK();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);

  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sending, setSending] = useState(false);
  const [disabled, setDisabled] = useState(false);

  const suggestions = [t("assistant2.s1"), t("assistant2.s2"), t("assistant2.s3")];

  async function ask(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending || disabled) return;
    haptic.tap();
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: "user", text: trimmed }]);
    setQuestion("");
    setSending(true);
    try {
      const res = await askAssistant(trimmed);
      setMessages((prev) => [...prev, { id: `a-${Date.now()}`, role: "assistant", text: res.answer }]);
    } catch (err: any) {
      const code = err?.response?.data?.code;
      let msg = t("assistant.error");
      if (code === "assistant_not_configured") {
        setDisabled(true);
        msg = t("assistant.notConfigured");
      } else if (err?.response?.status === 429) {
        msg = t("assistant.rateLimited");
      }
      setMessages((prev) => [...prev, { id: `s-${Date.now()}`, role: "system", text: msg }]);
    } finally {
      setSending(false);
    }
  }

  useEffect(() => {
    const id = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: motionOK }), 60);
    return () => clearTimeout(id);
  }, [messages.length, sending, motionOK]);

  const entering = motionOK ? FadeIn.duration(180) : undefined;

  return (
    <KeyboardAvoidingView className={`flex-1 ${cls.ground}`} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View className="px-4 pb-2 w-full max-w-[720px] self-center" style={{ paddingTop: insets.top + 8 }}>
        <ScreenHeader back title={t("assistant.title")} subtitle={t("assistant2.subtitle")} />
      </View>

      <ScrollView ref={scrollRef} className="flex-1" contentContainerClassName="px-4 py-4 gap-3 w-full max-w-[720px] self-center grow">
        {messages.length === 0 ? (
          <View className="flex-1 justify-end gap-4 pb-2">
            <View className="gap-2">
              <T variant="title">{t("assistant.emptyTitle")}</T>
              <T tone="ink2">{t("assistant.emptyBody")}</T>
            </View>
            <View className="gap-2">
              {suggestions.map((s) => (
                <Chip key={s} label={s} icon="lightning-bolt-outline" onPress={() => ask(s)} className="self-start h-auto min-h-[44px] py-2" />
              ))}
            </View>
          </View>
        ) : (
          messages.map((m) => (
            <Animated.View key={m.id} entering={entering} className={m.role === "user" ? "items-end" : "items-start"}>
              {m.role === "system" ? (
                <View accessibilityRole="alert" className="flex-row items-start gap-2 max-w-[88%] rounded-2xl px-3.5 py-3 bg-warn-tint dark:bg-warn-night">
                  <MaterialCommunityIcons name="information-outline" size={18} color="#A86400" />
                  <T variant="label" tone="warn" className="flex-1 dark:text-[#F2B45A]">
                    {m.text}
                  </T>
                </View>
              ) : (
                <View
                  className={`max-w-[88%] px-4 py-3 ${
                    m.role === "user"
                      ? "bg-ink dark:bg-night-ink rounded-[18px] rounded-ee-md"
                      : `${cls.stub} border ${cls.rule} rounded-[18px] rounded-es-md`
                  }`}
                >
                  <T className={m.role === "user" ? "text-stub dark:text-night" : ""} selectable>
                    {m.text}
                  </T>
                </View>
              )}
            </Animated.View>
          ))
        )}
        {sending ? <Typing /> : null}
      </ScrollView>

      <View className={`border-t ${cls.rule} ${cls.stub}`} style={{ paddingBottom: Math.max(insets.bottom, 10) }}>
        <View className="flex-row items-end gap-2 px-3 pt-2.5 w-full max-w-[720px] self-center">
          <TextInput
            value={question}
            onChangeText={setQuestion}
            placeholder={t("assistant.placeholder")}
            placeholderTextColor={p.ink3}
            accessibilityLabel={t("assistant.placeholder")}
            editable={!disabled}
            multiline
            maxLength={500}
            onSubmitEditing={() => ask(question)}
            blurOnSubmit
            selectionColor={p.ink}
            style={{ textAlign: isRTL ? "right" : "left", outlineStyle: "none", maxHeight: 120 } as any}
            className={`flex-1 min-h-[48px] rounded-2xl px-4 py-3 font-sans text-body ${cls.ink} ${cls.sunk}`}
          />
          <IconButton
            icon="arrow-up"
            label={t("assistant.send")}
            variant="ink"
            disabled={!question.trim() || sending || disabled}
            onPress={() => ask(question)}
            className={!question.trim() || sending || disabled ? "opacity-40" : ""}
          />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

/** Three dots that pulse in turn; one static row under reduce-motion. */
function Typing() {
  const { t } = useTranslation();
  const motionOK = useMotionOK();
  return (
    <View
      accessible
      accessibilityLabel={t("assistant2.typing")}
      accessibilityLiveRegion="polite"
      className={`self-start flex-row gap-1.5 px-4 py-4 rounded-[18px] rounded-es-md border ${cls.rule} ${cls.stub}`}
    >
      {[0, 1, 2].map((i) => (
        <Dot key={i} delay={i * 160} animate={motionOK} />
      ))}
    </View>
  );
}

function Dot({ delay, animate }: { delay: number; animate: boolean }) {
  const o = useSharedValue(0.35);
  useEffect(() => {
    if (!animate) return;
    o.value = withDelay(delay, withRepeat(withSequence(withTiming(1, { duration: 280 }), withTiming(0.35, { duration: 280 })), -1));
  }, [animate, delay, o]);
  const style = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={style} className="w-2 h-2 rounded-full bg-ink-2 dark:bg-night-ink-2" />;
}

