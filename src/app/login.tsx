import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Logo } from "@/components/ui/logo";
import { Reveal } from "@/components/ui/motion";
import { TouchableOpacity } from "@/components/ui/touchable";
import { useAppState } from "@/context/app-state";

/** A labelled input whose border and tint light up in violet while it has focus. */
function Field({
  label,
  icon,
  right,
  ...input
}: {
  label: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  right?: React.ReactNode;
} & React.ComponentProps<typeof TextInput>) {
  const [focused, setFocused] = useState(false);
  return (
    <>
      <Text style={{ fontSize: 13, fontWeight: "700", color: "#373250", marginBottom: 8 }}>{label}</Text>
      <View
        style={{
          height: 56,
          borderWidth: focused ? 1.5 : 1,
          borderColor: focused ? "#513BC6" : "#DDD9EB",
          borderRadius: 16,
          backgroundColor: focused ? "#FFFFFF" : "#FAF9FE",
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 15,
          shadowColor: "#513BC6",
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: focused ? 0.14 : 0,
          shadowRadius: 10,
          elevation: focused ? 2 : 0,
        }}
      >
        <Ionicons name={icon} size={19} color={focused ? "#513BC6" : "#7E759C"} />
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor="#817A93"
          cursorColor="#513BC6"
          selectionColor="#B8ABF0"
          {...input}
          onFocus={(e) => {
            setFocused(true);
            input.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            input.onBlur?.(e);
          }}
          style={{ flex: 1, minWidth: 0, fontSize: 15, color: "#211D3E", marginLeft: 11, height: "100%" }}
        />
        {right}
      </View>
    </>
  );
}

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { signIn } = useAppState();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const wide = width >= 800;

  const handleSignIn = async () => {
    const trimmed = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(trimmed)) return setError("Enter a valid email address.");
    if (password.length < 6) return setError("Password must be at least 6 characters.");
    setError("");
    setLoading(true);
    const result = await signIn(trimmed, password);
    setLoading(false);
    if (result.error) return setError(result.error);
    router.replace(result.role === "admin" ? "/admin" : "/dashboard");
  };

  const formBody = (
    <View style={{ width: "100%", maxWidth: 390, alignSelf: "center" }}>
      <Text style={{ color: "#6A56D4", fontSize: 11, fontWeight: "800", letterSpacing: 1.2, marginBottom: 10 }}>YOUR STUDENT SPACE</Text>
      <Text style={{ fontSize: wide ? 30 : 27, fontWeight: "800", color: "#211D3E", letterSpacing: -1, marginBottom: 7 }}>Hey, welcome back.</Text>
      <Text style={{ fontSize: 14, color: "#6D6982", lineHeight: 21, marginBottom: wide ? 27 : 22 }}>Sign in and pick up where you left off.</Text>

      <Field
        label="Email address"
        icon="mail-outline"
        placeholder="you@example.com"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
      />
      <View style={{ height: wide ? 19 : 16 }} />
      <Field
        label="Password"
        icon="lock-closed-outline"
        placeholder="Enter your password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry={!showPassword}
        onSubmitEditing={handleSignIn}
        right={
          <TouchableOpacity onPress={() => setShowPassword(!showPassword)} hitSlop={12} accessibilityRole="button" accessibilityLabel={showPassword ? "Hide password" : "Show password"}>
            <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={20} color="#7E759C" />
          </TouchableOpacity>
        }
      />

      <TouchableOpacity accessibilityRole="button" onPress={() => router.push("/forgot-password")} style={{ alignSelf: "flex-end", marginTop: 14, marginBottom: wide ? 24 : 18 }}>
        <Text style={{ color: "#513BC6", fontSize: 13, fontWeight: "700" }}>Forgot password?</Text>
      </TouchableOpacity>

      {error ? (
        <View accessibilityRole="alert" style={{ flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#FEF2F2", borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 14 }}>
          <Ionicons name="alert-circle" size={18} color="#B91C1C" />
          <Text style={{ flex: 1, color: "#B91C1C", fontSize: 13, fontWeight: "600" }}>{error}</Text>
        </View>
      ) : null}

      <TouchableOpacity
        accessibilityRole="button"
        haptic="tap"
        onPress={handleSignIn}
        disabled={loading}
        style={{
          height: 56,
          backgroundColor: "#513BC6",
          borderRadius: 18,
          flexDirection: "row",
          justifyContent: "center",
          alignItems: "center",
          gap: 10,
          opacity: loading ? 0.75 : 1,
          shadowColor: "#513BC6",
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: 0.32,
          shadowRadius: 16,
          elevation: 8,
        }}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <>
            <Text style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "800" }}>Let&apos;s go</Text>
            <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
          </>
        )}
      </TouchableOpacity>

      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginTop: wide ? 28 : 22, marginBottom: wide ? 23 : 18 }}>
        <View style={{ flex: 1, height: 1, backgroundColor: "#EEEDF4" }} />
        <Text style={{ color: "#9A94AE", fontSize: 11, fontWeight: "700", letterSpacing: 1 }}>NEW HERE?</Text>
        <View style={{ flex: 1, height: 1, backgroundColor: "#EEEDF4" }} />
      </View>
      <TouchableOpacity
        accessibilityRole="button"
        haptic="tick"
        onPress={() => router.push("/signup")}
        style={{ height: 54, borderRadius: 18, borderWidth: 1.5, borderColor: "#DCD5F8", backgroundColor: "#F4F1FF", justifyContent: "center", alignItems: "center" }}
      >
        <Text style={{ color: "#4532AF", fontSize: 15, fontWeight: "800" }}>Create an account</Text>
      </TouchableOpacity>
    </View>
  );

  // Phones: a full-bleed violet header and a white sheet rising from the bottom, like a native app.
  if (!wide) {
    return (
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: "#513BC6" }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <StatusBar style="light" />
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} bounces={false} overScrollMode="never">
          <LinearGradient
            colors={["#6C57D8", "#513BC6", "#4532AF"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ paddingTop: insets.top + 20, paddingHorizontal: 24, paddingBottom: 56, overflow: "hidden" }}
          >
            <View style={{ position: "absolute", width: 240, height: 240, borderRadius: 120, borderWidth: 40, borderColor: "rgba(255,255,255,0.10)", right: -95, top: -90 }} />
            <View style={{ position: "absolute", width: 130, height: 130, borderRadius: 65, borderWidth: 24, borderColor: "rgba(216,245,139,0.16)", left: -50, bottom: -30 }} />
            <Reveal index={0} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={{ backgroundColor: "#FFFFFF", borderRadius: 16, width: 50, height: 50, alignItems: "center", justifyContent: "center" }}>
                <Logo size={44} />
              </View>
              <View>
                <Text style={{ color: "#FFFFFF", fontSize: 20, fontWeight: "800", letterSpacing: -0.5 }}>IskolarNa</Text>
                <Text style={{ color: "#E4DEFF", fontSize: 10.5, fontWeight: "700", marginTop: 2 }}>A little direction, a lot of possibility.</Text>
              </View>
            </Reveal>
            <Reveal index={1} style={{ marginTop: 26 }}>
              <View style={{ alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#D8F58B", borderRadius: 20, paddingHorizontal: 11, paddingVertical: 7, marginBottom: 14 }}>
                <Ionicons name="sparkles" size={13} color="#293B17" />
                <Text style={{ color: "#293B17", fontSize: 10, fontWeight: "800", letterSpacing: 0.7 }}>YOUR NEXT CHAPTER STARTS HERE</Text>
              </View>
              <Text style={{ color: "#FFFFFF", fontSize: 32, fontWeight: "800", lineHeight: 37, letterSpacing: -1.2 }}>Big dreams?{"\n"}Let&apos;s find your way.</Text>
            </Reveal>
          </LinearGradient>

          <Reveal
            index={2}
            style={{
              flexGrow: 1,
              marginTop: -30,
              backgroundColor: "#FFFFFF",
              borderTopLeftRadius: 34,
              borderTopRightRadius: 34,
              paddingHorizontal: 24,
              paddingTop: 30,
              paddingBottom: Math.max(insets.bottom, 16) + 20,
            }}
          >
            {formBody}
          </Reveal>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: "#F5F4FB" }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", paddingHorizontal: 32, paddingTop: Math.max(insets.top, 32), paddingBottom: Math.max(insets.bottom, 32) }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={{ width: "100%", maxWidth: 1050, alignSelf: "center", flexDirection: "row", backgroundColor: "#FFFFFF", borderRadius: 30, overflow: "hidden", borderWidth: 1, borderColor: "#E8E6F2", shadowColor: "#30295D", shadowOffset: { width: 0, height: 16 }, shadowOpacity: 0.09, shadowRadius: 30, elevation: 4 }}>
          <View style={{ width: "48%", backgroundColor: "#513BC6", paddingHorizontal: 42, paddingTop: 42, paddingBottom: 42, justifyContent: "space-between", overflow: "hidden" }}>
            <View style={{ position: "absolute", width: 230, height: 230, borderRadius: 115, borderWidth: 40, borderColor: "#6C57D8", right: -100, top: -105, opacity: 0.8 }} />
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={{ backgroundColor: "#FFFFFF", borderRadius: 15, width: 48, height: 48, alignItems: "center", justifyContent: "center" }}><Logo size={42} /></View>
              <View><Text style={{ color: "#FFFFFF", fontSize: 19, fontWeight: "800", letterSpacing: -0.5 }}>IskolarNa</Text><Text style={{ color: "#E4DEFF", fontSize: 10, fontWeight: "700", marginTop: 2 }}>A little direction, a lot of possibility.</Text></View>
            </View>
            <View style={{ marginTop: 86 }}>
              <View style={{ alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#D8F58B", borderRadius: 20, paddingHorizontal: 11, paddingVertical: 7, marginBottom: 18 }}><Ionicons name="sparkles" size={13} color="#293B17" /><Text style={{ color: "#293B17", fontSize: 10, fontWeight: "800", letterSpacing: 0.7 }}>YOUR NEXT CHAPTER STARTS HERE</Text></View>
              <Text style={{ color: "#FFFFFF", fontSize: 45, fontWeight: "800", lineHeight: 52, letterSpacing: -1.5 }}>Big dreams?{"\n"}Let&apos;s find your way.</Text>
              <Text style={{ color: "#E4DEFF", fontSize: 15, lineHeight: 23, marginTop: 14, maxWidth: 350 }}>Discover courses, colleges, and scholarships that feel right for you.</Text>
            </View>
            <View style={{ marginTop: 74, flexDirection: "row", alignItems: "center", gap: 10 }}><View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: "#D8F58B", alignItems: "center", justifyContent: "center" }}><Ionicons name="compass" size={21} color="#293B17" /></View><Text style={{ color: "#FFFFFF", fontSize: 13, fontWeight: "700", flex: 1 }}>Made for your journey, not anyone else&apos;s.</Text></View>
          </View>
          <View style={{ flex: 1, justifyContent: "center", paddingHorizontal: 58, paddingVertical: 56 }}>{formBody}</View>
        </View>
        <Text style={{ textAlign: "center", color: "#77718D", fontSize: 11, marginTop: 18 }}>Your future, one step at a time.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
