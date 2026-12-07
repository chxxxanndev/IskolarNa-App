import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { TouchableOpacity } from '@/components/ui/touchable';

import { Button, EmptyState, ProgressBar, Tag } from '@/components/list-ui';
import { useAppState } from '@/context/app-state';
import { formatTuition, tuitionFor, type College } from '@/data/colleges';
import { RIASEC_META, type RiasecCode } from '@/data/riasec';
import { useCatalog } from '@/hooks/use-catalog';
import { courseFit } from '@/lib/match';

const NAVY = '#1E3A8A';
const INK = '#0F172A';
const MUTED = '#64748B';
const LINE = '#E2E8F0';

type Group = { key: string; name: string; short: string; programs: string[] };
type Selected = { program: string; group: string };

/** The little coloured letters (R, I, A, S, E, C) that show which interest types a program suits. */
function CodeChips({ codes, size = 24 }: { codes: RiasecCode[]; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {codes.map((code, i) => (
        <View
          key={code}
          accessibilityLabel={`${RIASEC_META[code].label} interest`}
          style={{
            width: size,
            height: size,
            borderRadius: 8,
            backgroundColor: i === 0 ? NAVY : '#DBEAFE',
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <Text style={{ fontSize: size * 0.5, fontWeight: '800', color: i === 0 ? '#FFFFFF' : NAVY }}>{code}</Text>
        </View>
      ))}
    </View>
  );
}

/**
 * "Colleges and programs" section of a school's page. A list of the school's academic colleges
 * (CCS, CBA, COE...); tapping one opens its programs; tapping a program opens a short detail sheet
 * with an overview and the interest types (RIASEC) it suits.
 */
export function CollegePrograms({ college }: { college: College }) {
  const { courses } = useCatalog();
  const [open, setOpen] = useState<string | null>(null);
  const [selected, setSelected] = useState<Selected | null>(null);

  const placed = new Set(college.units.flatMap((u) => u.programs));
  const others = college.programs.filter((p) => !placed.has(p));
  const groups: Group[] = [
    ...college.units.map((u) => ({ key: u.id, name: u.name, short: u.short, programs: u.programs })),
    ...(others.length && college.units.length ? [{ key: 'other', name: 'Other programs', short: '+', programs: others }] : []),
  ];
  const courseOf = (name: string) => courses.find((c) => c.name === name);

  const programRow = (program: string, group: string, last: boolean) => {
    const course = courseOf(program);
    return (
      <TouchableOpacity
        key={program}
        activeOpacity={0.7}
        onPress={() => setSelected({ program, group })}
        accessibilityRole="button"
        accessibilityLabel={`${program}, view details`}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingVertical: 13,
          borderBottomWidth: last ? 0 : 1,
          borderBottomColor: '#EEF2F7',
        }}
      >
        <Text style={{ flex: 1, fontSize: 14, fontWeight: '600', color: INK, lineHeight: 19 }}>{program}</Text>
        {course && course.codes.length > 0 && <CodeChips codes={course.codes.slice(0, 3)} />}
        <Ionicons name="chevron-forward" size={16} color="#94A3B8" />
      </TouchableOpacity>
    );
  };

  return (
    <View
      style={{
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        borderWidth: 1,
        borderColor: LINE,
        overflow: 'hidden',
      }}
    >
      <View style={{ padding: 18, paddingBottom: 14 }}>
        <Text style={{ fontSize: 17, fontWeight: '800', color: INK }}>
          {groups.length > 0 ? 'Colleges and programs' : 'Programs offered'}
        </Text>
        <Text style={{ fontSize: 13, color: MUTED, marginTop: 4, lineHeight: 19 }}>
          {groups.length > 0
            ? 'Choose a college to see the programs it offers, then tap a program for details.'
            : 'Tap a program for details.'}
        </Text>
      </View>

      {college.programs.length === 0 ? (
        <View style={{ paddingHorizontal: 18, paddingBottom: 18 }}>
          <EmptyState title="No programs listed yet" message="This school has not added its programs." />
        </View>
      ) : groups.length === 0 ? (
        <View style={{ paddingHorizontal: 18, paddingBottom: 6, borderTopWidth: 1, borderTopColor: LINE }}>
          {college.programs.map((p, i) => programRow(p, college.name, i === college.programs.length - 1))}
        </View>
      ) : (
        groups.map((g) => {
          const isOpen = open === g.key;
          return (
            <View key={g.key} style={{ borderTopWidth: 1, borderTopColor: LINE, backgroundColor: isOpen ? '#F8FAFF' : '#FFFFFF' }}>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setOpen(isOpen ? null : g.key)}
                accessibilityRole="button"
                accessibilityState={{ expanded: isOpen }}
                accessibilityLabel={`${g.name}, ${g.programs.length} programs`}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingVertical: 14 }}
              >
                <View
                  style={{
                    minWidth: 48,
                    height: 48,
                    paddingHorizontal: 6,
                    borderRadius: 14,
                    backgroundColor: isOpen ? NAVY : '#EFF6FF',
                    justifyContent: 'center',
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ fontSize: g.short.length > 3 ? 12 : 14, fontWeight: '800', color: isOpen ? '#FFFFFF' : NAVY }}>
                    {g.short || g.name.slice(0, 3).toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: INK, lineHeight: 20 }}>{g.name}</Text>
                  <Text style={{ fontSize: 12, color: MUTED, marginTop: 2 }}>
                    {g.programs.length} {g.programs.length === 1 ? 'program' : 'programs'}
                  </Text>
                </View>
                <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={20} color={isOpen ? NAVY : '#94A3B8'} />
              </TouchableOpacity>

              {isOpen && (
                <View style={{ marginLeft: 18 + 24, marginRight: 18, paddingLeft: 14, marginBottom: 12, borderLeftWidth: 2, borderLeftColor: '#BFDBFE' }}>
                  {g.programs.length === 0 ? (
                    <Text style={{ fontSize: 13, color: MUTED, paddingVertical: 10 }}>No programs listed yet.</Text>
                  ) : (
                    g.programs.map((p, i) => programRow(p, g.name, i === g.programs.length - 1))
                  )}
                </View>
              )}
            </View>
          );
        })
      )}

      <ProgramSheet
        college={college}
        selected={selected}
        course={selected ? courseOf(selected.program) : undefined}
        onClose={() => setSelected(null)}
      />
    </View>
  );
}

