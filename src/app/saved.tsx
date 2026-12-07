import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { TouchableOpacity } from '@/components/ui/touchable';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useNavScroll } from '@/context/nav-visibility';
import { EmptyState, FilterChips, SaveButton, card } from '@/components/list-ui';
import { useAppState } from '@/context/app-state';
import { DeadlineTag } from '@/components/deadline-tag';
import { useCatalog } from '@/hooks/use-catalog';
import { useToday } from '@/hooks/use-today';
import { sortByDeadline } from '@/lib/deadline';

const TABS = ['Colleges', 'Scholarships'] as const;
type Tab = (typeof TABS)[number];

export default function Saved() {
  const nav = useNavScroll();
  const [tab, setTab] = useState<Tab>('Colleges');
  const { savedColleges, savedScholarships, toggleCollege, toggleScholarship } = useAppState();

  const catalog = useCatalog();
  const today = useToday();
  const colleges = catalog.colleges.filter((c) => savedColleges.includes(c.id));
  const scholarships = catalog.scholarships.filter((s) => savedScholarships.includes(s.id));
  const sortedScholarships = sortByDeadline(scholarships, today);

  return (
    <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: '#F8FAFF' }}>
      <View style={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12 }}>
        <FilterChips options={TABS} value={tab} onChange={setTab} />
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: nav.bottomPad, gap: 12 }} {...nav.scrollProps} showsVerticalScrollIndicator={false}>
        {tab === 'Colleges' &&
          (colleges.length === 0 ? (
            <EmptyState title="No saved colleges" message="Tap the bookmark on a college to keep it here." />
          ) : (
            colleges.map((c) => (
              <TouchableOpacity
                key={c.id}
                haptic="tick"
                onPress={() => router.push(`/college/${c.id}`)}
                style={{ ...card, flexDirection: 'row', alignItems: 'center', gap: 12 }}
              >
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    backgroundColor: '#1E3A8A',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '800' }}>{c.short}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: '#0F172A' }}>{c.name}</Text>
                  <Text style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>
                    {c.city} · {c.type}
                  </Text>
                </View>
                <SaveButton saved onPress={() => toggleCollege(c.id)} />
              </TouchableOpacity>
            ))
          ))}

        {tab === 'Scholarships' &&
          (scholarships.length === 0 ? (
            <EmptyState title="No saved scholarships" message="Tap the bookmark on a scholarship to keep it here." />
          ) : (
            sortedScholarships.map((s) => (
              <TouchableOpacity
                key={s.id}
                haptic="tick"
                onPress={() => router.push(`/scholarship/${s.id}`)}
                style={{ ...card, flexDirection: 'row', alignItems: 'center', gap: 12 }}
              >
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    backgroundColor: '#EFF6FF',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <Ionicons name="ribbon-outline" size={22} color="#2563EB" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: '#0F172A' }}>{s.name}</Text>
                  <View style={{ flexDirection: 'row', marginTop: 6 }}>
                    <DeadlineTag deadline={s.deadline} />
                  </View>
                </View>
                <SaveButton saved onPress={() => toggleScholarship(s.id)} />
              </TouchableOpacity>
            ))
          ))}
      </ScrollView>
    </SafeAreaView>
  );
}
