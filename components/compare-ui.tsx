import { Ionicons } from '@expo/vector-icons';
import type React from 'react';
import { Text, View } from 'react-native';
import { TouchableOpacity } from '@/components/ui/touchable';

import { card } from '@/components/list-ui';

const NAVY = '#1E3A8A';
const INK = '#0F172A';
const MUTED = '#64748B';

/** A numbered step card ("1  Choose a course"). Locked steps are dimmed until the previous one is done. */
export function StepCard({
  step,
  title,
  hint,
  done = false,
  locked = false,
  right,
  children,
}: {
  step: number;
  title: string;
  hint?: string;
  done?: boolean;
  locked?: boolean;
  right?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <View style={{ ...card, padding: 16, opacity: locked ? 0.55 : 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View
          style={{
            width: 30,
            height: 30,
            borderRadius: 15,
            backgroundColor: done ? '#16A34A' : locked ? '#CBD5E1' : '#2563EB',
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          {done ? (
            <Ionicons name="checkmark" size={18} color="#FFFFFF" />
          ) : locked ? (
            <Ionicons name="lock-closed" size={14} color="#FFFFFF" />
          ) : (
            <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '800' }}>{step}</Text>
          )}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: INK }}>{title}</Text>
          {hint ? <Text style={{ fontSize: 12, color: MUTED, marginTop: 2, lineHeight: 17 }}>{hint}</Text> : null}
        </View>
        {right}
      </View>
      {children ? <View style={{ marginTop: 14 }}>{children}</View> : null}
    </View>
  );
}

/** One selectable line in a picker: radio (single choice) or checkbox (several), with a title, subtitle and a value on the right. */
export function PickRow({
  title,
  subtitle,
  trailing,
  trailingNote,
  selected,
  disabled = false,
  multi = false,
  onPress,
  last = false,
}: {
  title: string;
  subtitle?: string;
  trailing?: string;
  trailingNote?: string;
  selected: boolean;
  disabled?: boolean;
  multi?: boolean;
  onPress: () => void;
  last?: boolean;
}) {
  const icon = multi
    ? selected
      ? 'checkbox'
      : 'square-outline'
    : selected
      ? 'radio-button-on'
      : 'radio-button-off';
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={multi ? 'checkbox' : 'radio'}
      accessibilityState={{ checked: selected, disabled }}
      accessibilityLabel={[title, subtitle, trailing].filter(Boolean).join(', ')}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 12,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: '#EEF2F7',
        opacity: disabled ? 0.4 : 1,
      }}
    >
      <Ionicons name={icon} size={22} color={selected ? '#2563EB' : '#94A3B8'} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 14, fontWeight: selected ? '800' : '600', color: INK, lineHeight: 19 }}>{title}</Text>
        {subtitle ? <Text style={{ fontSize: 12, color: MUTED, marginTop: 2 }}>{subtitle}</Text> : null}
      </View>
      {trailing ? (
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ fontSize: 14, fontWeight: '800', color: NAVY }}>{trailing}</Text>
          {trailingNote ? <Text style={{ fontSize: 10, color: '#94A3B8', marginTop: 1 }}>{trailingNote}</Text> : null}
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

/** A labelled comparison row: one cell per item side by side. */
export function CompareRow({ label, cells, note }: { label: string; cells: React.ReactNode[]; note?: string }) {
  return (
    <View style={{ ...card, padding: 14 }}>
      <Text style={{ fontSize: 11, fontWeight: '800', color: MUTED, textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 10 }}>
        {label}
      </Text>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {cells.map((cell, i) => (
          <View key={i} style={{ flex: 1, minWidth: 0 }}>
            {cell}
          </View>
        ))}
      </View>
      {note ? <Text style={{ fontSize: 11, color: '#94A3B8', marginTop: 10, lineHeight: 16 }}>{note}</Text> : null}
    </View>
  );
}

/** The column heads at the top of a comparison (school logo or course icon, name, remove button). */
export function ColumnHead({
  badge,
  name,
  sub,
  onOpen,
  onRemove,
}: {
  badge: string;
  name: string;
  sub?: string;
  onOpen: () => void;
  onRemove: () => void;
}) {
  return (
    <View style={{ ...card, flex: 1, minWidth: 0, alignItems: 'center', padding: 12, paddingTop: 14 }}>
      <TouchableOpacity
        onPress={onRemove}
        hitSlop={8}
        accessibilityLabel={`Remove ${name} from the comparison`}
        style={{ position: 'absolute', top: 6, right: 6, width: 24, height: 24, borderRadius: 12, backgroundColor: '#F1F5F9', justifyContent: 'center', alignItems: 'center', zIndex: 2 }}
      >
        <Ionicons name="close" size={14} color="#64748B" />
      </TouchableOpacity>
      <TouchableOpacity activeOpacity={0.8} onPress={onOpen} accessibilityLabel={`Open ${name}`} style={{ alignItems: 'center' }}>
        <View
          style={{ minWidth: 44, height: 44, paddingHorizontal: 6, borderRadius: 12, backgroundColor: NAVY, justifyContent: 'center', alignItems: 'center', marginBottom: 8 }}
        >
          <Text style={{ color: '#FFFFFF', fontSize: badge.length > 4 ? 10 : 12, fontWeight: '800' }}>{badge}</Text>
        </View>
        <Text numberOfLines={3} style={{ fontSize: 12, fontWeight: '800', color: INK, textAlign: 'center', lineHeight: 16 }}>
          {name}
        </Text>
        {sub ? <Text style={{ fontSize: 11, color: MUTED, marginTop: 3, textAlign: 'center' }}>{sub}</Text> : null}
      </TouchableOpacity>
    </View>
  );
}

/** The highlighted "best value" sentence above a comparison. */
export function Insight({ icon = 'sparkles', title, text }: { icon?: React.ComponentProps<typeof Ionicons>['name']; title: string; text: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 12, padding: 14, borderRadius: 16, backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#BFDBFE' }}>
      <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: '#2563EB', justifyContent: 'center', alignItems: 'center' }}>
        <Ionicons name={icon} size={17} color="#FFFFFF" />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 14, fontWeight: '800', color: NAVY }}>{title}</Text>
        <Text style={{ fontSize: 13, color: '#1E40AF', marginTop: 3, lineHeight: 19 }}>{text}</Text>
      </View>
    </View>
  );
}
