import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { TouchableOpacity } from '@/components/ui/touchable';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ColumnHead, CompareRow, Insight, PickRow, StepCard } from '@/components/compare-ui';
import { DeadlineTag } from '@/components/deadline-tag';
import { Button, EmptyState, ProgressBar, Segmented, SearchBar, Tag, card } from '@/components/list-ui';
import { useAppState } from '@/context/app-state';
import { useNavScroll } from '@/context/nav-visibility';
import { formatTuition, tuitionFor, type College } from '@/data/colleges';
import type { Course } from '@/data/courses';
import { RIASEC_META } from '@/data/riasec';
import { useCatalog } from '@/hooks/use-catalog';
import { useToday } from '@/hooks/use-today';
import { isScholarshipOpen, sortByDeadline } from '@/lib/deadline';
import { courseFit } from '@/lib/match';

const MODES = ['Colleges', 'Courses'] as const;
type Mode = (typeof MODES)[number];

const MAX_COLLEGES = 3;
const MAX_COURSES = 2;
/** How many courses show before "Show all". */
const PREVIEW = 6;

const idList = (value?: string) => (value ?? '').split(',').map((v) => v.trim()).filter(Boolean);

/**
 * Compare screen.
 *  - Colleges: choose a COURSE first (tuition depends on the course), then up to 3 schools that offer it.
 *  - Courses: choose 2 courses and see how they differ.
 * Other screens can open it pre-filled: /compare?mode=colleges&course=<id>&ids=<collegeId,...>
 * or /compare?mode=courses&courses=<id,id>.
 */
