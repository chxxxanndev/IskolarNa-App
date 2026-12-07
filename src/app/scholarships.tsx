import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { TouchableOpacity } from '@/components/ui/touchable';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DeadlineTag } from '@/components/deadline-tag';
import { EmptyState, FilterChips, SaveButton, SearchBar, Tag, card } from '@/components/list-ui';
import { Reveal } from '@/components/ui/motion';
import { PhotoTile } from '@/components/ui/photo-tile';
import { useAppState } from '@/context/app-state';
import { useNavScroll } from '@/context/nav-visibility';
import { type Scholarship } from '@/data/scholarships';
import { useCatalog } from '@/hooks/use-catalog';
import { useToday } from '@/hooks/use-today';
import { CLOSING_SOON_DAYS, deadlineInfo, sortByDeadline } from '@/lib/deadline';

const FILTERS = ['All', 'Open', 'Closing soon', 'Closed', 'National', 'Local', 'Saved'] as const;
type Filter = (typeof FILTERS)[number];

export default function Scholarships() {
  const nav = useNavScroll();
  const today = useToday();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('All');
  const { savedScholarships, toggleScholarship } = useAppState();
  const { scholarships } = useCatalog();

  const openCount = useMemo(
    () => scholarships.filter((s) => deadlineInfo(s.deadline, today).isOpen).length,
    [scholarships, today],
  );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matching = scholarships.filter((s) => {
      const info = deadlineInfo(s.deadline, today);
      if (filter === 'National' || filter === 'Local') {
        if (s.level !== filter) return false;
      }
      if (filter === 'Open' && !info.isOpen) return false;
      if (filter === 'Closed' && info.isOpen) return false;
      if (filter === 'Closing soon' && !(info.isOpen && info.daysLeft !== null && info.daysLeft <= CLOSING_SOON_DAYS)) return false;
      if (filter === 'Saved' && !savedScholarships.includes(s.id)) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.grantor.toLowerCase().includes(q) ||
        s.benefit.toLowerCase().includes(q)
      );
    });
    return sortByDeadline(matching, today);
  }, [scholarships, query, filter, savedScholarships, today]);

  const renderItem = ({ item, index }: { item: Scholarship; index: number }) => {
    const info = deadlineInfo(item.deadline, today);
    return (
      <Reveal index={index}>
      <TouchableOpacity
        haptic="tick"
        onPress={() => router.push(`/scholarship/${item.id}`)}
        accessibilityRole="button"
        accessibilityLabel={`${item.name}. ${info.isOpen ? info.long : 'Applications closed'}.`}
        style={{ ...card, marginBottom: 14, opacity: info.isOpen ? 1 : 0.72 }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          <PhotoTile
            uri={item.imageUrl}
            size={48}
            radius={14}
            backgroundColor={info.isOpen ? '#EFF6FF' : '#F1F5F9'}
            style={{ marginRight: 12 }}
          >
            <Ionicons name="ribbon-outline" size={24} color={info.isOpen ? '#2563EB' : '#94A3B8'} />
          </PhotoTile>

          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: '#0F172A' }}>{item.name}</Text>
            <Text style={{ fontSize: 12, color: '#64748B', marginTop: 3 }}>{item.grantor}</Text>
          </View>

          <SaveButton saved={savedScholarships.includes(item.id)} onPress={() => toggleScholarship(item.id)} />
        </View>

        <Text style={{ fontSize: 13, color: '#475569', lineHeight: 19, marginTop: 12 }}>{item.benefit}</Text>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 }}>
          <DeadlineTag deadline={item.deadline} />
          <Tag label={item.level} tone="slate" />
          <View style={{ flex: 1 }} />
          <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
        </View>

        {!!info.dateLabel && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 }}>
            <Ionicons name="calendar-outline" size={14} color="#94A3B8" />
            <Text style={{ fontSize: 12, color: '#64748B' }}>
              {info.isOpen ? `Applications close ${info.dateLabel}` : `Applications closed ${info.dateLabel}`}
            </Text>
          </View>
        )}
      </TouchableOpacity>
      </Reveal>
    );
  };

  return (
    <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: '#F8FAFF' }}>
      <View style={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12, gap: 12 }}>
        <SearchBar value={query} onChangeText={setQuery} placeholder="Search scholarship or grantor" />
        <FilterChips options={FILTERS} value={filter} onChange={setFilter} />
        <Text style={{ fontSize: 12, color: '#64748B' }}>
          {results.length} {results.length === 1 ? 'scholarship' : 'scholarships'} shown · {openCount} open for
          applications · closing soonest first
        </Text>
      </View>

      <FlatList
        data={results}
        keyExtractor={(s) => s.id}
        renderItem={renderItem}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: nav.bottomPad }}
        {...nav.scrollProps}
        ListEmptyComponent={
          <EmptyState
            title="No scholarships found"
            message={
              filter === 'Saved'
                ? 'Tap the bookmark on a scholarship to save it here.'
                : filter === 'Closed'
                  ? 'No scholarship has closed yet.'
                  : 'Try a different search or filter.'
            }
          />
        }
        ListFooterComponent={
          <Text style={{ textAlign: 'center', color: '#94A3B8', fontSize: 11, marginTop: 10 }}>
            Closing dates are set by the IskolarNa admin. Confirm requirements with the grantor.
          </Text>
        }
      />
    </SafeAreaView>
  );
}