function ProgramSheet({
  college,
  selected,
  course,
  onClose,
}: {
  college: College;
  selected: Selected | null;
  course: ReturnType<typeof useCatalog>['courses'][number] | undefined;
  onClose: () => void;
}) {
  const { profile, hasMatched } = useAppState();
  const codes = course?.codes.slice(0, 3) ?? [];
  const fit = course ? courseFit(course, profile) : 0;

  return (
    <Modal visible={selected !== null} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        accessibilityLabel="Close details"
        style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.45)', justifyContent: 'flex-end' }}
      >
        {/* Inner Pressable swallows taps so touching the sheet does not close it */}
        <Pressable
          onPress={() => {}}
          style={{
            width: '100%',
            maxWidth: 640,
            alignSelf: 'center',
            maxHeight: '88%',
            backgroundColor: '#FFFFFF',
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            paddingTop: 10,
          }}
        >
          <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: '#CBD5E1', marginBottom: 6 }} />
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingHorizontal: 22, paddingTop: 8, paddingBottom: 14 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 22, fontWeight: '800', color: NAVY, letterSpacing: -0.4, lineHeight: 28 }}>
                {selected?.program}
              </Text>
              <Text style={{ fontSize: 13, color: MUTED, marginTop: 4 }}>
                {selected?.group === college.name ? college.name : `${selected?.group}, ${college.short || college.name}`}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={10}
              accessibilityLabel="Close"
              style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#F1F5F9', justifyContent: 'center', alignItems: 'center' }}
            >
              <Ionicons name="close" size={20} color="#475569" />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={{ paddingHorizontal: 22, paddingBottom: 28, gap: 22 }} showsVerticalScrollIndicator={false}>
            {!course ? (
              <Text style={{ fontSize: 14, color: MUTED, lineHeight: 21 }}>
                More details about this program have not been added yet.
              </Text>
            ) : (
              <>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, backgroundColor: '#F0FDF4', borderWidth: 1, borderColor: '#BBF7D0' }}>
                  <Ionicons name="cash-outline" size={22} color="#15803D" />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 12, color: '#166534' }}>
                      Tuition per semester{tuitionFor(college, course.name).programSpecific ? '' : ' (school’s usual rate)'}
                    </Text>
                    <Text style={{ fontSize: 18, fontWeight: '800', color: '#14532D', marginTop: 1 }}>
                      {formatTuition(tuitionFor(college, course.name).amount)}
                    </Text>
                  </View>
                </View>

                <View>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: INK, marginBottom: 6 }}>Overview</Text>
                  <Text style={{ fontSize: 14, color: '#334155', lineHeight: 22 }}>
                    {course.about || 'No description has been added yet.'}
                  </Text>
                </View>

                {codes.length > 0 && (
                  <View>
                    <Text style={{ fontSize: 15, fontWeight: '700', color: INK }}>Who it suits</Text>
                    <Text style={{ fontSize: 12, color: MUTED, marginTop: 2, marginBottom: 12 }}>
                      Matching interest types (RIASEC), strongest first.
                    </Text>
                    <View style={{ gap: 12 }}>
                      {codes.map((code, i) => (
                        <View key={code} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                          <CodeChips codes={[code]} size={38} />
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 14, fontWeight: '700', color: INK }}>
                              {RIASEC_META[code].label}
                              {i === 0 ? '  ·  best fit' : ''}
                            </Text>
                            <Text style={{ fontSize: 12, color: MUTED, marginTop: 1, lineHeight: 17 }}>{RIASEC_META[code].blurb}</Text>
                          </View>
                        </View>
                      ))}
                    </View>
                  </View>
                )}

                {hasMatched ? (
                  <View style={{ backgroundColor: '#F8FAFF', borderRadius: 16, borderWidth: 1, borderColor: '#DBEAFE', padding: 14, gap: 8 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: INK }}>Your fit</Text>
                      <Text style={{ fontSize: 14, fontWeight: '800', color: NAVY }}>{fit}%</Text>
                    </View>
                    <ProgressBar value={fit} />
                    <Text style={{ fontSize: 12, color: MUTED }}>Based on your Course Match results.</Text>
                  </View>
                ) : (
                  <View style={{ gap: 10 }}>
                    <Text style={{ fontSize: 13, color: MUTED, lineHeight: 19 }}>
                      Take Course Match to see how well this program fits your interests.
                    </Text>
                    <Button
                      label="Take Course Match"
                      icon="compass-outline"
                      variant="secondary"
                      onPress={() => {
                        onClose();
                        router.push('/course-match');
                      }}
                    />
                  </View>
                )}

                <Button
                  label="Compare schools for this program"
                  icon="git-compare-outline"
                  variant="secondary"
                  onPress={() => {
                    onClose();
                    router.push({ pathname: '/compare', params: { mode: 'colleges', course: course.id, ids: college.id } });
                  }}
                />

                {course.careers.length > 0 && (
                  <View>
                    <Text style={{ fontSize: 15, fontWeight: '700', color: INK, marginBottom: 10 }}>Possible careers</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      {course.careers.slice(0, 6).map((c) => (
                        <Tag key={c} label={c} tone="slate" />
                      ))}
                    </View>
                  </View>
                )}
              </>
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
