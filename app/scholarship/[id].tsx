import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams } from 'expo-router';
import type React from 'react';
import { Linking, ScrollView, Text, View } from 'react-native';
import { TouchableOpacity } from '@/components/ui/touchable';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DEADLINE_TONE } from '@/components/deadline-tag';
import { BulletList, Button, EmptyState, ProgressBar, Tag, card } from '@/components/list-ui';
import { PhotoTile } from '@/components/ui/photo-tile';
import { useAppState } from '@/context/app-state';
import { useNavScroll } from '@/context/nav-visibility';
import { useCatalog } from '@/hooks/use-catalog';
import { useToday } from '@/hooks/use-today';
import { deadlineInfo } from '@/lib/deadline';

export default function ScholarshipDetail() {
  const nav = useNavScroll();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { savedScholarships, toggleScholarship, prepared, toggleRequirement, reminders, toggleReminder } = useAppState();
  const { scholarships } = useCatalog();
  const today = useToday();
  const s = scholarships.find((x) => x.id === id);

  if (!s) {
    return <EmptyState title="Scholarship not found" message="This scholarship may have been removed." />;
  }

  const saved = savedScholarships.includes(s.id);
  const reminded = reminders.includes(s.id);
  const done = prepared[s.id] ?? [];
  const progress = s.requirements.length ? Math.round((done.length / s.requirements.length) * 100) : 0;
  const info = deadlineInfo(s.deadline, today);
  const closed = !info.isOpen;
  const banner = {
    closed: { bg: '#F1F5F9', border: '#E2E8F0', fg: '#475569', icon: 'lock-closed-outline' },
    today: { bg: '#FEF2F2', border: '#FECACA', fg: '#B91C1C', icon: 'alarm-outline' },
    urgent: { bg: '#FEF2F2', border: '#FECACA', fg: '#B91C1C', icon: 'alarm-outline' },
    closing: { bg: '#FFFBEB', border: '#FDE68A', fg: '#B45309', icon: 'time-outline' },
    open: { bg: '#F0FDF4', border: '#BBF7D0', fg: '#15803D', icon: 'checkmark-circle-outline' },
    none: { bg: '#EFF6FF', border: '#BFDBFE', fg: '#1D4ED8', icon: 'information-circle-outline' },
  }[info.status] as { bg: string; border: string; fg: string; icon: React.ComponentProps<typeof Ionicons>['name'] };

  return (
    <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: '#F8FAFF' }}>
      <Stack.Screen options={{ title: s.grantor }} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: nav.bottomPad, gap: 16 }} {...nav.scrollProps} showsVerticalScrollIndicator={false}>
        <View style={{ ...card, alignItems: 'center', paddingVertical: 24 }}>
          <PhotoTile uri={s.imageUrl} size={72} radius={20} backgroundColor="#EFF6FF" style={{ marginBottom: 14 }}>
            <Ionicons name="ribbon-outline" size={34} color="#2563EB" />
          </PhotoTile>
          <Text style={{ fontSize: 18, fontWeight: '800', color: '#0F172A', textAlign: 'center' }}>{s.name}</Text>
          <Text style={{ fontSize: 13, color: '#64748B', marginTop: 6 }}>{s.grantor}</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
            <Tag label={closed ? 'Closed' : info.long} tone={DEADLINE_TONE[info.status]} />
            <Tag label={s.level} tone="slate" />
          </View>
        </View>

        {/* Application window, worked out from the closing date the admin set */}
        <View
          accessibilityRole="summary"
          style={{
            flexDirection: 'row',
            gap: 12,
            padding: 16,
            borderRadius: 16,
            backgroundColor: banner.bg,
            borderWidth: 1,
            borderColor: banner.border,
          }}
        >
          <Ionicons name={banner.icon} size={24} color={banner.fg} style={{ marginTop: 1 }} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 15, fontWeight: '800', color: banner.fg }}>
              {closed ? 'Applications closed' : info.status === 'none' ? 'No closing date set' : 'Applications open'}
            </Text>
            {info.fullDateLabel ? (
              <Text style={{ fontSize: 13, color: banner.fg, marginTop: 3, lineHeight: 19 }}>
                {closed
                  ? `This scholarship stopped accepting applications on ${info.fullDateLabel} (${info.long.toLowerCase()}).`
                  : `Closes ${info.fullDateLabel} · ${info.long.toLowerCase()}.`}
              </Text>
            ) : null}
            {closed ? (
              <Text style={{ fontSize: 12, color: banner.fg, marginTop: 4, lineHeight: 17 }}>
                You can still read the details. Check the grantor&apos;s page for the next intake.
              </Text>
            ) : null}
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Button
            flex
            variant={saved ? 'primary' : 'secondary'}
            icon={saved ? 'bookmark' : 'bookmark-outline'}
            label={saved ? 'Saved' : 'Save'}
            onPress={() => toggleScholarship(s.id)}
          />
          <Button
            flex
            variant={reminded ? 'primary' : 'secondary'}
            icon={reminded ? 'notifications' : 'notifications-outline'}
            label={reminded ? 'Reminder on' : 'Remind me'}
            disabled={closed && !reminded}
            onPress={() => toggleReminder(s.id)}
          />
        </View>

        {s.applyUrl ? (
          <View>
            <Button
              icon={closed ? 'document-text-outline' : 'open-outline'}
              variant={closed ? 'secondary' : 'primary'}
              label={closed ? 'View grantor page' : 'Apply / view posting'}
              onPress={() => void Linking.openURL(s.applyUrl as string).catch(() => {})}
            />
            <Text style={{ textAlign: 'center', color: '#94A3B8', fontSize: 11, marginTop: 6 }}>
              {closed ? 'Applications are closed. Opens the grantor’s page in your browser.' : 'Opens the grantor’s page in your browser.'}
            </Text>
          </View>
        ) : null}

        <View style={card}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 8 }}>Benefit</Text>
          <Text style={{ fontSize: 13, color: '#475569', lineHeight: 20, marginBottom: 14 }}>{s.benefit}</Text>
          <Text style={{ fontSize: 13, color: '#475569', lineHeight: 20 }}>{s.about}</Text>
        </View>

        <View style={card}>
          <BulletList title="Who can apply" items={s.eligibility} />
        </View>

        <View style={card}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 4 }}>Application checklist</Text>
          {closed && (
            <Text style={{ fontSize: 12, color: '#64748B', marginBottom: 8 }}>
              Applications are closed. This list is for reference.
            </Text>
          )}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <ProgressBar value={progress} color={progress === 100 ? '#16A34A' : '#2563EB'} />
            <Text style={{ fontSize: 12, color: '#64748B' }}>
              {done.length}/{s.requirements.length} ready
            </Text>
          </View>
          {s.requirements.map((req) => {
            const checked = done.includes(req);
            return (
              <TouchableOpacity
                key={req}
                activeOpacity={0.7}
                onPress={() => toggleRequirement(s.id, req)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 }}
              >
                <Ionicons
                  name={checked ? 'checkbox' : 'square-outline'}
                  size={22}
                  color={checked ? '#2563EB' : '#94A3B8'}
                />
                <Text
                  style={{
                    flex: 1,
                    fontSize: 14,
                    color: checked ? '#94A3B8' : '#334155',
                    textDecorationLine: checked ? 'line-through' : 'none',
                  }}
                >
                  {req}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={{ textAlign: 'center', color: '#94A3B8', fontSize: 11 }}>
          Confirm deadlines and requirements with the grantor.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}