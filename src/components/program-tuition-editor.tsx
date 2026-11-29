import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import { Button, card } from '@/components/list-ui';
import type { College } from '@/data/colleges';
import { formatTuition } from '@/data/colleges';
import { useCatalog } from '@/hooks/use-catalog';

/**
 * Admin: tuition per semester for each program a school offers. Tuition depends on the course, so
 * students compare schools for one chosen course using these rates. A blank box means "use the
 * school's usual tuition".
 */
export function ProgramTuitionEditor({ college }: { college: College }) {
  const { setProgramTuition } = useCatalog();
  // What the admin has typed, by program. Absent = untouched (shows the saved value).
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const savedText = (program: string) =>
    college.programTuition[program] !== undefined ? String(college.programTuition[program]) : '';
  const shown = (program: string) => (draft[program] !== undefined ? draft[program] : savedText(program));

  const changes = useMemo(
    () => college.programs.filter((p) => draft[p] !== undefined && draft[p].trim() !== savedText(p)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [draft, college.programTuition, college.programs],
  );

  const save = async () => {
    setSaving(true);
    setSaved(false);
    let ok = true;
    for (const program of changes) {
      const text = draft[program].trim();
      const value = text === '' ? null : Math.max(0, Math.round(Number(text.replace(/[^0-9.]/g, '')) || 0));
      ok = (await setProgramTuition(college.id, program, value)) && ok;
      if (!ok) break; // the catalog already showed the reason
    }
    setSaving(false);
    if (ok) {
      setDraft({});
      setSaved(true);
    }
  };

  return (
    <View style={{ ...card, gap: 4 }}>
      <Text style={{ fontSize: 17, fontWeight: '800', color: '#0F172A' }}>Tuition per program</Text>
      <Text style={{ fontSize: 13, color: '#64748B', lineHeight: 19, marginBottom: 10 }}>
        Tuition depends on the course. Enter the amount per semester in pesos (0 = free). Leave a box empty to use{' '}
        {college.short || college.name}&apos;s usual tuition of {formatTuition(college.tuition)}.
      </Text>

      {college.programs.length === 0 ? (
        <Text style={{ fontSize: 13, color: '#64748B', paddingVertical: 8 }}>
          Add programs to an academic college above, then set their tuition here.
        </Text>
      ) : (
        college.programs.map((program, i) => {
          const edited = draft[program] !== undefined && draft[program].trim() !== savedText(program);
          return (
            <View
              key={program}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                paddingVertical: 10,
                borderTopWidth: i === 0 ? 0 : 1,
                borderTopColor: '#EEF2F7',
              }}
            >
              <Text style={{ flex: 1, fontSize: 14, fontWeight: '600', color: '#0F172A', lineHeight: 19 }}>{program}</Text>
              <View
                style={{
                  width: 130,
                  height: 46,
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: 12,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: edited ? '#2563EB' : '#DBE3F0',
                  backgroundColor: '#F8FAFC',
                }}
              >
                <Text style={{ fontSize: 15, color: '#64748B', marginRight: 4 }}>₱</Text>
                <TextInput
                  value={shown(program)}
                  onChangeText={(t) => {
                    setSaved(false);
                    setDraft((d) => ({ ...d, [program]: t.replace(/[^0-9]/g, '') }));
                  }}
                  keyboardType="number-pad"
                  placeholder={String(college.tuition)}
                  placeholderTextColor="#CBD5E1"
                  accessibilityLabel={`Tuition per semester for ${program}`}
                  style={{ flex: 1, fontSize: 15, color: '#0F172A' }}
                />
              </View>
            </View>
          );
        })
      )}

      {college.programs.length > 0 && (
        <View style={{ marginTop: 12, gap: 8 }}>
          <Button
            label={changes.length ? `Save ${changes.length} ${changes.length === 1 ? 'change' : 'changes'}` : 'Save tuition'}
            icon="checkmark"
            loading={saving}
            disabled={changes.length === 0}
            onPress={save}
          />
          {saved && (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <Ionicons name="checkmark-circle" size={16} color="#15803D" />
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#15803D' }}>Tuition saved</Text>
            </View>
          )}
        </View>
      )}
    </View>
  );
}
