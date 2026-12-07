import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { TouchableOpacity } from '@/components/ui/touchable';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, card, EmptyState, ProgressBar, Tag } from '@/components/list-ui';
import { useAppState } from '@/context/app-state';
import { useNavScroll } from '@/context/nav-visibility';
import { formatTuition, tuitionFor } from '@/data/colleges';
import { collegesOffering } from '@/data/courses';
import { RIASEC_META } from '@/data/riasec';
import { DeadlineTag } from '@/components/deadline-tag';
import { useCatalog } from '@/hooks/use-catalog';
import { useToday } from '@/hooks/use-today';
import { isScholarshipOpen } from '@/lib/deadline';
import { courseFit } from '@/lib/match';

export default function CourseDetail() {
  const nav = useNavScroll();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile, hasMatched } = useAppState();
  const catalog = useCatalog();
  const today = useToday();
  const course = catalog.courses.find((c) => c.id === id);

  if (!course) {
    return <EmptyState title="Course not found" message="This course may have been removed." />;
  }

  const colleges = collegesOffering(course);
  // Scholarships that are still open and either name this course or are open to any course.
  const open = catalog.scholarships.filter((s) => isScholarshipOpen(s, today));
  const specific = open.filter((s) => (s.courses ?? []).includes(course.name));
  const general = open.filter((s) => (s.courses ?? []).length === 0);
  const scholarships = [...specific, ...general].slice(0, 4);

  return (
    <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: '#F8FAFF' }}>
      <Stack.Screen options={{ title: 'Course' }} />
      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: nav.bottomPad, gap: 16, width: '100%', maxWidth: 720, alignSelf: 'center' }}
        {...nav.scrollProps}
        showsVerticalScrollIndicator={false}
      >
        <View style={card}>
          <Text style={{ fontSize: 20, fontWeight: '800', color: '#0F172A' }}>{course.name}</Text>
          {course.codes.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
              {course.codes.map((c) => (
                <Tag key={c} label={RIASEC_META[c]?.label ?? c} />
              ))}
            </View>
          )}
          {hasMatched && course.codes.length > 0 && (
            <View style={{ marginTop: 16 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#0F172A' }}>Fit with your interests</Text>
                <Text style={{ fontSize: 14, fontWeight: '800', color: '#2563EB' }}>{courseFit(course, profile)}%</Text>
              </View>
              <View style={{ flexDirection: 'row' }}>
                <ProgressBar value={courseFit(course, profile)} />
              </View>
            </View>
          )}
        </View>

        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Button
            flex
            variant="secondary"
            icon="school-outline"
            label="Compare schools"
            disabled={colleges.length < 2}
            onPress={() => router.push({ pathname: '/compare', params: { mode: 'colleges', course: course.id } })}
          />
          <Button
            flex
            variant="secondary"
            icon="git-compare-outline"
            label="Compare courses"
            onPress={() => router.push({ pathname: '/compare', params: { mode: 'courses', courses: course.id } })}
          />
        </View>

        {!!course.about && (
          <View style={card}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 8 }}>About</Text>
            <Text style={{ fontSize: 13, color: '#475569', lineHeight: 20 }}>{course.about}</Text>
          </View>
        )}

        {course.careers.length > 0 && (
          <View style={card}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 10 }}>Possible careers</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {course.careers.map((c) => (
                <Tag key={c} label={c} tone="slate" />
              ))}
            </View>
          </View>
        )}

        <View style={card}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 10 }}>Offered at</Text>
          {colleges.length === 0 ? (
            <Text style={{ fontSize: 13, color: '#64748B' }}>No school in IskolarNa offers this course yet.</Text>
          ) : (
            colleges.map((c, i) => (
              <TouchableOpacity
                key={c.id}
                activeOpacity={0.7}
                onPress={() => router.push(`/college/${c.id}`)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 12,
                  borderTopWidth: i === 0 ? 0 : 1,
                  borderTopColor: '#EEF2F7',
                }}
              >
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: '#0F172A' }}>{c.name}</Text>
                  <Text style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>
                    {[c.city, c.type].filter(Boolean).join(' · ')}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end', marginRight: 8 }}>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: '#1E3A8A' }}>
                    {formatTuition(tuitionFor(c, course.name).amount)}
                  </Text>
                  <Text style={{ fontSize: 10, color: '#94A3B8' }}>per semester</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
              </TouchableOpacity>
            ))
          )}
        </View>

        {scholarships.length > 0 && (
          <View style={card}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 4 }}>Scholarships you can look at</Text>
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
                {!!s.deadline && <DeadlineTag deadline={s.deadline} />}
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
