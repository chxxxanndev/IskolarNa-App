import { createContext, useEffect, useState, type ReactNode } from 'react';
import { Alert } from 'react-native';

import {
  deleteCollege,
  deleteCollegeUnit,
  deleteCourse,
  deleteScholarship,
  fetchColleges,
  fetchCourses,
  fetchScholarships,
  saveCollege,
  saveCollegeUnit,
  saveCourse,
  saveProgramTuition,
  saveScholarship,
} from '@/api/catalog';
import { fetchStudents, saveStudent } from '@/api/students';
import { useAppState } from '@/context/app-state';
import type { College, CollegeUnit } from '@/data/colleges';
import type { Course } from '@/data/courses';
import type { Scholarship } from '@/data/scholarships';
import type { Student } from '@/data/students';
import type { PickedImage } from '@/lib/pick-image';

import { COLLEGES } from '@/data/colleges';
import { COURSES } from '@/data/courses';
import { SCHOLARSHIPS } from '@/data/scholarships';
import { STUDENTS } from '@/data/students';

// Everything here is backed by Supabase. The arrays in /data act as a cache: they are filled after
// sign-in (students only for admins), edited in place when an admin saves, and emptied on sign-out.
// Screens read them through useCatalog(), which re-renders them whenever `version` changes.
const STORES = { colleges: COLLEGES, scholarships: SCHOLARSHIPS, courses: COURSES, students: STUDENTS };
export type CatalogKind = keyof typeof STORES;

type Catalog = {
  version: number; // changes after every edit or load, so lists can be re-copied
  /** true until the first load after sign-in has finished */
  loading: boolean;
  /** why the last load failed, or '' */
  error: string;
  /** loads everything again */
  reload: () => void;
  upsert: (kind: CatalogKind, item: { id: string }) => Promise<void>;
  /** Adds or edits an academic college (and the programs placed in it) of one school. */
  upsertUnit: (collegeId: string, unit: CollegeUnit) => Promise<void>;
  removeUnit: (unitId: string) => Promise<void>;
  /** Sets the tuition per semester of one program at one school (null clears it). Returns true when saved. */
  setProgramTuition: (collegeId: string, courseName: string, tuition: number | null) => Promise<boolean>;
  remove: (kind: CatalogKind, id: string) => Promise<void>;
};

export const CatalogContext = createContext<Catalog | null>(null);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [version, setVersion] = useState(0); // bump to re-render subscribers after an in-place edit
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { signedIn, isAdmin } = useAppState();

  // Colleges and scholarships list their courses by name, so reload them whenever a course changes.
  const loadColleges = async () => {
    const result = await fetchColleges();
    if (result.error !== null) return result.error;
    COLLEGES.splice(0, COLLEGES.length, ...result.data);
    setVersion((v) => v + 1);
    return '';
  };

  const loadScholarships = async () => {
    const result = await fetchScholarships();
    if (result.error !== null) return result.error;
    SCHOLARSHIPS.splice(0, SCHOLARSHIPS.length, ...result.data);
    setVersion((v) => v + 1);
    return '';
  };

  const loadCourses = async () => {
    const result = await fetchCourses();
    if (result.error !== null) return result.error;
    COURSES.splice(0, COURSES.length, ...result.data);
    setVersion((v) => v + 1);
    return '';
  };

  const loadStudents = async () => {
    const result = await fetchStudents();
    if (result.error !== null) return result.error;
    STUDENTS.splice(0, STUDENTS.length, ...result.data);
    setVersion((v) => v + 1);
    return '';
  };

  const clearAll = () => {
    for (const list of Object.values(STORES)) (list as unknown[]).splice(0, list.length);
    setError('');
    setLoading(true);
    setVersion((v) => v + 1);
  };

  const loadAll = async () => {
    const problems = await Promise.all([
      loadCourses(),
      loadColleges(),
      loadScholarships(),
      isAdmin ? loadStudents() : Promise.resolve(''),
    ]);
    const first = problems.find(Boolean) ?? '';
    if (first) console.warn('Could not load the catalog:', first);
    setError(first);
    setLoading(false);
  };

  // Reading needs a signed-in user, so load once someone is signed in (and again if their role changes).
  // On sign-out the cached lists are emptied so the next person never sees them.
  useEffect(() => {
    // Clearing the cache on sign-out has to re-render the screens that read it.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!signedIn) clearAll();
    else void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn, isAdmin]);

  const value: Catalog = {
    version,
    loading,
    error,
    reload: () => {
      setLoading(true);
      void loadAll();
    },
    upsert: async (kind, item) => {
      if (kind === 'courses') {
        const saved = await saveCourse(item as unknown as Course);
        if (saved.error !== null) return Alert.alert('Could not save', saved.error);
        item = saved.data;
      }
      if (kind === 'colleges') {
        const saved = await saveCollege(item as unknown as College, (item as { imagePick?: PickedImage }).imagePick);
        if (saved.error !== null) return Alert.alert('Could not save', saved.error);
        item = saved.data;
      }
      if (kind === 'scholarships') {
        const saved = await saveScholarship(item as unknown as Scholarship, (item as { imagePick?: PickedImage }).imagePick);
        if (saved.error !== null) return Alert.alert('Could not save', saved.error);
        item = saved.data;
      }
      if (kind === 'students') {
        const saved = await saveStudent(item as unknown as Student);
        if (saved.error !== null) return Alert.alert('Could not save', saved.error);
        item = saved.data;
      }
      const list = STORES[kind] as { id: string }[];
      const i = list.findIndex((x) => x.id === item.id);
      if (i >= 0) list[i] = item;
      else list.push(item);
      setVersion((v) => v + 1);
      if (kind === 'courses') {
        // a renamed course changes the names that colleges and scholarships list
        void loadColleges();
        void loadScholarships();
      }
    },
    upsertUnit: async (collegeId, unit) => {
      const saved = await saveCollegeUnit(collegeId, unit);
      if (saved.error !== null) return Alert.alert('Could not save', saved.error);
      await loadColleges();
    },
    removeUnit: async (unitId) => {
      const deleted = await deleteCollegeUnit(unitId);
      if (deleted.error !== null) return Alert.alert('Could not delete', deleted.error);
      await loadColleges();
    },
    setProgramTuition: async (collegeId, courseName, tuition) => {
      const saved = await saveProgramTuition(collegeId, courseName, tuition);
      if (saved.error !== null) {
        Alert.alert('Could not save tuition', saved.error);
        return false;
      }
      await loadColleges();
      return true;
    },
    remove: async (kind, id) => {
      // Students sign up on their own; an admin can edit them but not delete their sign-in account.
      if (kind === 'students') return Alert.alert('Not available', 'Student accounts cannot be deleted from the app.');
      if (kind === 'courses') {
        const deleted = await deleteCourse(id);
        if (deleted.error !== null) return Alert.alert('Could not delete', deleted.error);
      }
      if (kind === 'colleges') {
        const deleted = await deleteCollege(id);
        if (deleted.error !== null) return Alert.alert('Could not delete', deleted.error);
      }
      if (kind === 'scholarships') {
        const deleted = await deleteScholarship(id);
        if (deleted.error !== null) return Alert.alert('Could not delete', deleted.error);
      }
      const list = STORES[kind] as { id: string }[];
      const i = list.findIndex((x) => x.id === id);
      if (i >= 0) list.splice(i, 1);
      setVersion((v) => v + 1);
      if (kind === 'courses') {
        void loadColleges();
        void loadScholarships();
      }
    },
  };

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}