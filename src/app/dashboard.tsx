import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { FloatingChatbot } from "@/components/floating-chatbot";
import { MatchPrompt, ProgressBar, card } from "@/components/list-ui";
import { Avatar } from "@/components/ui/avatar";
import { useAppState } from "@/context/app-state";
import { useNavScroll } from "@/context/nav-visibility";
import { DeadlineTag } from "@/components/deadline-tag";
import { useCatalog } from "@/hooks/use-catalog";
import { useToday } from "@/hooks/use-today";
import { isScholarshipOpen, sortByDeadline } from "@/lib/deadline";
import { topCodes } from "@/data/riasec";

const ACTIONS = [
  { label: "Course Match", icon: "compass-outline", route: "/course-match" },
  { label: "Scholarships", icon: "ribbon-outline", route: "/scholarships" },
  { label: "Colleges", icon: "school-outline", route: "/colleges" },
  { label: "Compare", icon: "git-compare-outline", route: "/compare" },
] as const;

function SectionHeader({
  title,
  onSeeAll,
}: {
  title: string;
  onSeeAll: () => void;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 12,
      }}
    >
      <Text style={{ fontSize: 17, fontWeight: "800", color: "#0F172A" }}>
        {title}
      </Text>
      <TouchableOpacity onPress={onSeeAll} hitSlop={10}>
        <Text style={{ fontSize: 13, fontWeight: "600", color: "#2563EB" }}>
          See all
        </Text>
      </TouchableOpacity>
    </View>
  );
}

