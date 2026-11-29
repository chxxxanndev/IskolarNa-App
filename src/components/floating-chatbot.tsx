import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  PanResponder,
  Platform,
  ScrollView,
  type ScrollViewInstance,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import {
  routeFor,
  sendChat,
  type ChatRecommendation,
  type ChatTurn,
} from "@/api/chat";
import { useAppState } from "@/context/app-state";
import { useNavVisibility } from "@/context/nav-visibility";
import { RIASEC_META, topCodes, type RiasecScore } from "@/data/riasec";

const SIZE = 58;
const MARGIN = 12;
/** Movement below this (px) counts as a tap, not a drag. */
const TAP_SLOP = 6;

type Message = {
  id: number;
  from: "bot" | "user";
  text: string;
  /** Tappable suggestions (courses, colleges, scholarships) taken from the database. */
  recs?: ChatRecommendation[];
  /** A RIASEC estimate from the conversation, shown as a card the student can save. */
  riasec?: { scores: RiasecScore[]; confidence: "medium" | "high" };
  /** An error message that can be retried. */
  failed?: boolean;
};

const greeting = (name: string): Message => ({
  id: 0,
  from: "bot",
  text: `Hi ${name}! I'm IskolarNa Assistant. I can help you find out your interest type (RIASEC) and suggest courses, colleges, and scholarships from the IskolarNa database. Where would you like to start?`,
});

const STARTERS = [
  "Help me find my RIASEC type",
  "Recommend courses for me",
  "Which scholarships can I apply for?",
  "Which college fits me?",
];

const REC_ICON = {
  course: "book-outline",
  college: "school-outline",
  scholarship: "ribbon-outline",
} as const;

const REC_LABEL = {
  course: "Course",
  college: "College",
  scholarship: "Scholarship",
} as const;

/** What gets sent to the server: the real conversation only (no greeting, no error notes). */
const toTurns = (list: Message[]): ChatTurn[] =>
  list
    .filter((m) => m.id !== 0 && !m.failed)
    .map((m) => ({ role: m.from === "user" ? "user" : "assistant", text: m.text }));

function RecCard({
  rec,
  onPress,
}: {
  rec: ChatRecommendation;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={`${REC_LABEL[rec.type]}: ${rec.title}. Opens its page.`}
      style={{
        flexDirection: "row",
        gap: 10,
        padding: 10,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: "#BFDBFE",
        backgroundColor: "#FFFFFF",
      }}
    >
      <View
        style={{
          width: 34,
          height: 34,
          borderRadius: 10,
          backgroundColor: "#EFF6FF",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Ionicons name={REC_ICON[rec.type]} size={18} color="#2563EB" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 10, fontWeight: "700", color: "#64748B" }}>
          {REC_LABEL[rec.type].toUpperCase()}
        </Text>
        <Text style={{ fontSize: 13, fontWeight: "800", color: "#0F172A" }}>
          {rec.title}
        </Text>
        {!!rec.subtitle && (
          <Text style={{ fontSize: 11, color: "#64748B", marginTop: 1 }}>
            {rec.subtitle}
          </Text>
        )}
        {!!rec.reason && (
          <Text
            style={{
              fontSize: 12,
              color: "#334155",
              lineHeight: 17,
              marginTop: 4,
            }}
          >
            {rec.reason}
          </Text>
        )}
      </View>
      <View style={{ alignItems: "flex-end", justifyContent: "space-between" }}>
        {rec.matchPercent !== null ? (
          <Text style={{ fontSize: 14, fontWeight: "800", color: "#2563EB" }}>
            {rec.matchPercent}%
          </Text>
        ) : (
          <View />
        )}
        <Ionicons name="chevron-forward" size={16} color="#2563EB" />
      </View>
    </TouchableOpacity>
  );
}

