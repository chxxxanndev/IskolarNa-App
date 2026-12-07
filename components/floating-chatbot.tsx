import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Animated, Keyboard, LayoutAnimation, PanResponder, Platform, ScrollView, type ScrollViewInstance, Text, TextInput, type TextInputInstance, View, type ViewInstance } from "react-native";
import { TouchableOpacity } from "@/components/ui/touchable";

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

// Input box: grows with the text from one line up to MAX_INPUT_HEIGHT, then scrolls.
const MIN_INPUT_HEIGHT = 44;
const MAX_INPUT_HEIGHT = 128;
/** The server cuts messages at this length (see supabase/functions/iskolar-chat). */
const MAX_LENGTH = 1000;
const COUNTER_FROM = 800;

const BLUE = "#2563EB";
const NAVY = "#1E3A8A";
const INK = "#0F172A";
const MUTED = "#64748B";
const LINE = "#E2E8F0";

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
  text: `Hi ${name}! I'm the IskolarNa Assistant. I can find out your interest type (RIASEC) and suggest courses, colleges and scholarships from the IskolarNa database. Where would you like to start?`,
});

const STARTERS: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  title: string;
  prompt: string;
}[] = [
  { icon: "compass-outline", title: "Find my interest type", prompt: "Help me find my RIASEC type" },
  { icon: "book-outline", title: "Suggest courses", prompt: "Recommend courses for me" },
  { icon: "ribbon-outline", title: "Open scholarships", prompt: "Which scholarships can I apply for?" },
  { icon: "school-outline", title: "Find a college", prompt: "Which college fits me?" },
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

const clamp = (n: number, lo: number, hi: number) => Math.min(Math.max(n, lo), hi);

/** Three bouncing dots while the assistant is working on an answer. */
function TypingDots() {
  const [dots] = useState(() => [0, 1, 2].map(() => new Animated.Value(0.3)));
  useEffect(() => {
    const loops = dots.map((v, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 160),
          Animated.timing(v, { toValue: 1, duration: 320, useNativeDriver: Platform.OS !== "web" }),
          Animated.timing(v, { toValue: 0.3, duration: 320, useNativeDriver: Platform.OS !== "web" }),
          Animated.delay((2 - i) * 160),
        ]),
      ),
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [dots]);
  return (
    <View
      accessibilityLabel="The assistant is typing"
      style={{ flexDirection: "row", alignItems: "center", gap: 5, paddingVertical: 6, paddingHorizontal: 2 }}
    >
      {dots.map((v, i) => (
        <Animated.View
          key={i}
          style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: BLUE, opacity: v }}
        />
      ))}
    </View>
  );
}

function BotAvatar() {
  return (
    <View
      style={{
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: "#DBEAFE",
        justifyContent: "center",
        alignItems: "center",
        marginRight: 8,
      }}
    >
      <Ionicons name="sparkles" size={14} color={BLUE} />
    </View>
  );
}

