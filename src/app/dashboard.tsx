import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useState } from "react";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { DeadlineTag } from "@/components/deadline-tag";
import { FloatingChatbot } from "@/components/floating-chatbot";
import { MatchPrompt, ProgressBar, card } from "@/components/list-ui";
import { Avatar } from "@/components/ui/avatar";
import { Reveal } from "@/components/ui/motion";
import { TouchableOpacity, haptic } from "@/components/ui/touchable";
import { useAppState } from "@/context/app-state";
import { useNavScroll } from "@/context/nav-visibility";
import { topCodes } from "@/data/riasec";
import { useCatalog } from "@/hooks/use-catalog";
import { useToday } from "@/hooks/use-today";
import { isScholarshipOpen, sortByDeadline } from "@/lib/deadline";

const ACTIONS = [
  { label: "Course Match", icon: "compass-outline", route: "/course-match" },
  { label: "Scholarships", icon: "ribbon-outline", route: "/scholarships" },
  { label: "Colleges", icon: "school-outline", route: "/colleges" },
  { label: "Compare", icon: "git-compare-outline", route: "/compare" },
] as const;

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning,";
  if (h < 18) return "Good afternoon,";
  return "Good evening,";
}

function SectionHeader({ title, onSeeAll }: { title: string; onSeeAll: () => void }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
      <Text style={{ flex: 1, paddingRight: 12, fontSize: 18, fontWeight: "800", color: "#211D3E", letterSpacing: -0.4 }}>{title}</Text>
      <TouchableOpacity
        onPress={onSeeAll}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={`See all ${title}`}
        style={{ flexDirection: "row", alignItems: "center", gap: 2, backgroundColor: "#EEEAFE", paddingLeft: 12, paddingRight: 8, paddingVertical: 6, borderRadius: 14 }}
      >
        <Text style={{ fontSize: 12, fontWeight: "800", color: "#4532AF" }}>See all</Text>
        <Ionicons name="chevron-forward" size={14} color="#4532AF" />
      </TouchableOpacity>
    </View>
  );
}