function RiasecCard({
  scores,
  confidence,
  saved,
  onSave,
}: {
  scores: RiasecScore[];
  confidence: "medium" | "high";
  saved: boolean;
  onSave: () => void;
}) {
  const top = topCodes(scores, 3).map((c) => RIASEC_META[c].label);
  return (
    <View
      style={{
        padding: 12,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: "#BFDBFE",
        backgroundColor: "#FFFFFF",
        gap: 6,
      }}
    >
      <Text style={{ fontSize: 13, fontWeight: "800", color: "#0F172A" }}>
        Your interest profile (estimate)
      </Text>
      <Text style={{ fontSize: 11, color: "#64748B" }}>
        Top types: {top.join(" · ")} · {confidence === "high" ? "high" : "medium"} confidence
      </Text>
      {scores.map((s) => (
        <View
          key={s.code}
          style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
        >
          <Text style={{ width: 92, fontSize: 11, color: "#334155" }}>
            {s.code} · {s.label}
          </Text>
          <View
            style={{
              flex: 1,
              height: 6,
              borderRadius: 3,
              backgroundColor: "#E2E8F0",
              overflow: "hidden",
            }}
          >
            <View
              style={{
                width: `${Math.max(4, Math.min(100, s.score))}%`,
                height: 6,
                backgroundColor: "#2563EB",
              }}
            />
          </View>
          <Text
            style={{
              width: 24,
              textAlign: "right",
              fontSize: 11,
              fontWeight: "700",
              color: "#0F172A",
            }}
          >
            {s.score}
          </Text>
        </View>
      ))}
      <TouchableOpacity
        onPress={onSave}
        disabled={saved}
        accessibilityRole="button"
        style={{
          marginTop: 4,
          paddingVertical: 8,
          borderRadius: 12,
          alignItems: "center",
          backgroundColor: saved ? "#DCFCE7" : "#2563EB",
        }}
      >
        <Text
          style={{
            fontSize: 12,
            fontWeight: "700",
            color: saved ? "#166534" : "#FFFFFF",
          }}
        >
          {saved ? "Saved to your profile" : "Save to my profile"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

/**
 * Draggable chatbot bubble (replaces the old "Match" tab). Drag it anywhere; it snaps to the
 * nearest side on release. Tap to open the chat. Replies come from the `iskolar-chat` Supabase Edge
 * Function (Gemini), which answers only from the data in Supabase.
 */
export function FloatingChatbot() {
  const { setProfile, userName } = useAppState();
  const { barHeight } = useNavVisibility();
  const [area, setArea] = useState({ w: 0, h: 0 });
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [messages, setMessages] = useState<Message[]>(() => [greeting(userName)]);
  const [loading, setLoading] = useState(false);
  /** Tap-to-answer suggestions from the latest bot reply. */
  const [quick, setQuick] = useState<string[]>([]);
  /** The RIASEC estimate built up in this chat (sent back so the assistant builds on it). */
  const [chatScores, setChatScores] = useState<RiasecScore[] | null>(null);
  const [savedCards, setSavedCards] = useState<number[]>([]);
  const scroller = useRef<ScrollViewInstance>(null);
  const nextId = useRef(1);

  const pos = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const placed = useRef(false);
  const start = useRef({ x: 0, y: 0 });
  const areaRef = useRef(area);
  areaRef.current = area;
  const barRef = useRef(barHeight);
  barRef.current = barHeight;

  const clamp = (x: number, y: number) => {
    const { w, h } = areaRef.current;
    return {
      x: Math.min(Math.max(x, MARGIN), Math.max(MARGIN, w - SIZE - MARGIN)),
      y: Math.min(Math.max(y, MARGIN), Math.max(MARGIN, h - SIZE - MARGIN)),
    };
  };

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          pos.stopAnimation((v) => {
            start.current = { x: v.x, y: v.y };
          });
        },
        onPanResponderMove: (_, g) => {
          pos.setValue({
            x: start.current.x + g.dx,
            y: start.current.y + g.dy,
          });
        },
        onPanResponderRelease: (_, g) => {
          if (Math.abs(g.dx) < TAP_SLOP && Math.abs(g.dy) < TAP_SLOP) {
            setOpen(true);
            return;
          }
          const c = clamp(start.current.x + g.dx, start.current.y + g.dy);
          // Snap to the closest left/right edge; keep the chosen height.
          const x =
            c.x + SIZE / 2 < areaRef.current.w / 2
              ? MARGIN
              : areaRef.current.w - SIZE - MARGIN;
          Animated.spring(pos, {
            toValue: { x, y: c.y },
            useNativeDriver: false,
            friction: 7,
          }).start();
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pos],
  );

  const scrollDown = () =>
    setTimeout(() => scroller.current?.scrollToEnd({ animated: true }), 50);

  /** Asks the assistant to answer the conversation in `history` (which ends with the student's message). */
  const ask = async (history: Message[]) => {
    setLoading(true);
    setQuick([]);
    const res = await sendChat(toTurns(history), chatScores);
    setLoading(false);

    if (res.error !== null) {
      setMessages([
        ...history,
        { id: nextId.current++, from: "bot", text: res.error, failed: true },
      ]);
      scrollDown();
      return;
    }

    const r = res.data;
    let card: Message["riasec"];
    if (r.riasec) {
      setChatScores(r.riasec);
      if (r.riasecConfidence === "medium" || r.riasecConfidence === "high") {
        card = { scores: r.riasec, confidence: r.riasecConfidence };
      }
    }
    setMessages([
      ...history,
      {
        id: nextId.current++,
        from: "bot",
        text: r.reply,
        recs: r.recommendations.length ? r.recommendations : undefined,
        riasec: card,
      },
    ]);
    setQuick(r.quickReplies);
    scrollDown();
  };

  const send = (raw: string) => {
    const msg = raw.trim();
    if (msg.length < 2 || loading) return;
    const history: Message[] = [
      ...messages,
      { id: nextId.current++, from: "user", text: msg },
    ];
    setMessages(history);
    setText("");
    scrollDown();
    void ask(history);
  };

  const retry = () => {
    if (loading) return;
    const history = messages.filter((m) => !m.failed);
    setMessages(history);
    void ask(history);
  };

  const openRec = (rec: ChatRecommendation) => {
    setOpen(false);
    router.push(routeFor(rec) as never);
  };

  const onLayout = (w: number, h: number) => {
    setArea({ w, h });
    if (!placed.current && w > 0) {
      placed.current = true;
      // Start bottom-right, just above the bottom bar.
      pos.setValue({ x: w - SIZE - MARGIN, y: h - SIZE - barRef.current - 24 });
    }
  };

  return (
    <View
      pointerEvents="box-none"
      onLayout={(e) =>
        onLayout(e.nativeEvent.layout.width, e.nativeEvent.layout.height)
      }
      style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
    >
      {!open && area.w > 0 && (
        <Animated.View
          {...pan.panHandlers}
          accessibilityRole="button"
          accessibilityLabel="Open IskolarNa chatbot. Drag to move."
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: SIZE,
            height: SIZE,
            borderRadius: SIZE / 2,
            backgroundColor: "#2563EB",
            justifyContent: "center",
            alignItems: "center",
            transform: pos.getTranslateTransform(),
            shadowColor: "#1E3A8A",
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.3,
            shadowRadius: 10,
            elevation: 8,
          }}
        >
          <MaterialCommunityIcons
            name="robot-happy-outline"
            size={30}
            color="#FFFFFF"
          />
        </Animated.View>
      )}

      {open && (
        <KeyboardAvoidingView
          pointerEvents="box-none"
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            justifyContent: "flex-end",
          }}
        >
          <View
            style={{
              marginHorizontal: 12,
              marginBottom: barHeight + 12,
              height: Math.min(580, Math.max(320, area.h - barHeight - 60)),
              backgroundColor: "#FFFFFF",
              borderRadius: 22,
              borderWidth: 1,
              borderColor: "#E2E8F0",
              overflow: "hidden",
              shadowColor: "#0F172A",
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.18,
              shadowRadius: 16,
              elevation: 12,
            }}
          >
            {/* Header */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 10,
                paddingHorizontal: 14,
                paddingVertical: 12,
                backgroundColor: "#2563EB",
              }}
            >
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  backgroundColor: "rgba(255,255,255,0.2)",
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <Ionicons name="sparkles" size={18} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={{ color: "#FFFFFF", fontSize: 15, fontWeight: "800" }}
                >
                  IskolarNa Assistant
                </Text>
                <Text style={{ color: "#DBEAFE", fontSize: 11 }}>
                  Courses · Colleges · Scholarships · RIASEC
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setOpen(false)}
                hitSlop={10}
                accessibilityLabel="Close chat"
              >
                <Ionicons name="close" size={22} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {/* Messages */}
            <ScrollView
              ref={scroller}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ padding: 14, gap: 10 }}
              onContentSizeChange={() =>
                scroller.current?.scrollToEnd({ animated: true })
              }
              style={{ flex: 1, backgroundColor: "#F8FAFF" }}
            >
              {messages.map((m) => (
                <View
                  key={m.id}
                  style={{
                    alignItems: m.from === "user" ? "flex-end" : "flex-start",
                  }}
                >
                  <View
                    style={{
                      maxWidth: "85%",
                      paddingHorizontal: 12,
                      paddingVertical: 9,
                      borderRadius: 16,
                      backgroundColor:
                        m.from === "user" ? "#2563EB" : "#FFFFFF",
                      borderWidth: m.from === "user" ? 0 : 1,
                      borderColor: m.failed ? "#FECACA" : "#E2E8F0",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        lineHeight: 19,
                        color:
                          m.from === "user"
                            ? "#FFFFFF"
                            : m.failed
                              ? "#B91C1C"
                              : "#0F172A",
                      }}
                    >
                      {m.text}
                    </Text>
                  </View>

                  {m.failed && (
                    <TouchableOpacity
                      onPress={retry}
                      disabled={loading}
                      style={{
                        marginTop: 6,
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: "#BFDBFE",
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: "700",
                          color: "#2563EB",
                        }}
                      >
                        Try again
                      </Text>
                    </TouchableOpacity>
                  )}

                  {m.riasec && (
                    <View style={{ width: "100%", marginTop: 8 }}>
                      <RiasecCard
                        scores={m.riasec.scores}
                        confidence={m.riasec.confidence}
                        saved={savedCards.includes(m.id)}
                        onSave={() => {
                          setProfile(m.riasec!.scores);
                          setSavedCards((l) => [...l, m.id]);
                        }}
                      />
                    </View>
                  )}

                  {m.recs && (
                    <View style={{ width: "100%", gap: 8, marginTop: 8 }}>
                      {m.recs.map((rec) => (
                        <RecCard
                          key={`${rec.type}:${rec.id}`}
                          rec={rec}
                          onPress={() => openRec(rec)}
                        />
                      ))}
                    </View>
                  )}
                </View>
              ))}

              {loading && (
                <View style={{ alignItems: "flex-start" }}>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 8,
                      paddingHorizontal: 12,
                      paddingVertical: 9,
                      borderRadius: 16,
                      backgroundColor: "#FFFFFF",
                      borderWidth: 1,
                      borderColor: "#E2E8F0",
                    }}
                  >
                    <ActivityIndicator size="small" color="#2563EB" />
                    <Text style={{ fontSize: 13, color: "#64748B" }}>
                      Thinking...
                    </Text>
                  </View>
                </View>
              )}

              {!loading && (messages.length === 1 ? STARTERS : quick).length > 0 && (
                <View
                  style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}
                >
                  {(messages.length === 1 ? STARTERS : quick).map((s) => (
                    <TouchableOpacity
                      key={s}
                      onPress={() => send(s)}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderRadius: 16,
                        backgroundColor: "#EFF6FF",
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: "600",
                          color: "#2563EB",
                        }}
                      >
                        {s}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </ScrollView>

            {/* Input */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
                padding: 10,
                borderTopWidth: 1,
                borderTopColor: "#E2E8F0",
                backgroundColor: "#FFFFFF",
              }}
            >
              <TextInput
                value={text}
                onChangeText={setText}
                onSubmitEditing={() => send(text)}
                returnKeyType="send"
                editable={!loading}
                placeholder="Ask about courses, colleges, scholarships..."
                placeholderTextColor="#94A3B8"
                style={{
                  flex: 1,
                  height: 42,
                  borderRadius: 21,
                  paddingHorizontal: 14,
                  fontSize: 14,
                  color: "#0F172A",
                  backgroundColor: "#F1F5F9",
                }}
              />
              <TouchableOpacity
                onPress={() => send(text)}
                disabled={loading || text.trim().length < 2}
                accessibilityLabel="Send"
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 21,
                  backgroundColor:
                    loading || text.trim().length < 2 ? "#BFDBFE" : "#2563EB",
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <Ionicons name="send" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      )}
    </View>
  );
}