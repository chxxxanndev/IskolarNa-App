import { AdminScreen, CrudScreen } from '@/components/admin-ui';
import type { Scholarship } from '@/data/scholarships';
import { useCatalog } from '@/hooks/use-catalog';
import { useToday } from '@/hooks/use-today';
import { deadlineInfo } from '@/lib/deadline';

export default function AdminScholarships() {
  const { scholarships, courses, upsert, remove } = useCatalog();
  const today = useToday();
  return (
    <AdminScreen title="Scholarships" subtitle="Manage">
      <CrudScreen
        title="Scholarships"
        noun="scholarship"
        items={scholarships}
        picture={{ label: 'Logo or poster', aspect: [1, 1] }}
        fields={[
          { key: 'name', label: 'Name', kind: 'text' },
          { key: 'grantor', label: 'Grantor', kind: 'text' },
          { key: 'level', label: 'Level', kind: 'select', options: ['National', 'Local'] },
          { key: 'benefit', label: 'Benefit (one line)', kind: 'text' },
          { key: 'deadline', label: 'Application closing date', kind: 'date' },
          { key: 'applyUrl', label: 'Application link (where students apply, optional)', kind: 'text', optional: true },
          { key: 'about', label: 'About', kind: 'multiline' },
          { key: 'eligibility', label: 'Eligibility', kind: 'list' },
          { key: 'requirements', label: 'Requirements', kind: 'list' },
          { key: 'courses', label: 'Courses covered (leave empty for any course)', kind: 'multiselect', options: courses.map((c) => c.name), optional: true },
        ]}
        summary={(s) => {
          const x = s as unknown as Scholarship;
          const info = deadlineInfo(x.deadline, today);
          const closes = info.dateLabel ? (info.isOpen ? `Closes ${info.dateLabel}` : `Closed ${info.dateLabel}`) : 'No closing date';
          return {
            title: x.name,
            sub: `${x.grantor} · ${x.level}`,
            tags: [info.isOpen ? `Open · ${info.long}` : 'Closed', closes, x.benefit].filter(Boolean),
          };
        }}
        searchText={(s) => {
          const x = s as unknown as Scholarship;
          return `${x.name} ${x.grantor} ${x.level} ${x.benefit}`;
        }}
        makeId={() => Date.now().toString(36)}
        onSave={(s) => upsert('scholarships', s)}
        onDelete={(id) => remove('scholarships', id)}
      />
    </AdminScreen>
  );
}