function RecCard({ rec, onPress }: { rec: ChatRecommendation; onPress: () => void }) {
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={`${REC_LABEL[rec.type]}: ${rec.title}. Opens its page.`}
      style={{
        flexDirection: "row",
        gap: 10,
        padding: 12,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: "#BFDBFE",
        backgroundColor: "#FFFFFF",
      }}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 11,
          backgroundColor: "#EFF6FF",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Ionicons name={REC_ICON[rec.type]} size={19} color={BLUE} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 10, fontWeight: "800", color: MUTED, letterSpacing: 0.4 }}>
          {REC_LABEL[rec.type].toUpperCase()}
        </Text>
        <Text style={{ fontSize: 14, fontWeight: "800", color: INK, marginTop: 1 }}>{rec.title}</Text>
        {!!rec.subtitle && (
          <Text style={{ fontSize: 12, color: MUTED, marginTop: 1 }}>{rec.subtitle}</Text>
        )}
        {!!rec.reason && (
          <Text style={{ fontSize: 12, color: "#334155", lineHeight: 17, marginTop: 5 }}>{rec.reason}</Text>
        )}
      </View>
      <View style={{ alignItems: "flex-end", justifyContent: "space-between" }}>
        {rec.matchPercent !== null ? (
          <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, backgroundColor: "#EFF6FF" }}>
            <Text style={{ fontSize: 12, fontWeight: "800", color: BLUE }}>{rec.matchPercent}%</Text>
          </View>
        ) : (
          <View />
        )}
        <Ionicons name="chevron-forward" size={16} color={BLUE} />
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
        padding: 14,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: "#BFDBFE",
        backgroundColor: "#FFFFFF",
        gap: 8,
      }}
    >
      <Text style={{ fontSize: 14, fontWeight: "800", color: INK }}>Your interest profile (estimate)</Text>
      <Text style={{ fontSize: 12, color: MUTED, lineHeight: 17 }}>
        Top types: {top.join(" · ")} · {confidence === "high" ? "high" : "medium"} confidence
      </Text>
      {scores.map((s) => (
        <View key={s.code} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text style={{ width: 100, fontSize: 11, color: "#334155" }}>
            {s.code} · {s.label}
          </Text>
          <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: LINE, overflow: "hidden" }}>
            <View
              style={{
                width: `${Math.max(4, Math.min(100, s.score))}%`,
                height: 6,
                backgroundColor: BLUE,
              }}
            />
          </View>
          <Text style={{ width: 26, textAlign: "right", fontSize: 11, fontWeight: "700", color: INK }}>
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
          height: 42,
          borderRadius: 12,
          flexDirection: "row",
          gap: 6,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: saved ? "#DCFCE7" : BLUE,
        }}
      >
        <Ionicons
          name={saved ? "checkmark-circle" : "person-add-outline"}
          size={16}
          color={saved ? "#166534" : "#FFFFFF"}
        />
        <Text style={{ fontSize: 13, fontWeight: "700", color: saved ? "#166534" : "#FFFFFF" }}>
          {saved ? "Saved to your profile" : "Save to my profile"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

/**
 * Draggable chatbot bubble. Drag it anywhere; it snaps to the nearest side on release. Tap to open
 * the chat. Replies come from the `iskolar-chat` Supabase Edge Function (Gemini), which answers only
 * from the data in Supabase.
 *
 * Chat experience: the message box grows as you type (up to about 5 lines), Enter sends on the web
 * (Shift+Enter adds a line), the box stays focused while the assistant answers so you can keep typing,
 * the panel lifts above the keyboard on iOS and Android, and long answers scroll to their first line.
 */
export function FloatingChatbot() {
  const { setProfile, userName } = useAppState();
  const { barHeight } = useNavVisibility();
  const [area, setArea] = useState({ w: 0, h: 0 });
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(false);
  const [text, setText] = useState("");
  const [messages, setMessages] = useState<Message[]>(() => [greeting(userName)]);
  const [loading, setLoading] = useState(false);
  /** Tap-to-answer suggestions from the latest bot reply. */
  const [quick, setQuick] = useState<string[]>([]);
  /** The RIASEC estimate built up in this chat (sent back so the assistant builds on it). */
  const [chatScores, setChatScores] = useState<RiasecScore[] | null>(null);
  const [savedCards, setSavedCards] = useState<number[]>([]);
  const [confirmReset, setConfirmReset] = useState(false);
  const [keyboard, setKeyboard] = useState({ open: false, overlap: 0 });
  const [focused, setFocused] = useState(false);

  const rootRef = useRef<ViewInstance>(null);
  const inputRef = useRef<TextInputInstance>(null);
  const scroller = useRef<ScrollViewInstance>(null);
  const nextId = useRef(1);
  /** Top of each message inside the scroll view, so a new answer can be scrolled to its first line. */
  const tops = useRef<Record<number, number>>({});
  const openRef = useRef(open);

  const [pos] = useState(() => new Animated.ValueXY({ x: 0, y: 0 }));
  const placed = useRef(false);
  const start = useRef({ x: 0, y: 0 });
  const areaRef = useRef(area);
  const barRef = useRef(barHeight);
  // Latest values for the drag handlers and async callbacks (refs are only written outside render).
  useEffect(() => {
    areaRef.current = area;
    barRef.current = barHeight;
    openRef.current = open;
  });

  const clampPos = (x: number, y: number) => {
    const { w, h } = areaRef.current;
    return {
      x: clamp(x, MARGIN, Math.max(MARGIN, w - SIZE - MARGIN)),
      y: clamp(y, MARGIN, Math.max(MARGIN, h - SIZE - MARGIN)),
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
          pos.setValue({ x: start.current.x + g.dx, y: start.current.y + g.dy });
        },
        onPanResponderRelease: (_, g) => {
          if (Math.abs(g.dx) < TAP_SLOP && Math.abs(g.dy) < TAP_SLOP) {
            setUnread(false);
            setOpen(true);
            return;
          }
          const c = clampPos(start.current.x + g.dx, start.current.y + g.dy);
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
    [pos],
  );

  // --- Keyboard: lift the panel by exactly the part of the screen the keyboard covers. ----------
  // Measuring against the window works whether the OS resizes the app (Android) or overlays the
  // keyboard (iOS), so the panel is never double-lifted or left hidden behind it.
  useEffect(() => {
    if (Platform.OS === "web") return;
    const ios = Platform.OS === "ios";
    const update = (e: { endCoordinates: { screenY: number; height: number } }) => {
      rootRef.current?.measureInWindow((_x, y, _w, h) => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setKeyboard({ open: true, overlap: Math.max(0, y + h - e.endCoordinates.screenY) });
      });
    };
    const subs = [
      Keyboard.addListener(ios ? "keyboardWillChangeFrame" : "keyboardDidShow", update),
      Keyboard.addListener(ios ? "keyboardWillHide" : "keyboardDidHide", () => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setKeyboard({ open: false, overlap: 0 });
      }),
    ];
    return () => subs.forEach((s) => s.remove());
  }, []);

  // Keep the latest messages in view when the keyboard opens or closes.
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => scroller.current?.scrollToEnd({ animated: true }), 120);
    return () => clearTimeout(t);
  }, [keyboard.open, open]);

  // Web: textareas do not grow on their own, so size the box to its text.
  useEffect(() => {
    if (Platform.OS !== "web" || !open) return;
    const el = inputRef.current as unknown as HTMLTextAreaElement | null;
    if (!el?.style) return;
    el.style.height = "auto";
    el.style.height = `${clamp(el.scrollHeight, MIN_INPUT_HEIGHT, MAX_INPUT_HEIGHT)}px`;
  }, [text, open]);

  const scrollToEnd = useCallback(() => {
    setTimeout(() => scroller.current?.scrollToEnd({ animated: true }), 60);
  }, []);

  /** Scrolls so the first line of a (possibly long) answer is at the top, not its last card. */
  const scrollToMessage = (id: number) => {
    setTimeout(() => {
      const y = tops.current[id];
      if (y === undefined) scroller.current?.scrollToEnd({ animated: true });
      else scroller.current?.scrollTo({ y: Math.max(0, y - 8), animated: true });
    }, 120);
  };

  /** Asks the assistant to answer the conversation in `history` (which ends with the student's message). */
  const ask = async (history: Message[]) => {
    setLoading(true);
    setQuick([]);
    scrollToEnd();
    const res = await sendChat(toTurns(history), chatScores);
    setLoading(false);
    if (!openRef.current) setUnread(true);

    const id = nextId.current++;
    if (res.error !== null) {
      setMessages([...history, { id, from: "bot", text: res.error, failed: true }]);
      scrollToMessage(id);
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
        id,
        from: "bot",
        text: r.reply,
        recs: r.recommendations.length ? r.recommendations : undefined,
        riasec: card,
      },
    ]);
    setQuick(r.quickReplies);
    scrollToMessage(id);
  };

  const send = (raw: string) => {
    const msg = raw.trim();
    if (!msg || loading) return;
    const history: Message[] = [...messages, { id: nextId.current++, from: "user", text: msg }];
    setMessages(history);
    setText("");
    setConfirmReset(false);
    scrollToEnd();
    void ask(history);
  };

  const retry = () => {
    if (loading) return;
    const history = messages.filter((m) => !m.failed);
    setMessages(history);
    void ask(history);
  };

  const newChat = () => {
    setMessages([greeting(userName)]);
    setQuick([]);
    setChatScores(null);
    setSavedCards([]);
    setText("");
    setConfirmReset(false);
    tops.current = {};
    nextId.current = 1;
  };

  const openRec = (rec: ChatRecommendation) => {
    Keyboard.dismiss();
    setOpen(false);
    router.push(routeFor(rec) as never);
  };

  const close = () => {
    Keyboard.dismiss();
    setOpen(false);
  };

  const onLayout = (w: number, h: number) => {
    setArea({ w, h });
    if (w <= 0) return;
    if (!placed.current) {
      placed.current = true;
      // Start bottom-right, just above the bottom bar.
      pos.setValue({ x: w - SIZE - MARGIN, y: h - SIZE - barRef.current - 24 });
    } else if (!keyboard.open) {
      // The screen changed size (rotation, window resize): keep the bubble on screen.
      pos.stopAnimation((v) => {
        const c = clampPos(v.x, v.y);
        pos.setValue({ x: c.x + SIZE / 2 < w / 2 ? MARGIN : w - SIZE - MARGIN, y: c.y });
      });
    }
  };

  // --- Layout numbers -------------------------------------------------------------------------
  const bottomInset = keyboard.open ? keyboard.overlap + 8 : barHeight + 12;
  const roomAbove = Math.max(0, area.h - bottomInset - 8);
  // With the keyboard up the panel fills the room left; otherwise it is a comfortable sheet.
  const panelHeight = keyboard.open ? Math.max(260, roomAbove) : Math.min(640, Math.max(360, roomAbove));
  const canSend = !loading && text.trim().length > 0;
  const showStarters = messages.length === 1 && !loading;
  const quickReplies = !loading && messages.length > 1 ? quick : [];

  return (
    <View
      ref={rootRef}
      pointerEvents="box-none"
      onLayout={(e) => onLayout(e.nativeEvent.layout.width, e.nativeEvent.layout.height)}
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
            backgroundColor: BLUE,
            justifyContent: "center",
            alignItems: "center",
            transform: pos.getTranslateTransform(),
            shadowColor: NAVY,
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.3,
            shadowRadius: 10,
            elevation: 8,
          }}
        >
          <MaterialCommunityIcons name="robot-happy-outline" size={30} color="#FFFFFF" />
          {unread && (
            <View
              style={{
                position: "absolute",
                top: 2,
                right: 2,
                width: 14,
                height: 14,
                borderRadius: 7,
                backgroundColor: "#EF4444",
                borderWidth: 2,
                borderColor: "#FFFFFF",
              }}
            />
          )}
        </Animated.View>
      )}

      {open && (
        <View
          pointerEvents="box-none"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            justifyContent: "flex-end",
            paddingHorizontal: 12,
            paddingBottom: bottomInset,
          }}
        >
          <View
            accessibilityViewIsModal
            style={{
              width: "100%",
              maxWidth: 480,
              alignSelf: "flex-end",
              height: panelHeight,
              backgroundColor: "#FFFFFF",
              borderRadius: 24,
              borderWidth: 1,
              borderColor: LINE,
              overflow: "hidden",
              shadowColor: INK,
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
                gap: 12,
                paddingHorizontal: 16,
                paddingVertical: 12,
                backgroundColor: BLUE,
              }}
            >
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  backgroundColor: "rgba(255,255,255,0.2)",
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <Ionicons name="sparkles" size={19} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "800" }}>IskolarNa Assistant</Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginTop: 1 }}>
                  <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: "#4ADE80" }} />
                  <Text style={{ color: "#DBEAFE", fontSize: 11 }}>Answers from IskolarNa data</Text>
                </View>
              </View>
              {messages.length > 1 && (
                <TouchableOpacity
                  onPress={() => setConfirmReset((v) => !v)}
                  hitSlop={10}
                  accessibilityLabel="Start a new chat"
                  style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: "rgba(255,255,255,0.18)", justifyContent: "center", alignItems: "center" }}
                >
                  <Ionicons name="create-outline" size={18} color="#FFFFFF" />
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={close}
                hitSlop={10}
                accessibilityLabel="Close chat"
                style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: "rgba(255,255,255,0.18)", justifyContent: "center", alignItems: "center" }}
              >
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {confirmReset && (
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                  paddingHorizontal: 16,
                  paddingVertical: 10,
                  backgroundColor: "#FFFBEB",
                  borderBottomWidth: 1,
                  borderBottomColor: "#FDE68A",
                }}
              >
                <Text style={{ flex: 1, fontSize: 12, color: "#92400E", fontWeight: "600" }}>
                  Start a new chat? This clears the current one.
                </Text>
                <TouchableOpacity onPress={() => setConfirmReset(false)} hitSlop={8}>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: MUTED }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={newChat} hitSlop={8}>
                  <Text style={{ fontSize: 12, fontWeight: "800", color: BLUE }}>New chat</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Messages */}
            <ScrollView
              ref={scroller}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
              contentContainerStyle={{ padding: 14, gap: 12 }}
              showsVerticalScrollIndicator={false}
              style={{ flex: 1, backgroundColor: "#F8FAFF" }}
            >
              {messages.map((m) => (
                <View
                  key={m.id}
                  onLayout={(e) => {
                    tops.current[m.id] = e.nativeEvent.layout.y;
                  }}
                  style={{ alignItems: m.from === "user" ? "flex-end" : "flex-start" }}
                >
                  <View style={{ flexDirection: "row", alignItems: "flex-end", maxWidth: "92%" }}>
                    {m.from === "bot" && <BotAvatar />}
                    <View
                      style={{
                        flexShrink: 1,
                        paddingHorizontal: 14,
                        paddingVertical: 10,
                        borderRadius: 18,
                        borderBottomLeftRadius: m.from === "bot" ? 6 : 18,
                        borderBottomRightRadius: m.from === "user" ? 6 : 18,
                        backgroundColor: m.from === "user" ? BLUE : m.failed ? "#FEF2F2" : "#FFFFFF",
                        borderWidth: m.from === "user" ? 0 : 1,
                        borderColor: m.failed ? "#FECACA" : LINE,
                      }}
                    >
                      <Text
                        selectable
                        style={{
                          fontSize: 14,
                          lineHeight: 21,
                          color: m.from === "user" ? "#FFFFFF" : m.failed ? "#B91C1C" : INK,
                        }}
                      >
                        {m.text}
                      </Text>
                    </View>
                  </View>

                  {m.failed && (
                    <TouchableOpacity
                      onPress={retry}
                      disabled={loading}
                      accessibilityRole="button"
                      accessibilityLabel="Try sending again"
                      style={{
                        marginTop: 8,
                        marginLeft: 36,
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 6,
                        paddingHorizontal: 14,
                        paddingVertical: 8,
                        borderRadius: 14,
                        borderWidth: 1,
                        borderColor: "#BFDBFE",
                        backgroundColor: "#FFFFFF",
                      }}
                    >
                      <Ionicons name="refresh" size={14} color={BLUE} />
                      <Text style={{ fontSize: 13, fontWeight: "700", color: BLUE }}>Try again</Text>
                    </TouchableOpacity>
                  )}

                  {m.riasec && (
                    <View style={{ width: "100%", marginTop: 10 }}>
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
                    <View style={{ width: "100%", gap: 8, marginTop: 10 }}>
                      {m.recs.map((rec) => (
                        <RecCard key={`${rec.type}:${rec.id}`} rec={rec} onPress={() => openRec(rec)} />
                      ))}
                    </View>
                  )}
                </View>
              ))}

              {showStarters && (
                <View style={{ gap: 8 }}>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: MUTED, marginLeft: 2 }}>Try asking</Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                    {STARTERS.map((s) => (
                      <TouchableOpacity
                        key={s.title}
                        activeOpacity={0.8}
                        onPress={() => send(s.prompt)}
                        accessibilityRole="button"
                        accessibilityLabel={s.prompt}
                        style={{
                          flexGrow: 1,
                          flexBasis: "46%",
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 10,
                          padding: 12,
                          borderRadius: 14,
                          backgroundColor: "#FFFFFF",
                          borderWidth: 1,
                          borderColor: "#DBEAFE",
                        }}
                      >
                        <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: "#EFF6FF", justifyContent: "center", alignItems: "center" }}>
                          <Ionicons name={s.icon} size={17} color={BLUE} />
                        </View>
                        <Text style={{ flex: 1, fontSize: 13, fontWeight: "700", color: NAVY, lineHeight: 17 }}>{s.title}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}

              {loading && (
                <View style={{ flexDirection: "row", alignItems: "flex-end" }}>
                  <BotAvatar />
                  <View
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                      borderRadius: 18,
                      borderBottomLeftRadius: 6,
                      backgroundColor: "#FFFFFF",
                      borderWidth: 1,
                      borderColor: LINE,
                    }}
                  >
                    <TypingDots />
                  </View>
                </View>
              )}
            </ScrollView>

            {/* Quick replies: always within reach above the message box */}
            {quickReplies.length > 0 && (
              <View style={{ backgroundColor: "#F8FAFF", borderTopWidth: 1, borderTopColor: "#EEF2F7" }}>
                <ScrollView
                  horizontal
                  keyboardShouldPersistTaps="handled"
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ paddingHorizontal: 14, paddingVertical: 10, gap: 8 }}
                >
                  {quickReplies.map((s) => (
                    <TouchableOpacity
                      key={s}
                      activeOpacity={0.8}
                      onPress={() => send(s)}
                      accessibilityRole="button"
                      style={{
                        paddingHorizontal: 14,
                        height: 36,
                        justifyContent: "center",
                        borderRadius: 18,
                        backgroundColor: "#FFFFFF",
                        borderWidth: 1,
                        borderColor: "#BFDBFE",
                      }}
                    >
                      <Text style={{ fontSize: 13, fontWeight: "600", color: BLUE }}>{s}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Message box */}
            <View
              style={{
                paddingHorizontal: 12,
                paddingTop: 10,
                paddingBottom: 12,
                borderTopWidth: 1,
                borderTopColor: LINE,
                backgroundColor: "#FFFFFF",
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8 }}>
                <View
                  style={{
                    flex: 1,
                    borderRadius: 22,
                    borderWidth: 1.5,
                    borderColor: focused ? BLUE : "transparent",
                    backgroundColor: "#F1F5F9",
                    paddingHorizontal: 16,
                    justifyContent: "center",
                  }}
                >
                  <TextInput
                    ref={inputRef}
                    value={text}
                    onChangeText={setText}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    onKeyPress={(e) => {
                      // Web: Enter sends, Shift+Enter makes a new line.
                      const ev = e.nativeEvent as unknown as { key: string; shiftKey?: boolean };
                      if (Platform.OS === "web" && ev.key === "Enter" && !ev.shiftKey) {
                        e.preventDefault();
                        send(text);
                      }
                    }}
                    multiline
                    maxLength={MAX_LENGTH}
                    scrollEnabled
                    textAlignVertical="center"
                    placeholder="Ask about courses, colleges, scholarships..."
                    placeholderTextColor="#94A3B8"
                    accessibilityLabel="Message"
                    style={{
                      minHeight: MIN_INPUT_HEIGHT - 3,
                      maxHeight: MAX_INPUT_HEIGHT,
                      paddingTop: Platform.OS === "ios" ? 12 : 10,
                      paddingBottom: Platform.OS === "ios" ? 12 : 10,
                      fontSize: 15,
                      lineHeight: 20,
                      color: INK,
                      // Web: no outline ring, the border above shows focus.
                      ...(Platform.OS === "web" ? ({ outlineStyle: "none", resize: "none" } as object) : null),
                    }}
                  />
                </View>
                <TouchableOpacity
                  onPress={() => send(text)}
                  disabled={!canSend}
                  accessibilityRole="button"
                  accessibilityLabel={loading ? "Waiting for the answer" : "Send"}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    backgroundColor: canSend ? BLUE : "#BFDBFE",
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Ionicons name="arrow-up" size={22} color="#FFFFFF" />
                  )}
                </TouchableOpacity>
              </View>
              {text.length >= COUNTER_FROM && (
                <Text
                  style={{
                    alignSelf: "flex-end",
                    marginTop: 6,
                    marginRight: 54,
                    fontSize: 11,
                    color: text.length >= MAX_LENGTH ? "#B91C1C" : MUTED,
                  }}
                >
                  {text.length}/{MAX_LENGTH}
                </Text>
              )}
            </View>
          </View>
        </View>
      )}
    </View>
  );
}
