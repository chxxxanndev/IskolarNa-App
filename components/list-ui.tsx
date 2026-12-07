import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import type React from "react";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, Text, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { TouchableOpacity } from '@/components/ui/touchable';

export const card = {
  backgroundColor: '#FFFFFF',
  borderRadius: 22,
  padding: 18,
  borderWidth: 1,
  borderColor: '#F0EDF8',
  shadowColor: '#30295D',
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.07,
  shadowRadius: 18,
  elevation: 3,
} as const;

export function SearchBar({
  value,
  onChangeText,
  placeholder,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
}) {
  return (
    <View
      style={{
        height: 50,
        borderRadius: 14,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E2E8F0',
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 14,
      }}
    >
      <Ionicons name="search-outline" size={18} color="#94A3B8" />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#94A3B8"
        autoCorrect={false}
        style={{ flex: 1, marginLeft: 10, fontSize: 14, color: '#0F172A' }}
      />
      {value.length > 0 && (
        <TouchableOpacity onPress={() => onChangeText('')} hitSlop={10}>
          <Ionicons name="close-circle" size={18} color="#94A3B8" />
        </TouchableOpacity>
      )}
    </View>
  );
}

export function FilterChips<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly T[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -20 }}
      contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
    >
      {options.map((o) => {
        const active = o === value;
        return (
          <TouchableOpacity
            key={o}
            haptic="tick"
            onPress={() => onChange(o)}
            style={{
              paddingHorizontal: 16,
              paddingVertical: 8,
              borderRadius: 20,
              backgroundColor: active ? '#2563EB' : '#FFFFFF',
              borderWidth: 1,
              borderColor: active ? '#2563EB' : '#E2E8F0',
            }}
          >
            <Text style={{ fontSize: 13, fontWeight: '600', color: active ? '#FFFFFF' : '#475569' }}>
              {o}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

export function Tag({
  label,
  tone = 'blue',
}: {
  label: string;
  tone?: 'blue' | 'red' | 'slate' | 'amber' | 'green';
}) {
  const tones = {
    blue: { bg: '#EFF6FF', fg: '#2563EB' },
    red: { bg: '#FEE2E2', fg: '#B91C1C' },
    slate: { bg: '#F1F5F9', fg: '#475569' },
    amber: { bg: '#FEF3C7', fg: '#B45309' },
    green: { bg: '#DCFCE7', fg: '#15803D' },
  } as const;
  return (
    <View
      style={{
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 10,
        backgroundColor: tones[tone].bg,
      }}
    >
      <Text style={{ fontSize: 12, fontWeight: '700', color: tones[tone].fg }}>{label}</Text>
    </View>
  );
}

export function EmptyState({ title, message }: { title: string; message: string }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 48, paddingHorizontal: 20 }}>
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: 20,
          backgroundColor: '#EFF6FF',
          justifyContent: 'center',
          alignItems: 'center',
          marginBottom: 14,
        }}
      >
        <Ionicons name="search-outline" size={28} color="#2563EB" />
      </View>
      <Text style={{ fontSize: 16, fontWeight: '800', color: '#0F172A', marginBottom: 4 }}>{title}</Text>
      <Text style={{ fontSize: 13, color: '#64748B', textAlign: 'center', lineHeight: 19 }}>{message}</Text>
    </View>
  );
}

export function SaveButton({ saved, onPress }: { saved: boolean; onPress: () => void }) {
  const pop = useSharedValue(1);
  // Little bounce each time the state flips, so saving feels acknowledged.
  useEffect(() => {
    pop.value = withSequence(withTiming(0.7, { duration: 70 }), withSpring(1, { damping: 7, stiffness: 320 }));
  }, [saved, pop]);
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  return (
    <TouchableOpacity
      onPress={onPress}
      haptic="tap"
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel={saved ? 'Remove from saved' : 'Save'}
    >
      <Animated.View style={iconStyle}>
        <Ionicons
          name={saved ? 'bookmark' : 'bookmark-outline'}
          size={22}
          color={saved ? '#513BC6' : '#94A3B8'}
        />
      </Animated.View>
    </TouchableOpacity>
  );
}

export function ProgressBar({ value, color = '#2563EB' }: { value: number; color?: string }) {
  const pct = Math.max(0, Math.min(100, value));
  const fill = useSharedValue(0);
  useEffect(() => {
    fill.value = withTiming(pct, { duration: 700 });
  }, [pct, fill]);
  const fillStyle = useAnimatedStyle(() => ({ width: `${fill.value}%` }));
  return (
    <View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: '#E2E8F0', overflow: 'hidden' }}>
      <Animated.View style={[{ height: 8, borderRadius: 4, backgroundColor: color }, fillStyle]} />
    </View>
  );
}

