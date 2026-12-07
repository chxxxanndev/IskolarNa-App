import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Image, ScrollView, Text, View } from 'react-native';
import { TouchableOpacity } from '@/components/ui/touchable';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CollegePrograms } from '@/components/college-programs';
import { Button, card, EmptyState, Tag } from '@/components/list-ui';
import { useAppState } from '@/context/app-state';
import { useNavScroll } from '@/context/nav-visibility';
import { DeadlineTag } from '@/components/deadline-tag';
import { useCatalog } from '@/hooks/use-catalog';
import { useToday } from '@/hooks/use-today';
import { sortByDeadline, isScholarshipOpen } from '@/lib/deadline';

export default function CollegeDetail() {
  const nav = useNavScroll();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { savedColleges, toggleCollege } = useAppState();
  const catalog = useCatalog();
  const today = useToday();
  const college = catalog.colleges.find((c) => c.id === id);

  if (!college) {
    return <EmptyState title="College not found" message="This college may have been removed." />;
  }

  const saved = savedColleges.includes(college.id);
  // Scholarships still open for applications, closing soonest first.
  const scholarships = sortByDeadline(catalog.scholarships.filter((s) => isScholarshipOpen(s, today)), today).slice(0, 2);

  return (
    <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: '#F8FAFF' }}>
      <Stack.Screen options={{ title: college.short }} />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: nav.bottomPad, gap: 16, width: '100%', maxWidth: 720, alignSelf: 'center' }} {...nav.scrollProps} showsVerticalScrollIndicator={false}>
        <View style={{ ...card, alignItems: 'center', paddingVertical: 24 }}>
          {college.imageUrl ? (
            <Image
              source={{ uri: college.imageUrl }}
              style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: 16, backgroundColor: '#E2E8F0', marginBottom: 14 }}
            />
          ) : (
            <View
              style={{
                width: 72,
                height: 72,
                borderRadius: 20,
                backgroundColor: '#1E3A8A',
                justifyContent: 'center',
                alignItems: 'center',
                marginBottom: 14,
              }}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '800' }}>{college.short}</Text>
            </View>
          )}
          <Text style={{ fontSize: 18, fontWeight: '800', color: '#0F172A', textAlign: 'center' }}>{college.name}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 }}>
            <Ionicons name="location-outline" size={14} color="#64748B" />
            <Text style={{ fontSize: 13, color: '#64748B' }}>{college.city}, Zamboanga del Norte</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
            <Tag label={college.type} tone={college.type === 'Public' ? 'blue' : 'slate'} />
            <Tag label={`${college.programs.length} programs`} tone="slate" />
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Button
            flex
            variant={saved ? 'primary' : 'secondary'}
            icon={saved ? 'bookmark' : 'bookmark-outline'}
            label={saved ? 'Saved' : 'Save'}
            onPress={() => toggleCollege(college.id)}
          />
          <Button
            flex
            variant="secondary"
            icon="git-compare-outline"
            label="Compare"
            onPress={() => router.push({ pathname: '/compare', params: { mode: 'colleges', ids: college.id } })}
          />
        </View>

        <View style={card}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 8 }}>About</Text>
          <Text style={{ fontSize: 13, color: '#475569', lineHeight: 20 }}>{college.about}</Text>
        </View>

        <CollegePrograms college={college} />

        <View style={card}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 4 }}>Scholarships to explore</Text>
          {scholarships.length === 0 && (
            <Text style={{ fontSize: 13, color: '#64748B', marginTop: 6 }}>No scholarships are open for applications right now.</Text>
          )}
          {scholarships.map((s, i) => (
            <TouchableOpacity
              key={s.id}
              activeOpacity={0.7}
              onPress={() => router.push(`/scholarship/${s.id}`)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 12,
                borderTopWidth: 1,
                borderTopColor: '#EEF2F7',
                marginTop: i === 0 ? 8 : 0,
              }}
            >
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: '#0F172A' }}>{s.name}</Text>
                <Text style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>{s.grantor}</Text>
              </View>
              <DeadlineTag deadline={s.deadline} />
            </TouchableOpacity>
          ))}
        </View>

        <Text style={{ textAlign: 'center', color: '#94A3B8', fontSize: 11 }}>
          Confirm programs and admissions with the school.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}