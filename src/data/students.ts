// One signed-up student (a row of the `profiles` table).
export type Student = {
  id: string;
  name: string;
  email: string;
  level: string;
  strand: string;
  municipality: string;
  needsScholarship: string;
};

/** Filled from the `profiles` table for admins (see context/catalog.tsx). */
export const STUDENTS: Student[] = [];
