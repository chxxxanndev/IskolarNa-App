// Colleges come from the Supabase `colleges` table.
export type CollegeType = 'Public' | 'Private';

/** An academic college inside a school, e.g. "College of Computing Studies" (CCS), with its programs by name. */
export type CollegeUnit = {
  id: string;
  name: string;
  short: string;
  programs: string[];
};

export type College = {
  id: string;
  name: string;
  short: string;
  city: string;
  type: CollegeType;
  /** The school's usual tuition per semester in pesos (0 = free). Used for programs without their own rate. */
  tuition: number;
  /** Tuition per semester set for a specific program, by course name. Only programs the admin priced appear here. */
  programTuition: Record<string, number>;
  about: string;
  /** Every program the school offers (names), whether or not it is placed in an academic college. */
  programs: string[];
  /** The school's academic colleges, A to Z. Empty until an admin adds some. */
  units: CollegeUnit[];
  /** Photo of the school or campus (link), if an admin uploaded one. */
  imageUrl?: string;
};

/** Filled from Supabase after sign-in (see context/catalog.tsx). */
export const COLLEGES: College[] = [];

export const formatTuition = (n: number) => (n <= 0 ? 'Free' : `₱${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`);

/** Tuition per semester for one program at a school: the program's own rate, else the school's usual tuition. */
export function tuitionFor(college: College, program?: string): { amount: number; programSpecific: boolean } {
  const own = program ? college.programTuition[program] : undefined;
  return own !== undefined ? { amount: own, programSpecific: true } : { amount: college.tuition, programSpecific: false };
}
