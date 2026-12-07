import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, Text, TextInput, View } from 'react-native';
import { TouchableOpacity } from '@/components/ui/touchable';

import {
  addDays,
  addMonths,
  deadlineInfo,
  formatFullDate,
  parseYmd,
  todayPH,
  toYmd,
} from '@/lib/deadline';

const NAVY = '#1E3A8A';
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/** "20261231" or "2026-12-3" -> "2026-12-3" style progressive formatting while the admin types. */
function autoFormat(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 4) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`;
}

function CalendarSheet({
  visible,
  value,
  onPick,
  onClose,
}: {
  visible: boolean;
  value: string;
  onPick: (ymd: string) => void;
  onClose: () => void;
}) {
  const today = todayPH();
  const start = parseYmd(value) ?? parseYmd(today)!;
  const [view, setView] = useState({ y: start.y, m: start.m });

  const shift = (delta: number) =>
    setView((v) => {
      const d = new Date(Date.UTC(v.y, v.m - 1 + delta, 1));
      return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1 };
    });

  const firstDow = new Date(Date.UTC(view.y, view.m - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(view.y, view.m, 0)).getUTCDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstDow }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        accessibilityLabel="Close calendar"
        style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.45)', justifyContent: 'center', padding: 24 }}
      >
        <Pressable
          onPress={() => {}}
          style={{ width: '100%', maxWidth: 380, alignSelf: 'center', backgroundColor: '#FFFFFF', borderRadius: 24, padding: 18 }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
            <TouchableOpacity onPress={() => shift(-1)} hitSlop={10} accessibilityLabel="Previous month" style={{ padding: 8 }}>
              <Ionicons name="chevron-back" size={20} color={NAVY} />
            </TouchableOpacity>
            <Text style={{ flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '800', color: NAVY }}>
              {MONTH_NAMES[view.m - 1]} {view.y}
            </Text>
            <TouchableOpacity onPress={() => shift(1)} hitSlop={10} accessibilityLabel="Next month" style={{ padding: 8 }}>
              <Ionicons name="chevron-forward" size={20} color={NAVY} />
            </TouchableOpacity>
          </View>

          <View style={{ flexDirection: 'row', marginBottom: 4 }}>
            {DOW.map((d, i) => (
              <Text key={i} style={{ flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700', color: '#94A3B8' }}>
                {d}
              </Text>
            ))}
          </View>

          {weeks.map((week, wi) => (
            <View key={wi} style={{ flexDirection: 'row' }}>
              {week.map((day, di) => {
                if (day === null) return <View key={di} style={{ flex: 1, height: 42 }} />;
                const ymd = toYmd(view.y, view.m, day);
                const selected = ymd === value;
                const isToday = ymd === today;
                const past = ymd < today;
                return (
                  <TouchableOpacity
                    key={di}
                    onPress={() => {
                      onPick(ymd);
                      onClose();
                    }}
                    accessibilityLabel={formatFullDate(ymd)}
                    accessibilityState={{ selected }}
                    style={{ flex: 1, height: 42, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <View
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 18,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: selected ? '#2563EB' : 'transparent',
                        borderWidth: isToday && !selected ? 1.5 : 0,
                        borderColor: '#2563EB',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: selected || isToday ? '800' : '500',
                          color: selected ? '#FFFFFF' : past ? '#94A3B8' : '#0F172A',
                        }}
                      >
                        {day}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
            <TouchableOpacity
              onPress={() => {
                onPick(today);
                onClose();
              }}
              style={{ paddingVertical: 8, paddingHorizontal: 4 }}
            >
              <Text style={{ fontSize: 14, fontWeight: '700', color: '#2563EB' }}>Today</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={onClose} style={{ paddingVertical: 8, paddingHorizontal: 4 }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: '#64748B' }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/**
 * Date entry for admins: type the date (dashes are added for you), pick it from a calendar, or tap a
 * shortcut. Under the box it says in words what students will see: when applications close, how many
 * days are left, or that the date has already passed (so the scholarship shows as closed).
 */
export function DateField({
  value,
  onChange,
  hasError = false,
}: {
  value: string;
  onChange: (next: string) => void;
  hasError?: boolean;
}) {
  const [calendar, setCalendar] = useState(false);
  const today = todayPH();
  const typed = value.trim();
  const valid = parseYmd(typed) !== null;
  const info = valid ? deadlineInfo(typed, today) : null;

  const shortcuts: { label: string; make: () => string }[] = [
    { label: '+1 week', make: () => addDays(today, 7) },
    { label: '+1 month', make: () => addMonths(today, 1) },
    { label: '+3 months', make: () => addMonths(today, 3) },
  ];

  const status = !typed
    ? { tone: '#64748B', icon: 'information-circle-outline' as const, text: 'Students can apply up to and including this date. Use year-month-day.' }
    : !valid
      ? {
          tone: typed.length >= 10 ? '#B91C1C' : '#64748B',
          icon: (typed.length >= 10 ? 'alert-circle-outline' : 'information-circle-outline') as 'alert-circle-outline',
          text: typed.length >= 10 ? 'That is not a real date. Use year-month-day, like 2026-12-31.' : 'Keep typing: year-month-day, like 2026-12-31.',
        }
      : info && !info.isOpen
        ? { tone: '#B45309', icon: 'warning-outline' as const, text: `${formatFullDate(typed)} has already passed. Students will see this scholarship as closed.` }
        : { tone: '#15803D', icon: 'checkmark-circle-outline' as const, text: `Applications close ${formatFullDate(typed)} · ${info?.long.toLowerCase()}.` };

  return (
    <View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View
          style={{
            flex: 1,
            height: 54,
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: hasError ? '#FCA5A5' : '#DBE3F0',
            borderRadius: 14,
            backgroundColor: '#F8FAFC',
            paddingHorizontal: 16,
          }}
        >
          <TextInput
            value={value}
            onChangeText={(t) => onChange(autoFormat(t))}
            keyboardType="number-pad"
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#94A3B8"
            maxLength={10}
            accessibilityLabel="Closing date, year month day"
            style={{ fontSize: 15, color: '#0F172A' }}
          />
        </View>
        <TouchableOpacity
          onPress={() => setCalendar(true)}
          accessibilityLabel="Pick a date from the calendar"
          style={{ width: 54, height: 54, borderRadius: 14, backgroundColor: '#EFF6FF', alignItems: 'center', justifyContent: 'center' }}
        >
          <Ionicons name="calendar-outline" size={24} color="#2563EB" />
        </TouchableOpacity>
      </View>

      <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
        {shortcuts.map((s) => (
          <TouchableOpacity
            key={s.label}
            onPress={() => onChange(s.make())}
            style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E8F0' }}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#475569' }}>{s.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={{ flexDirection: 'row', gap: 6, marginTop: 10, alignItems: 'flex-start' }}>
        <Ionicons name={status.icon} size={16} color={status.tone} style={{ marginTop: 1 }} />
        <Text style={{ flex: 1, fontSize: 12, color: status.tone, lineHeight: 17, fontWeight: '600' }}>{status.text}</Text>
      </View>

      {/* key remounts the sheet so it opens on the month of the current value */}
      <CalendarSheet key={calendar ? value || 'open' : 'closed'} visible={calendar} value={value} onPick={onChange} onClose={() => setCalendar(false)} />
    </View>
  );
}
