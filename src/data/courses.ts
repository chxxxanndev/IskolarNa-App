import { COLLEGES, type College } from './colleges';
import type { RiasecCode } from './riasec';

// Courses come from the Supabase `courses` table. `codes` lists the best-fitting interest types, strongest first.
export type Course = {
  id: string;
  name: string;
  codes: RiasecCode[];
  about: string;
  careers: string[];
};

/** Filled from Supabase after sign-in (see context/catalog.tsx). */
export const COURSES: Course[] = [];

export function collegesOffering(course: Course): College[] {
  return COLLEGES.filter((c) => c.programs.includes(course.name));
}

export function courseForProgram(programName: string): Course | undefined {
  return COURSES.find((c) => c.name === programName);
}
