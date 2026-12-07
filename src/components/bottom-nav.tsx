import { Ionicons } from "@expo/vector-icons";
import { router, usePathname } from "expo-router";
import { useEffect, useState } from "react";
import { Animated as RNAnimated, Keyboard, Platform, Text, useWindowDimensions, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { TouchableOpacity } from "@/components/ui/touchable";
import { useNavVisibility } from "@/context/nav-visibility";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

type NavItem = {
  label: string;
  icon: IconName;
  activeIcon: IconName;
  route: "/dashboard" | "/colleges" | "/scholarships" | "/compare" | "/profile";
  /** path prefixes that light this tab up (so detail pages keep their parent tab active) */
  match: string[];
};

const ITEMS: NavItem[] = [
  { label: "Home", icon: "home-outline", activeIcon: "home", route: "/dashboard", match: ["/dashboard"] },
  { label: "Colleges", icon: "school-outline", activeIcon: "school", route: "/colleges", match: ["/colleges", "/college"] },
  { label: "Scholarships", icon: "ribbon-outline", activeIcon: "ribbon", route: "/scholarships", match: ["/scholarships", "/scholarship"] },
  { label: "Compare", icon: "git-compare-outline", activeIcon: "git-compare", route: "/compare", match: ["/compare"] },
  // Profile sits on the far right of the bar.
  { label: "Profile", icon: "person-outline", activeIcon: "person", route: "/profile", match: ["/profile"] },
];

// Signed-in screens that don't have their own tab (reached from the Home header) still show the bar.
const NO_TAB_BUT_SHOW_BAR = ["/saved", "/course-match", "/course"];

const matches = (pathname: string, prefixes: string[]) =>
  prefixes.some((m) => pathname === m || pathname.startsWith(`${m}/`));

const SIDE_MARGIN = 14;
const DOCK_PADDING = 6;
const TAB_HEIGHT = 56;

/** One tab. Its icon pops a little when it becomes the active one. */
function Tab({ item, active, label, onPress }: { item: NavItem; active: boolean; label: string; onPress: () => void }) {
  const lift = useSharedValue(active ? 1 : 0);
  useEffect(() => {
    lift.value = withSpring(active ? 1 : 0, { damping: 11, stiffness: 240, mass: 0.7 });
  }, [active, lift]);
  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -1.5 * lift.value }, { scale: 1 + 0.14 * lift.value }],
  }));

  return (
    <TouchableOpacity
      haptic="tick"
      pressedScale={0.92}
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityLabel={item.label}
      accessibilityState={{ selected: active }}
      style={{ flex: 1, height: TAB_HEIGHT, alignItems: "center", justifyContent: "center", gap: 3 }}
    >
      <Animated.View style={iconStyle}>
        <Ionicons name={active ? item.activeIcon : item.icon} size={22} color={active ? "#513BC6" : "#77718D"} />
      </Animated.View>
      <Text numberOfLines={1} style={{ fontSize: 10.5, fontWeight: active ? "800" : "600", color: active ? "#4532AF" : "#6D6982" }}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

/**
 * Floating bottom dock (Material 3 style). Mounted once in `app/_layout.tsx`.
 * A single violet pill slides under whichever tab is active. The dock hovers above the
 * bottom edge so it can slide away while the student scrolls down (see
 * `context/nav-visibility.tsx`). Only shows on signed-in screens and hides while the
 * keyboard is open.
 */
export function BottomNav() {
  const pathname = usePathname();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [dockWidth, setDockWidth] = useState(0);
  const { translate, barHeight, setBarHeight, setShown } = useNavVisibility();

  const activeIndex = ITEMS.findIndex((i) => matches(pathname, i.match));
  const tabWidth = dockWidth > 0 ? (dockWidth - DOCK_PADDING * 2) / ITEMS.length : 0;

  const pillX = useSharedValue(0);
  const pillOpacity = useSharedValue(activeIndex >= 0 ? 1 : 0);
  useEffect(() => {
    if (activeIndex >= 0) pillX.value = withSpring(activeIndex * tabWidth, { damping: 17, stiffness: 230, mass: 0.8 });
    pillOpacity.value = withSpring(activeIndex >= 0 ? 1 : 0, { damping: 20, stiffness: 200 });
  }, [activeIndex, tabWidth, pillX, pillOpacity]);
  const pillStyle = useAnimatedStyle(() => ({
    opacity: pillOpacity.value,
    transform: [{ translateX: pillX.value }],
  }));

  // Every tab change starts with the bar visible.
  useEffect(() => {
    setShown(true);
  }, [pathname, setShown]);

  useEffect(() => {
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const show = Keyboard.addListener(showEvent, () => setKeyboardOpen(true));
    const hide = Keyboard.addListener(hideEvent, () => setKeyboardOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const onSignedInScreen = activeIndex >= 0 || matches(pathname, NO_TAB_BUT_SHOW_BAR);

  if (!onSignedInScreen || keyboardOpen) return null;

  const go = (item: NavItem) => {
    if (pathname === item.route) return;

    if (item.route === "/dashboard") {
      // Home is the root of the signed-in stack, so go back to it instead of stacking a copy.
      router.dismissTo("/dashboard");
    } else if (pathname === "/dashboard") {
      router.push(item.route);
    } else {
      // Switching between tabs: replace, so Back still returns to Home.
      router.replace(item.route);
    }
  };

  return (
    <RNAnimated.View
      pointerEvents="box-none"
      onLayout={(e) => setBarHeight(e.nativeEvent.layout.height)}
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        paddingHorizontal: SIDE_MARGIN,
        paddingBottom: Math.max(insets.bottom, 10) + 4,
        transform: [
          {
            translateY: translate.interpolate({
              inputRange: [0, 1],
              outputRange: [0, barHeight],
            }),
          },
        ],
      }}
    >
      <View
        accessibilityRole="tablist"
        onLayout={(e) => setDockWidth(e.nativeEvent.layout.width)}
        style={{
          flexDirection: "row",
          alignSelf: "center",
          width: "100%",
          maxWidth: 520,
          padding: DOCK_PADDING,
          backgroundColor: "#FFFFFF",
          borderRadius: 30,
          borderWidth: 1,
          borderColor: "#EFECF8",
          shadowColor: "#30295D",
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: 0.16,
          shadowRadius: 22,
          elevation: 12,
        }}
      >
        {tabWidth > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: "absolute",
                top: DOCK_PADDING,
                left: DOCK_PADDING,
                width: tabWidth,
                height: TAB_HEIGHT,
                borderRadius: 24,
                backgroundColor: "#EEEAFE",
              },
              pillStyle,
            ]}
          />
        )}
        {ITEMS.map((item, i) => (
          <Tab
            key={item.route}
            item={item}
            active={i === activeIndex}
            label={width < 360 && item.label === "Scholarships" ? "Aid" : item.label}
            onPress={() => go(item)}
          />
        ))}
      </View>
    </RNAnimated.View>
  );
}