export default function Dashboard() {
  const nav = useNavScroll();
  const { userName, avatarUrl, profile, hasMatched, savedColleges, savedScholarships } =
    useAppState();
  const { colleges, scholarships, error: catalogError, reload } = useCatalog();
  const savedCount = savedColleges.length + savedScholarships.length;
  const today = useToday();
  // Only scholarships that are still open, closing soonest first.
  const closingSoon = sortByDeadline(
    scholarships.filter((s) => isScholarshipOpen(s, today)),
    today,
  ).slice(0, 3);

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={{ flex: 1, backgroundColor: "#F8FAFF" }}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: nav.bottomPad,
        }}
        {...nav.scrollProps}
        showsVerticalScrollIndicator={false}
      >
        {/* Shown when colleges / scholarships could not be loaded from Supabase */}
        {catalogError ? (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={reload}
            style={{ ...card, marginBottom: 12, backgroundColor: "#FEF2F2", borderColor: "#FECACA" }}
          >
            <Text style={{ fontSize: 13, fontWeight: "700", color: "#B91C1C" }}>
              Could not load the latest colleges and scholarships.
            </Text>
            <Text style={{ fontSize: 12, color: "#B91C1C", marginTop: 2 }}>{catalogError} Tap to try again.</Text>
          </TouchableOpacity>
        ) : null}

        {/* Header */}
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 22,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              flexShrink: 1,
            }}
          >
            <View style={{ flexShrink: 1 }}>
              <Text style={{ fontSize: 14, color: "#64748B" }}>
                Welcome back,
              </Text>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 24,
                  fontWeight: "800",
                  color: "#1E3A8A",
                  letterSpacing: -0.5,
                }}
              >
                {userName}
              </Text>
            </View>
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <TouchableOpacity
              onPress={() => router.push("/saved")}
              accessibilityLabel="Saved items"
              style={{
                width: 44,
                height: 44,
                borderRadius: 14,
                backgroundColor: "#FFFFFF",
                borderWidth: 1,
                borderColor: "#E2E8F0",
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <Ionicons name="bookmark-outline" size={20} color="#2563EB" />
              {savedCount > 0 && (
                <View
                  style={{
                    position: "absolute",
                    top: -4,
                    right: -4,
                    minWidth: 18,
                    height: 18,
                    borderRadius: 9,
                    backgroundColor: "#2563EB",
                    justifyContent: "center",
                    alignItems: "center",
                    paddingHorizontal: 4,
                  }}
                >
                  <Text
                    style={{
                      color: "#FFFFFF",
                      fontSize: 10,
                      fontWeight: "800",
                    }}
                  >
                    {savedCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => router.push("/profile")}
              accessibilityLabel="My profile"
            >
              <Avatar uri={avatarUrl} name={userName} size={44} radius={14} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Hero */}
        {/* <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => router.push("/course-match")}
          style={{
            backgroundColor: "#2563EB",
            borderRadius: 24,
            padding: 22,
            marginBottom: 20,
            shadowColor: "#2563EB",
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.25,
            shadowRadius: 10,
            elevation: 6,
          }}
        >
          <Text
            style={{
              color: "#FFFFFF",
              fontSize: 20,
              fontWeight: "800",
              marginBottom: 6,
            }}
          >
            Not sure where to start?
          </Text>
          <Text
            style={{
              color: "#DBEAFE",
              fontSize: 14,
              lineHeight: 20,
              marginBottom: 16,
            }}
          >
            Tell IskolarNa what you enjoy and get course, college, and
            scholarship options.
          </Text>
          <View
            style={{
              height: 48,
              borderRadius: 14,
              backgroundColor: "#FFFFFF",
              flexDirection: "row",
              alignItems: "center",
              paddingHorizontal: 14,
            }}
          >
            <Ionicons
              name="chatbubble-ellipses-outline"
              size={18}
              color="#2563EB"
            />
            <Text
              style={{
                flex: 1,
                marginLeft: 10,
                color: "#94A3B8",
                fontSize: 14,
              }}
            >
              Describe your interests...
            </Text>
            <Ionicons name="arrow-forward" size={18} color="#2563EB" />
          </View>
        </TouchableOpacity> */}

        {/* Quick actions */}
        {/* <View style={{ flexDirection: 'row', gap: 10, marginBottom: 26 }}>
          {ACTIONS.map((a) => (
            <TouchableOpacity
              key={a.label}
              activeOpacity={0.8}
              onPress={() => router.push(a.route)}
              style={{ ...card, flex: 1, alignItems: 'center', paddingVertical: 16, paddingHorizontal: 8 }}
            >
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 14,
                  backgroundColor: '#EFF6FF',
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginBottom: 8,
                }}
              >
                <Ionicons name={a.icon} size={22} color="#2563EB" />
              </View>
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#334155' }}>{a.label}</Text>
            </TouchableOpacity>
          ))}
        </View> */}

        {/* Interest profile */}
        {hasMatched ? (
          <>
            <SectionHeader
              title="Your interest profile"
              onSeeAll={() => router.push("/profile")}
            />
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => router.push("/profile")}
              style={{ ...card, marginBottom: 26 }}
            >
              <Text
                style={{ fontSize: 12, color: "#64748B", marginBottom: 12 }}
              >
                Top interests: {topCodes(profile).join(" · ")}
              </Text>
              {profile.map((r, i) => (
                <View
                  key={r.code}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: i === profile.length - 1 ? 0 : 12,
                  }}
                >
                  <Text
                    style={{
                      width: 96,
                      fontSize: 13,
                      fontWeight: "600",
                      color: "#334155",
                    }}
                  >
                    {r.label}
                  </Text>
                  <ProgressBar
                    value={r.score}
                    color={r.score >= 60 ? "#2563EB" : "#93C5FD"}
                  />
                  <Text
                    style={{
                      width: 28,
                      textAlign: "right",
                      fontSize: 12,
                      color: "#64748B",
                    }}
                  >
                    {r.score}
                  </Text>
                </View>
              ))}
            </TouchableOpacity>
          </>
        ) : (
          <MatchPrompt style={{ marginBottom: 26 }} />
        )}

        {/* Closing soon */}
        <SectionHeader
          title="Closing soon"
          onSeeAll={() => router.push("/scholarships")}
        />
        <View style={{ ...card, paddingVertical: 6, marginBottom: 26 }}>
          {closingSoon.length === 0 && (
            <Text style={{ fontSize: 13, color: "#64748B", paddingVertical: 14 }}>
              No scholarships are open for applications right now.
            </Text>
          )}
          {closingSoon.map((s, i) => (
            <TouchableOpacity
              key={s.id}
              activeOpacity={0.7}
              onPress={() => router.push(`/scholarship/${s.id}`)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingVertical: 14,
                borderBottomWidth: i === closingSoon.length - 1 ? 0 : 1,
                borderBottomColor: "#EEF2F7",
              }}
            >
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text
                  style={{ fontSize: 14, fontWeight: "700", color: "#0F172A" }}
                >
                  {s.name}
                </Text>
                <Text style={{ fontSize: 12, color: "#64748B", marginTop: 2 }}>
                  {s.grantor}
                </Text>
              </View>
              <DeadlineTag deadline={s.deadline} />
            </TouchableOpacity>
          ))}
        </View>

        {/* Colleges */}
        <SectionHeader
          title="Colleges in Zamboanga del Norte"
          onSeeAll={() => router.push("/colleges")}
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginHorizontal: -20 }}
          contentContainerStyle={{
            paddingHorizontal: 20,
            gap: 12,
            paddingBottom: 8,
          }}
        >
          {colleges.map((c) => (
            <TouchableOpacity
              key={c.id}
              activeOpacity={0.8}
              onPress={() => router.push(`/college/${c.id}`)}
              style={{ ...card, width: 180 }}
            >
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 14,
                  backgroundColor: "#1E3A8A",
                  justifyContent: "center",
                  alignItems: "center",
                  marginBottom: 12,
                }}
              >
                <Text
                  style={{ color: "#FFFFFF", fontSize: 11, fontWeight: "800" }}
                >
                  {c.short}
                </Text>
              </View>
              <Text
                numberOfLines={2}
                style={{
                  fontSize: 14,
                  fontWeight: "700",
                  color: "#0F172A",
                  minHeight: 36,
                }}
              >
                {c.name}
              </Text>
              <Text style={{ fontSize: 12, color: "#64748B", marginTop: 6 }}>
                {c.city} · {c.type}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </ScrollView>

      {/* Draggable chatbot (replaces the Match tab) */}
      <FloatingChatbot />
    </SafeAreaView>
  );
}