export function Button({
  label,
  onPress,
  icon,
  variant = 'primary',
  disabled = false,
  loading = false,
  flex = false,
}: {
  label: string;
  onPress: () => void;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  /** Shows a spinner and blocks taps while a request is running. */
  loading?: boolean;
  flex?: boolean;
}) {
  const styles = {
    primary: { bg: '#2563EB', fg: '#FFFFFF', border: '#2563EB' },
    secondary: { bg: '#FFFFFF', fg: '#2563EB', border: '#BFDBFE' },
    danger: { bg: '#FFFFFF', fg: '#B91C1C', border: '#FECACA' },
  }[variant];
  return (
    <TouchableOpacity
      haptic="tap"
      disabled={disabled || loading}
      onPress={onPress}
      style={{
        flex: flex ? 1 : undefined,
        height: 52,
        borderRadius: 16,
        backgroundColor: styles.bg,
        borderWidth: 1,
        borderColor: styles.border,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 8,
        opacity: disabled || loading ? 0.5 : 1,
      }}
    >
      {loading ? <ActivityIndicator size="small" color={styles.fg} /> : icon && <Ionicons name={icon} size={18} color={styles.fg} />}
      <Text style={{ color: styles.fg, fontSize: 15, fontWeight: '700' }}>{label}</Text>
    </TouchableOpacity>
  );
}

export function BulletList({
  title,
  items,
  icon = 'checkmark-circle-outline',
}: {
  title: string;
  items: string[];
  icon?: React.ComponentProps<typeof Ionicons>['name'];
}) {
  return (
    <View>
      <Text style={{ fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 10 }}>{title}</Text>
      {items.map((it) => (
        <View key={it} style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 8, gap: 8 }}>
          <Ionicons name={icon} size={16} color="#2563EB" style={{ marginTop: 1 }} />
          <Text style={{ flex: 1, fontSize: 13, color: '#475569', lineHeight: 19 }}>{it}</Text>
        </View>
      ))}
    </View>
  );
}


/** Shown in place of the (sample) interest profile until the student has run Course Match. */
export function MatchPrompt({ style }: { style?: object }) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => router.push('/course-match')}
      accessibilityLabel="Complete your interest profile"
      accessibilityRole="button"
      style={[{ ...card, flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#F0EDFF', borderColor: '#E2DBFF' }, style]}
    >
      <View
        style={{
          width: 48,
          height: 48,
          borderRadius: 14,
          backgroundColor: '#FFFFFF',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <Ionicons name="compass-outline" size={24} color="#513BC6" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 15, fontWeight: '800', color: '#0F172A' }}>Complete your interest profile</Text>
        <Text style={{ fontSize: 12, color: '#64748B', marginTop: 3, lineHeight: 17 }}>
          Take Course Match (about 1 minute) to see your interests and get course suggestions.
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
    </TouchableOpacity>
  );
}


/** Two or three tabs in one rounded track, e.g. "Colleges | Courses". The white thumb slides between them. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly T[];
  value: T;
  onChange: (next: T) => void;
}) {
  const [trackWidth, setTrackWidth] = useState(0);
  const PAD = 4;
  const thumbWidth = trackWidth > 0 ? (trackWidth - PAD * 2) / options.length : 0;
  const index = Math.max(0, options.indexOf(value));
  const x = useSharedValue(0);
  useEffect(() => {
    x.value = withSpring(index * thumbWidth, { damping: 20, stiffness: 260, mass: 0.7 });
  }, [index, thumbWidth, x]);
  const thumbStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View
      accessibilityRole="tablist"
      onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
      style={{ flexDirection: 'row', backgroundColor: '#E8EEF9', borderRadius: 16, padding: PAD }}
    >
      {thumbWidth > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              top: PAD,
              left: PAD,
              width: thumbWidth,
              height: 40,
              borderRadius: 12,
              backgroundColor: '#FFFFFF',
              shadowColor: '#0F172A',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.12,
              shadowRadius: 5,
              elevation: 2,
            },
            thumbStyle,
          ]}
        />
      )}
      {options.map((o) => {
        const active = o === value;
        return (
          <TouchableOpacity
            key={o}
            haptic="tick"
            pressedScale={0.98}
            onPress={() => onChange(o)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={{ flex: 1, height: 40, justifyContent: 'center', alignItems: 'center' }}
          >
            <Text style={{ fontSize: 14, fontWeight: '700', color: active ? '#1E3A8A' : '#64748B' }}>{o}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