export default function Dashboard() {
  const nav = useNavScroll();
  const { userName, avatarUrl, profile, hasMatched, savedColleges, savedScholarships } = useAppState();
  const { colleges, scholarships, error: catalogError, reload } = useCatalog();
  const savedCount = savedColleges.length + savedScholarships.length;
  const today = useToday();
  const [refreshing, setRefreshing] = useState(false);

  // Only scholarships that are still open, closing soonest first.
  const closingSoon = sortByDeadline(
    scholarships.filter((s) => isScholarshipOpen(s, today)),
    today,
  ).slice(0, 3);

  const onRefresh = () => {
    haptic("tap");
    setRefreshing(true);
    reload();
    setTimeout(() => setRefreshing(false), 900);
  };

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={{ flex: 1, backgroundColor: "#F7F6FC" }}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 18,
          paddingBottom: nav.bottomPad,
          width: "100%",
          maxWidth: 1000,
          alignSelf: "center",
        }}
        {...nav.scrollProps}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#513BC6" colors={["#513BC6", "#2563EB"]} progressBackgroundColor="#FFFFFF" />
        }
      >
        {/* Shown when colleges / scholarships could not be loaded from Supabase */}
        {catalogError ? (
          <TouchableOpacity
            onPress={reload}
            style={{ ...card, marginBottom: 12, backgroundColor: "#FEF2F2", borderColor: "#FECACA" }}
          >
            <Text style={{ fontSize: 13, fontWeight: "700", color: "#B91C1C" }}>Could not load the latest colleges and scholarships.</Text>
            <Text style={{ fontSize: 12, color: "#B91C1C", marginTop: 2 }}>{catalogError} Tap to try again.</Text>
          </TouchableOpacity>
        ) : null}

        {/* Header */}
        <Reveal index={0} style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 22 }}>
          <View style={{ flexShrink: 1 }}>
            <Text style={{ fontSize: 14, color: "#6D6982", fontWeight: "600" }}>{greeting()}</Text>
            <Text numberOfLines={1} style={{ fontSize: 26, fontWeight: "800", color: "#1E3A8A", letterSpacing: -0.7 }}>
              {userName}
            </Text>
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <TouchableOpacity
              onPress={() => router.push("/saved")}
              haptic="tick"
              accessibilityLabel="Saved items"
              style={{
                width: 46,
                height: 46,
                borderRadius: 23,
                backgroundColor: "#FFFFFF",
                justifyContent: "center",
                alignItems: "center",
                shadowColor: "#30295D",
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.1,
                shadowRadius: 10,
                elevation: 3,
              }}
            >
              <Ionicons name="bookmark-outline" size={20} color="#513BC6" />
              {savedCount > 0 && (
                <View
                  style={{
                    position: "absolute",
                    top: -2,
                    right: -2,
                    minWidth: 19,
                    height: 19,
                    borderRadius: 10,
                    backgroundColor: "#513BC6",
                    borderWidth: 2,
                    borderColor: "#F7F6FC",
                    justifyContent: "center",
                    alignItems: "center",
                    paddingHorizontal: 3,
                  }}
                >
                  <Text style={{ color: "#FFFFFF", fontSize: 10, fontWeight: "800" }}>{savedCount}</Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => router.push("/profile")}
              haptic="tick"
              accessibilityLabel="My profile"
              style={{ borderRadius: 23, borderWidth: 2, borderColor: "#FFFFFF", shadowColor: "#30295D", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.14, shadowRadius: 10, elevation: 4 }}
            >
              <Avatar uri={avatarUrl} name={userName} size={42} radius={21} />
            </TouchableOpacity>
          </View>
        </Reveal>

        {/* Hero */}
        <Reveal index={1} style={{ marginBottom: 28 }}>
          <LinearGradient
            colors={["#6C57D8", "#513BC6", "#4532AF"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              borderRadius: 28,
              padding: 24,
              overflow: "hidden",
              shadowColor: "#513BC6",
              shadowOffset: { width: 0, height: 14 },
              shadowOpacity: 0.35,
              shadowRadius: 22,
              elevation: 10,
            }}
          >
            <View style={{ position: "absolute", width: 210, height: 210, borderRadius: 105, borderWidth: 34, borderColor: "rgba(255,255,255,0.10)", right: -70, top: -75 }} />
            <View style={{ position: "absolute", width: 120, height: 120, borderRadius: 60, borderWidth: 22, borderColor: "rgba(216,245,139,0.16)", right: 40, bottom: -62 }} />
            <View style={{ alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#D8F58B", paddingHorizontal: 11, paddingVertical: 6, borderRadius: 20, marginBottom: 16 }}>
              <Ionicons name="sparkles" size={12} color="#293B17" />
              <Text style={{ color: "#293B17", fontSize: 10, fontWeight: "800", letterSpacing: 0.7 }}>YOUR FUTURE, YOUR RULES</Text>
            </View>
            <Text style={{ color: "#FFFFFF", fontSize: 28, fontWeight: "800", letterSpacing: -0.9, lineHeight: 33, maxWidth: 340 }}>Your next chapter starts here.</Text>
            <Text style={{ color: "#E4DEFF", fontSize: 14, lineHeight: 21, marginTop: 8, maxWidth: 390 }}>Find the opportunities that match your goals.</Text>
            <TouchableOpacity
              onPress={() => router.push("/course-match")}
              haptic="tap"
              accessibilityRole="button"
              style={{ alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#FFFFFF", borderRadius: 16, paddingHorizontal: 17, paddingVertical: 12, marginTop: 20 }}
            >
              <Text style={{ color: "#4532AF", fontWeight: "800", fontSize: 13 }}>Explore your match</Text>
              <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: "#EEEAFE", alignItems: "center", justifyContent: "center" }}>
                <Ionicons name="arrow-forward" size={14} color="#4532AF" />
              </View>
            </TouchableOpacity>
          </LinearGradient>
        </Reveal>

        {/* Quick actions */}
        <Reveal index={2}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 13 }}>
            <View>
              <Text style={{ fontSize: 18, fontWeight: "800", color: "#211D3E", letterSpacing: -0.4 }}>Your next move</Text>
              <Text style={{ fontSize: 12, color: "#6D6982", marginTop: 3 }}>A shortcut to what matters</Text>
            </View>
            <Ionicons name="sparkles" size={19} color="#7764DB" />
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 28 }}>
            {ACTIONS.map((action, index) => (
              <TouchableOpacity
                key={action.label}
                haptic="tick"
                ripple
                onPress={() => router.push(action.route)}
                accessibilityRole="button"
                style={{ ...card, width: "48%", flexGrow: 1, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12, paddingVertical: 13, borderRadius: 20 }}
              >
                <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: index % 2 === 0 ? "#EEEAFE" : "#ECF6D9", alignItems: "center", justifyContent: "center" }}>
                  <Ionicons name={action.icon} size={21} color={index % 2 === 0 ? "#5945CA" : "#527129"} />
                </View>
                <Text style={{ flex: 1, fontSize: 12, fontWeight: "800", color: "#30294F" }}>{action.label}</Text>
                <Ionicons name="arrow-forward" size={15} color="#756E8A" />
              </TouchableOpacity>
            ))}
          </View>
        </Reveal>

        {/* Interest profile */}
        <Reveal index={3}>
          {hasMatched ? (
            <>
              <SectionHeader title="Your interest profile" onSeeAll={() => router.push("/profile")} />
              <TouchableOpacity onPress={() => router.push("/profile")} style={{ ...card, marginBottom: 28 }}>
                <Text style={{ fontSize: 12, color: "#6D6982", marginBottom: 12 }}>Top interests: {topCodes(profile).join(" · ")}</Text>
                {profile.map((r, i) => (
                  <View key={r.code} style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: i === profile.length - 1 ? 0 : 12 }}>
                    <Text style={{ width: 96, fontSize: 13, fontWeight: "600", color: "#334155" }}>{r.label}</Text>
                    <ProgressBar value={r.score} color={r.score >= 60 ? "#2563EB" : "#93C5FD"} />
                    <Text style={{ width: 28, textAlign: "right", fontSize: 12, color: "#64748B" }}>{r.score}</Text>
                  </View>
                ))}
              </TouchableOpacity>
            </>
          ) : (
            <MatchPrompt style={{ marginBottom: 28 }} />
          )}
        </Reveal>

        {/* Closing soon */}
        <Reveal index={4}>
          <SectionHeader title="Closing soon" onSeeAll={() => router.push("/scholarships")} />
          <View style={{ ...card, paddingVertical: 6, paddingHorizontal: 0, marginBottom: 28, overflow: "hidden" }}>
            {closingSoon.length === 0 && (
              <Text style={{ fontSize: 13, color: "#64748B", paddingVertical: 14, paddingHorizontal: 18 }}>No scholarships are open for applications right now.</Text>
            )}
            {closingSoon.map((s, i) => (
              <TouchableOpacity
                key={s.id}
                ripple
                pressedScale={0.99}
                onPress={() => router.push(`/scholarship/${s.id}`)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingVertical: 14,
                  paddingHorizontal: 18,
                  borderBottomWidth: i === closingSoon.length - 1 ? 0 : 1,
                  borderBottomColor: "#F0EDF8",
                }}
              >
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text style={{ fontSize: 14, fontWeight: "700", color: "#211D3E" }}>{s.name}</Text>
                  <Text style={{ fontSize: 12, color: "#6D6982", marginTop: 2 }}>{s.grantor}</Text>
                </View>
                <DeadlineTag deadline={s.deadline} />
              </TouchableOpacity>
            ))}
          </View>
        </Reveal>

        {/* Colleges */}
        <Reveal index={5}>
          <SectionHeader title="Colleges in Zamboanga del Norte" onSeeAll={() => router.push("/colleges")} />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginHorizontal: -20 }}
            contentContainerStyle={{ paddingHorizontal: 20, gap: 12, paddingBottom: 14 }}
            snapToInterval={192}
            decelerationRate="fast"
          >
            {colleges.map((c) => (
              <TouchableOpacity
                key={c.id}
                haptic="tick"
                onPress={() => router.push(`/college/${c.id}`)}
                style={{ ...card, width: 180 }}
              >
                <View
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 16,
                    backgroundColor: "#1E3A8A",
                    justifyContent: "center",
                    alignItems: "center",
                    marginBottom: 12,
                  }}
                >
                  <Text style={{ color: "#FFFFFF", fontSize: 11, fontWeight: "800" }}>{c.short}</Text>
                </View>
                <Text numberOfLines={2} style={{ fontSize: 14, fontWeight: "700", color: "#211D3E", minHeight: 36 }}>
                  {c.name}
                </Text>
                <Text style={{ fontSize: 12, color: "#6D6982", marginTop: 6 }}>
                  {c.city} · {c.type}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </Reveal>
      </ScrollView>

      {/* Draggable chatbot (replaces the Match tab) */}
      <FloatingChatbot />
    </SafeAreaView>
  );
}
