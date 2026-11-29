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
  /** Estimated tuition per semester in pesos. 0 = free tuition. */
  tuition: number;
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