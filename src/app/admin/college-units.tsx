import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

import { AdminScreen, CrudScreen } from '@/components/admin-ui';
import { EmptyState, card } from '@/components/list-ui';
import { ProgramTuitionEditor } from '@/components/program-tuition-editor';
import type { CollegeUnit } from '@/data/colleges';
import { useCatalog } from '@/hooks/use-catalog';

/** Admin: the academic colleges of one school (CCS, CBA, COE...) and the programs placed in each. */
export default function AdminCollegeUnits() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colleges, courses, upsertUnit, removeUnit } = useCatalog();
  const college = colleges.find((c) => c.id === id);

  if (!college) {
    return (
      <AdminScreen title="Academic colleges" subtitle="Manage" back>
        <EmptyState title="College not found" message="It may have been removed, or the list is still loading." />
      </AdminScreen>
    );
  }

  const placed = new Set(college.units.flatMap((u) => u.programs));
  const unplaced = college.programs.filter((p) => !placed.has(p));

  return (
    <AdminScreen title="Academic colleges" subtitle={college.name} back>
      <Text style={{ fontSize: 13, color: '#64748B', lineHeight: 19 }}>
        Add the colleges inside {college.short || college.name}, such as College of Computing Studies, then choose which
        programs each one offers. Students see them on the school&apos;s page.
      </Text>

      {unplaced.length > 0 && (
        <View style={{ ...card, flexDirection: 'row', gap: 10, backgroundColor: '#FFFBEB' }}>
          <Ionicons name="information-circle-outline" size={20} color="#B45309" style={{ marginTop: 1 }} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: '#92400E' }}>
              {unplaced.length} {unplaced.length === 1 ? 'program is' : 'programs are'} not in any college yet
            </Text>
            <Text style={{ fontSize: 12, color: '#92400E', marginTop: 3, lineHeight: 18 }}>{unplaced.join(', ')}</Text>
          </View>
        </View>
      )}

      <CrudScreen
        title="Colleges"
        noun="academic college"
        items={college.units}
        fields={[
          { key: 'name', label: 'Full name (e.g. College of Computing Studies)', kind: 'text' },
          { key: 'short', label: 'Short name (e.g. CCS)', kind: 'text' },
          {
            key: 'programs',
            label: 'Programs offered',
            kind: 'multiselect',
            options: courses.map((c) => c.name),
            hint: 'A program belongs to one college per school. Ticking one that is in another college moves it here.',
            optional: true,
          },
        ]}
        summary={(u) => {
          const x = u as unknown as CollegeUnit;
          return {
            title: x.name,
            sub: x.short || undefined,
            tags: x.programs.length ? x.programs : ['No programs yet'],
          };
        }}
        searchText={(u) => {
          const x = u as unknown as CollegeUnit;
          return `${x.name} ${x.short} ${x.programs.join(' ')}`;
        }}
        makeId={() => Date.now().toString(36)}
        onSave={(u) => upsertUnit(college.id, u as unknown as CollegeUnit)}
        onDelete={(unitId) => removeUnit(unitId)}
      />

      <ProgramTuitionEditor college={college} />
    </AdminScreen>
  );
}