export default function Compare() {
  const nav = useNavScroll();
  const today = useToday();
  const params = useLocalSearchParams<{ mode?: string; course?: string; ids?: string; courses?: string }>();
  const { colleges, courses, scholarships } = useCatalog();
  const { profile, hasMatched } = useAppState();

  const [mode, setMode] = useState<Mode>(params.mode === 'courses' ? 'Courses' : 'Colleges');
  const [courseId, setCourseId] = useState<string | null>(params.course ?? null);
  const [collegeIds, setCollegeIds] = useState<string[]>(idList(params.ids).slice(0, MAX_COLLEGES));
  const [courseIds, setCourseIds] = useState<string[]>(idList(params.courses).slice(0, MAX_COURSES));
  const [query, setQuery] = useState('');
  const [showAll, setShowAll] = useState(false);
  /** Schools the student came from (e.g. tapped Compare on a school's page): the course list starts with their programs. */
  const [scopeIds, setScopeIds] = useState<string[]>(idList(params.ids));
  const [scopeOff, setScopeOff] = useState(false);

  // Opened again from another screen with new details: follow them.
  const paramKey = `${params.mode ?? ''}|${params.course ?? ''}|${params.ids ?? ''}|${params.courses ?? ''}`;
  useEffect(() => {
    // Syncing state to the route params when another screen reopens Compare with new details.
    /* eslint-disable react-hooks/set-state-in-effect */
    if (params.mode === 'courses') setMode('Courses');
    else if (params.mode === 'colleges' || params.course || params.ids) setMode('Colleges');
    if (params.course !== undefined) setCourseId(params.course || null);
    if (params.ids !== undefined) {
      setCollegeIds(idList(params.ids).slice(0, MAX_COLLEGES));
      setScopeIds(idList(params.ids));
      setScopeOff(false);
    }
    if (params.courses !== undefined) setCourseIds(idList(params.courses).slice(0, MAX_COURSES));
    setQuery('');
    setShowAll(false);
    /* eslint-enable react-hooks/set-state-in-effect */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramKey]);

  // Which schools offer which course (by name, as the database links them).
  const offeredBy = useMemo(() => {
    const map = new Map<string, College[]>();
    for (const c of colleges) for (const p of c.programs) map.set(p, [...(map.get(p) ?? []), c]);
    return map;
  }, [colleges]);

  const course = courses.find((c) => c.id === courseId) ?? null;
  const candidates = useMemo(
    () => (course ? [...(offeredBy.get(course.name) ?? [])].sort((a, b) => a.name.localeCompare(b.name)) : []),
    [course, offeredBy],
  );
  const chosenColleges = collegeIds
    .map((id) => candidates.find((c) => c.id === id))
    .filter((c): c is College => !!c);
  const chosenCourses = courseIds.map((id) => courses.find((c) => c.id === id)).filter((c): c is Course => !!c);

  const resetPicker = () => {
    setQuery('');
    setShowAll(false);
  };

  const pickCourse = (c: Course) => {
    setCourseId(c.id);
    // Keep only the schools that also offer the new course.
    setCollegeIds((cur) => cur.filter((id) => (offeredBy.get(c.name) ?? []).some((col) => col.id === id)));
    resetPicker();
  };

  const toggleCollege = (id: string) =>
    setCollegeIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : cur.length >= MAX_COLLEGES ? cur : [...cur, id]));

  const toggleCourse = (id: string) =>
    setCourseIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : cur.length >= MAX_COURSES ? cur : [...cur, id]));

  const startOver = () => {
    setCourseId(null);
    setCollegeIds([]);
    setCourseIds([]);
    setScopeIds([]);
    resetPicker();
  };

  const openScholarshipsFor = (c: Course) =>
    sortByDeadline(
      scholarships.filter((s) => isScholarshipOpen(s, today) && ((s.courses ?? []).length === 0 || (s.courses ?? []).includes(c.name))),
      today,
    );

  const fitOf = (c: Course) => courseFit(c, profile);

  // ------------------------------------------------------------------------------------------
  // Course picker (shared by both modes)
  // ------------------------------------------------------------------------------------------
  const scopeColleges = colleges.filter((c) => scopeIds.includes(c.id));
  const scoped = mode === 'Colleges' && !course && scopeColleges.length > 0 && !scopeOff;

  const pickable = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = mode === 'Colleges' ? courses.filter((c) => (offeredBy.get(c.name) ?? []).length > 0) : [...courses];
    if (scoped) list = list.filter((c) => scopeColleges.every((col) => col.programs.includes(c.name)));
    if (q) list = list.filter((c) => c.name.toLowerCase().includes(q) || c.careers.some((x) => x.toLowerCase().includes(q)));
    return list.sort((a, b) => a.name.localeCompare(b.name));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courses, offeredBy, query, mode, scoped, scopeIds]);

  const visible = query || showAll ? pickable : pickable.slice(0, PREVIEW);

  const schoolsLabel = (c: Course) => {
    const n = (offeredBy.get(c.name) ?? []).length;
    return n === 0 ? 'Not offered yet' : `${n} ${n === 1 ? 'school' : 'schools'}`;
  };

  const searchBox = (placeholder: string) => (
    <View style={{ gap: 8 }}>
      <SearchBar value={query} onChangeText={setQuery} placeholder={placeholder} />
      {scoped && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Tag label={`Programs at ${scopeColleges.map((c) => c.short || c.name).join(' + ')}`} tone="blue" />
          <TouchableOpacity onPress={() => setScopeOff(true)} hitSlop={8}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#2563EB' }}>Show all courses</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  const moreButton =
    !query && pickable.length > PREVIEW ? (
      <TouchableOpacity onPress={() => setShowAll((v) => !v)} style={{ paddingTop: 12, alignItems: 'center' }}>
        <Text style={{ fontSize: 13, fontWeight: '700', color: '#2563EB' }}>
          {showAll ? 'Show fewer' : `Show all ${pickable.length} courses`}
        </Text>
      </TouchableOpacity>
    ) : null;

  const noCourses = (
    <Text style={{ fontSize: 13, color: '#64748B', paddingVertical: 12, textAlign: 'center' }}>
      {query ? 'No course matches your search.' : 'No courses to show yet.'}
    </Text>
  );

  // ------------------------------------------------------------------------------------------
  // Colleges mode
  // ------------------------------------------------------------------------------------------
  const collegesMode = () => {
    const rows = chosenColleges.map((c) => ({ college: c, tuition: tuitionFor(c, course?.name) }));
    const amounts = rows.map((r) => r.tuition.amount);
    const lowest = amounts.length ? Math.min(...amounts) : 0;
    const highest = amounts.length ? Math.max(...amounts) : 0;
    const cheapest = rows.filter((r) => r.tuition.amount === lowest);
    const unitOf = (c: College) => c.units.find((u) => course && u.programs.includes(course.name));
    const forCourse = course ? openScholarshipsFor(course) : [];
    const atMax = collegeIds.length >= MAX_COLLEGES;

    return (
      <>
        {/* Step 1: course */}
        {course ? (
          <StepCard
            step={1}
            done
            title="Course"
            right={
              <TouchableOpacity onPress={() => setCourseId(null)} hitSlop={8} accessibilityLabel="Change course">
                <Text style={{ fontSize: 13, fontWeight: '800', color: '#2563EB' }}>Change</Text>
              </TouchableOpacity>
            }
          >
            <Text style={{ fontSize: 17, fontWeight: '800', color: '#1E3A8A' }}>{course.name}</Text>
            <Text style={{ fontSize: 12, color: '#64748B', marginTop: 4 }}>
              Offered by {candidates.length} {candidates.length === 1 ? 'school' : 'schools'} in IskolarNa
              {hasMatched && course.codes.length > 0 ? ` · ${fitOf(course)}% fit with your interests` : ''}
            </Text>
          </StepCard>
        ) : (
          <StepCard step={1} title="Choose a course" hint="Tuition depends on the course, so start here. Then pick the schools you want to compare.">
            {searchBox('Search courses, e.g. Nursing')}
            <View style={{ marginTop: 6 }}>
              {visible.length === 0
                ? noCourses
                : visible.map((c, i) => (
                    <PickRow
                      key={c.id}
                      title={c.name}
                      subtitle={schoolsLabel(c) + (hasMatched && c.codes.length ? ` · ${fitOf(c)}% fit` : '')}
                      selected={false}
                      onPress={() => pickCourse(c)}
                      last={i === visible.length - 1}
                    />
                  ))}
              {moreButton}
            </View>
          </StepCard>
        )}

        {/* Step 2: schools */}
        <StepCard
          step={2}
          locked={!course}
          done={chosenColleges.length >= 2}
          title={`Choose up to ${MAX_COLLEGES} schools`}
          hint={
            !course
              ? 'Choose a course first.'
              : `Schools that offer ${course.name}. Tuition shown is for this course. ${chosenColleges.length}/${MAX_COLLEGES} selected.`
          }
          right={
            chosenColleges.length > 0 ? (
              <TouchableOpacity onPress={() => setCollegeIds([])} hitSlop={8}>
                <Text style={{ fontSize: 13, fontWeight: '800', color: '#2563EB' }}>Clear</Text>
              </TouchableOpacity>
            ) : undefined
          }
        >
          {course && candidates.length === 0 && (
            <Text style={{ fontSize: 13, color: '#64748B', lineHeight: 19 }}>
              No school in IskolarNa offers this course yet. Try another course.
            </Text>
          )}
          {course && candidates.length === 1 && (
            <Text style={{ fontSize: 13, color: '#B45309', lineHeight: 19, marginBottom: 6 }}>
              Only {candidates[0].short || candidates[0].name} offers this course, so there is nothing to compare yet. You can
              compare two courses instead.
            </Text>
          )}
          {course &&
            candidates.map((c, i) => {
              const on = collegeIds.includes(c.id);
              const t = tuitionFor(c, course.name);
              return (
                <PickRow
                  key={c.id}
                  multi
                  title={c.name}
                  subtitle={[c.type, c.city].filter(Boolean).join(' · ')}
                  trailing={formatTuition(t.amount)}
                  trailingNote={t.programSpecific ? 'per semester' : 'per semester (school rate)'}
                  selected={on}
                  disabled={!on && atMax}
                  onPress={() => toggleCollege(c.id)}
                  last={i === candidates.length - 1}
                />
              );
            })}
          {course && atMax && (
            <Text style={{ fontSize: 12, color: '#64748B', marginTop: 10 }}>
              You can compare up to {MAX_COLLEGES} schools at a time. Untick one to choose another.
            </Text>
          )}
        </StepCard>

        {/* Results */}
        {course && chosenColleges.length === 1 && candidates.length > 1 && (
          <Text style={{ textAlign: 'center', fontSize: 13, color: '#64748B' }}>Choose one more school to see the comparison.</Text>
        )}

        {course && chosenColleges.length >= 2 && (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
              <Text style={{ flex: 1, fontSize: 18, fontWeight: '800', color: '#1E3A8A' }}>Comparison</Text>
              <Tag label={course.name} tone="slate" />
            </View>

            {lowest < highest ? (
              <Insight
                icon="trending-down"
                title={`${cheapest.map((r) => r.college.short || r.college.name).join(' & ')} has the lowest tuition`}
                text={`For ${course.name}, that is ${formatTuition(lowest)} per semester, ${formatTuition(highest - lowest)} less than the highest (${formatTuition(highest)}). Over a year that is about ${formatTuition((highest - lowest) * 2)}.`}
              />
            ) : (
              <Insight
                icon="swap-horizontal"
                title="Same tuition at every school"
                text={`These schools charge ${formatTuition(lowest)} per semester for ${course.name}, so compare them on location, type and programs.`}
              />
            )}

            <View style={{ flexDirection: 'row', gap: 10 }}>
              {chosenColleges.map((c) => (
                <ColumnHead
                  key={c.id}
                  badge={c.short || c.name.slice(0, 4).toUpperCase()}
                  name={c.name}
                  sub={c.city}
                  onOpen={() => router.push(`/college/${c.id}`)}
                  onRemove={() => toggleCollege(c.id)}
                />
              ))}
            </View>

            <CompareRow
              label={`Tuition per semester · ${course.name}`}
              cells={rows.map(({ college, tuition }) => (
                <View key={college.id} style={{ gap: 6 }}>
                  <Text style={{ fontSize: 19, fontWeight: '800', color: tuition.amount === lowest && lowest < highest ? '#15803D' : '#0F172A' }}>
                    {formatTuition(tuition.amount)}
                  </Text>
                  {tuition.amount === lowest && lowest < highest ? (
                    <View style={{ alignSelf: 'flex-start' }}>
                      <Tag label="Lowest" tone="green" />
                    </View>
                  ) : null}
                  {!tuition.programSpecific && <Text style={{ fontSize: 10, color: '#94A3B8', lineHeight: 14 }}>School’s usual rate</Text>}
                </View>
              ))}
              note="Estimates per semester. Other fees may apply. Confirm with the school."
            />
            <CompareRow
              label="Estimated per school year"
              cells={rows.map(({ college, tuition }) => (
                <Text key={college.id} style={{ fontSize: 15, fontWeight: '700', color: '#334155' }}>
                  {formatTuition(tuition.amount * 2)}
                </Text>
              ))}
              note="Two semesters. Summer term not included."
            />
            <CompareRow
              label={`Where ${course.name} sits`}
              cells={chosenColleges.map((c) => (
                <Text key={c.id} style={{ fontSize: 13, color: '#334155', lineHeight: 18 }}>
                  {unitOf(c)?.name ?? 'Not placed in a college yet'}
                </Text>
              ))}
            />
            <CompareRow
              label="Type"
              cells={chosenColleges.map((c) => (
                <View key={c.id} style={{ alignSelf: 'flex-start' }}>
                  <Tag label={c.type} tone={c.type === 'Public' ? 'blue' : 'slate'} />
                </View>
              ))}
            />
            <CompareRow
              label="City"
              cells={chosenColleges.map((c) => (
                <Text key={c.id} style={{ fontSize: 13, color: '#334155' }}>
                  {c.city || '—'}
                </Text>
              ))}
            />
            <CompareRow
              label="Programs offered"
              cells={chosenColleges.map((c) => (
                <Text key={c.id} style={{ fontSize: 20, fontWeight: '800', color: '#2563EB' }}>
                  {c.programs.length}
                </Text>
              ))}
            />

            <View style={card}>
              <Text style={{ fontSize: 15, fontWeight: '800', color: '#0F172A' }}>Scholarships for {course.name}</Text>
              <Text style={{ fontSize: 12, color: '#64748B', marginTop: 2, marginBottom: 6 }}>Open for applications now. These apply whichever school you pick.</Text>
              {forCourse.length === 0 ? (
                <Text style={{ fontSize: 13, color: '#64748B', paddingVertical: 8 }}>No scholarships are open for this course right now.</Text>
              ) : (
                forCourse.slice(0, 4).map((s, i) => (
                  <TouchableOpacity
                    key={s.id}
                    activeOpacity={0.7}
                    onPress={() => router.push(`/scholarship/${s.id}`)}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: '#EEF2F7' }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: '#0F172A' }}>{s.name}</Text>
                      <Text style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>{s.grantor}</Text>
                    </View>
                    <DeadlineTag deadline={s.deadline} />
                  </TouchableOpacity>
                ))
              )}
            </View>

            <Button
              variant="secondary"
              icon="git-compare-outline"
              label="Compare this course with another"
              onPress={() => {
                setCourseIds([course.id]);
                resetPicker();
                setMode('Courses');
              }}
            />
          </>
        )}
      </>
    );
  };

  // ------------------------------------------------------------------------------------------
  // Courses mode
  // ------------------------------------------------------------------------------------------
  const coursesMode = () => {
    const [a, b] = chosenCourses;
    const both = chosenCourses.length === 2;
    const atMax = courseIds.length >= MAX_COURSES;

    const tuitionRange = (c: Course) => {
      const amounts = (offeredBy.get(c.name) ?? []).map((col) => tuitionFor(col, c.name).amount);
      return amounts.length ? { min: Math.min(...amounts), max: Math.max(...amounts) } : null;
    };
    const schoolsOf = (c: Course) => offeredBy.get(c.name) ?? [];
    const shared = both ? schoolsOf(a).filter((col) => schoolsOf(b).some((x) => x.id === col.id)) : [];
    const sharedCareers = both ? a.careers.filter((x) => b.careers.some((y) => y.toLowerCase() === x.toLowerCase())) : [];

    const winnerBy = (values: number[], higherIsBetter: boolean) => {
      if (values.length < 2 || values[0] === values[1]) return -1;
      return (values[0] > values[1]) === higherIsBetter ? 0 : 1;
    };

    return (
      <>
        <StepCard
          step={1}
          done={both}
          title={`Choose ${MAX_COURSES} courses`}
          hint={`${chosenCourses.length}/${MAX_COURSES} selected. You can compare two courses at a time.`}
          right={
            chosenCourses.length > 0 ? (
              <TouchableOpacity onPress={() => setCourseIds([])} hitSlop={8}>
                <Text style={{ fontSize: 13, fontWeight: '800', color: '#2563EB' }}>Clear</Text>
              </TouchableOpacity>
            ) : undefined
          }
        >
          {chosenCourses.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
              {chosenCourses.map((c) => (
                <TouchableOpacity
                  key={c.id}
                  onPress={() => toggleCourse(c.id)}
                  accessibilityLabel={`Remove ${c.name}`}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 12, paddingRight: 8, paddingVertical: 7, borderRadius: 16, backgroundColor: '#2563EB' }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#FFFFFF' }}>{c.name}</Text>
                  <Ionicons name="close-circle" size={16} color="#DBEAFE" />
                </TouchableOpacity>
              ))}
            </View>
          )}
          {searchBox('Search courses')}
          <View style={{ marginTop: 6 }}>
            {visible.length === 0
              ? noCourses
              : visible.map((c, i) => {
                  const on = courseIds.includes(c.id);
                  return (
                    <PickRow
                      key={c.id}
                      multi
                      title={c.name}
                      subtitle={schoolsLabel(c)}
                      selected={on}
                      disabled={!on && atMax}
                      onPress={() => toggleCourse(c.id)}
                      last={i === visible.length - 1}
                    />
                  );
                })}
            {moreButton}
          </View>
          {atMax && (
            <Text style={{ fontSize: 12, color: '#64748B', marginTop: 10 }}>Two courses at a time. Remove one to choose another.</Text>
          )}
        </StepCard>

        {chosenCourses.length === 1 && (
          <Text style={{ textAlign: 'center', fontSize: 13, color: '#64748B' }}>Choose one more course to see the comparison.</Text>
        )}

        {both && (
          <>
            <Text style={{ fontSize: 18, fontWeight: '800', color: '#1E3A8A', marginTop: 4 }}>Comparison</Text>

            {hasMatched && a.codes.length > 0 && b.codes.length > 0 && fitOf(a) !== fitOf(b) && (
              <Insight
                icon="compass"
                title={`${fitOf(a) > fitOf(b) ? a.name : b.name} fits you better`}
                text={`${Math.max(fitOf(a), fitOf(b))}% match with your interests, compared with ${Math.min(fitOf(a), fitOf(b))}% for the other course.`}
              />
            )}

            <View style={{ flexDirection: 'row', gap: 10 }}>
              {chosenCourses.map((c) => (
                <ColumnHead
                  key={c.id}
                  badge={c.codes.slice(0, 3).join('') || 'CRS'}
                  name={c.name}
                  sub={schoolsLabel(c)}
                  onOpen={() => router.push(`/course/${c.id}`)}
                  onRemove={() => toggleCourse(c.id)}
                />
              ))}
            </View>

            {hasMatched ? (
              <CompareRow
                label="Fit with your interests"
                cells={chosenCourses.map((c, i) => {
                  const fit = fitOf(c);
                  const best = winnerBy([fitOf(a), fitOf(b)], true) === i;
                  return (
                    <View key={c.id} style={{ gap: 8 }}>
                      <Text style={{ fontSize: 22, fontWeight: '800', color: best ? '#15803D' : '#1E3A8A' }}>{fit}%</Text>
                      <View style={{ flexDirection: 'row' }}>
                        <ProgressBar value={fit} color={best ? '#16A34A' : '#2563EB'} />
                      </View>
                      {best ? (
                        <View style={{ alignSelf: 'flex-start' }}>
                          <Tag label="Better fit" tone="green" />
                        </View>
                      ) : null}
                    </View>
                  );
                })}
                note="Based on your Course Match results."
              />
            ) : (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => router.push('/course-match')}
                style={{ ...card, flexDirection: 'row', alignItems: 'center', gap: 12 }}
              >
                <Ionicons name="compass-outline" size={24} color="#2563EB" />
                <Text style={{ flex: 1, fontSize: 13, color: '#334155', lineHeight: 19 }}>
                  <Text style={{ fontWeight: '800', color: '#0F172A' }}>See which fits you better. </Text>
                  Take Course Match to add a “fit with your interests” score to this comparison.
                </Text>
                <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
              </TouchableOpacity>
            )}

            <CompareRow
              label="Interest types (RIASEC)"
              cells={chosenCourses.map((c) => (
                <View key={c.id} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {c.codes.length === 0 ? (
                    <Text style={{ fontSize: 13, color: '#94A3B8' }}>—</Text>
                  ) : (
                    c.codes.slice(0, 3).map((code, i) => <Tag key={code} label={RIASEC_META[code]?.label ?? code} tone={i === 0 ? 'blue' : 'slate'} />)
                  )}
                </View>
              ))}
              note="Strongest fit first."
            />

            <CompareRow
              label="About"
              cells={chosenCourses.map((c) => (
                <Text key={c.id} style={{ fontSize: 13, color: '#475569', lineHeight: 19 }}>
                  {c.about || 'No description yet.'}
                </Text>
              ))}
            />

            <CompareRow
              label="Possible careers"
              cells={chosenCourses.map((c) => (
                <View key={c.id} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {c.careers.length === 0 ? (
                    <Text style={{ fontSize: 13, color: '#94A3B8' }}>—</Text>
                  ) : (
                    c.careers.slice(0, 6).map((x) => (
                      <Tag key={x} label={x} tone={sharedCareers.some((s) => s.toLowerCase() === x.toLowerCase()) ? 'blue' : 'slate'} />
                    ))
                  )}
                </View>
              ))}
              note={sharedCareers.length ? `Blue careers are shared by both courses (${sharedCareers.length}).` : undefined}
            />

            <CompareRow
              label="Schools offering it"
              cells={chosenCourses.map((c, i) => {
                const n = schoolsOf(c).length;
                const best = winnerBy([schoolsOf(a).length, schoolsOf(b).length], true) === i;
                return (
                  <View key={c.id} style={{ gap: 4 }}>
                    <Text style={{ fontSize: 22, fontWeight: '800', color: best ? '#15803D' : '#2563EB' }}>{n}</Text>
                    <Text style={{ fontSize: 12, color: '#64748B', lineHeight: 17 }} numberOfLines={3}>
                      {schoolsOf(c).map((s) => s.short || s.name).join(', ') || 'None yet'}
                    </Text>
                  </View>
                );
              })}
              note={shared.length ? `Both are offered at ${shared.map((s) => s.short || s.name).join(', ')}.` : 'No school offers both courses.'}
            />

            <CompareRow
              label="Tuition per semester"
              cells={chosenCourses.map((c, i) => {
                const r = tuitionRange(c);
                const mins = [tuitionRange(a)?.min, tuitionRange(b)?.min];
                const best = mins[0] !== undefined && mins[1] !== undefined && winnerBy(mins as number[], false) === i;
                return r ? (
                  <View key={c.id} style={{ gap: 4 }}>
                    <Text style={{ fontSize: 11, color: '#64748B' }}>From</Text>
                    <Text style={{ fontSize: 19, fontWeight: '800', color: best ? '#15803D' : '#0F172A' }}>{formatTuition(r.min)}</Text>
                    {r.max > r.min && <Text style={{ fontSize: 11, color: '#94A3B8' }}>up to {formatTuition(r.max)}</Text>}
                  </View>
                ) : (
                  <Text key={c.id} style={{ fontSize: 13, color: '#94A3B8' }}>
                    Not offered yet
                  </Text>
                );
              })}
              note="Range across the schools that offer each course. Compare schools for one course to see exact rates."
            />

            <CompareRow
              label="Open scholarships"
              cells={chosenCourses.map((c) => (
                <Text key={c.id} style={{ fontSize: 20, fontWeight: '800', color: '#2563EB' }}>
                  {openScholarshipsFor(c).length}
                </Text>
              ))}
              note="Open for applications now and covering the course (or any course)."
            />

            <View style={{ flexDirection: 'row', gap: 10 }}>
              {chosenCourses.map((c) => (
                <View key={c.id} style={{ flex: 1 }}>
                  <Button
                    variant="secondary"
                    icon="school-outline"
                    label="Compare schools"
                    disabled={schoolsOf(c).length < 2}
                    onPress={() => {
                      setCourseId(c.id);
                      setCollegeIds([]);
                      resetPicker();
                      setMode('Colleges');
                    }}
                  />
                </View>
              ))}
            </View>
            <Text style={{ textAlign: 'center', fontSize: 11, color: '#94A3B8' }}>
              Compare schools needs at least two schools offering the course.
            </Text>
          </>
        )}
      </>
    );
  };

  const loading = colleges.length === 0 && courses.length === 0;
  const anyPicked = mode === 'Colleges' ? !!course || collegeIds.length > 0 : courseIds.length > 0;

  return (
    <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: '#F8FAFF' }}>
      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: nav.bottomPad, gap: 14, width: '100%', maxWidth: 720, alignSelf: 'center' }}
        {...nav.scrollProps}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Segmented
          options={MODES}
          value={mode}
          onChange={(next) => {
            setMode(next);
            resetPicker();
          }}
        />
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ flex: 1, fontSize: 13, color: '#64748B', lineHeight: 19 }}>
            {mode === 'Colleges'
              ? 'Pick a course, then compare up to 3 schools that offer it.'
              : 'Pick 2 courses to see how they differ.'}
          </Text>
          {anyPicked && (
            <TouchableOpacity onPress={startOver} hitSlop={8} accessibilityLabel="Start over">
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#2563EB' }}>Start over</Text>
            </TouchableOpacity>
          )}
        </View>

        {loading ? (
          <EmptyState title="Loading the catalog" message="Colleges and courses will appear here in a moment." />
        ) : mode === 'Colleges' ? (
          collegesMode()
        ) : (
          coursesMode()
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
