import { useContext, useMemo } from 'react';

import { CatalogContext } from '@/context/catalog';
import { COLLEGES } from '@/data/colleges';
import { COURSES } from '@/data/courses';
import { SCHOLARSHIPS } from '@/data/scholarships';
import { STUDENTS } from '@/data/students';

/** Returns fresh copies of every list (re-renders after each load or admin change) plus the edit actions. */
export function useCatalog() {
  const ctx = useContext(CatalogContext);
  const version = ctx?.version;
  // The lists are only re-copied when the catalog changes, so they stay stable between renders.
  const lists = useMemo(
    () => ({
      colleges: [...COLLEGES],
      scholarships: [...SCHOLARSHIPS],
      courses: [...COURSES],
      students: [...STUDENTS],
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [version],
  );
  if (!ctx) throw new Error('useCatalog must be used inside <CatalogProvider>');
  return { ...ctx, ...lists };
}
