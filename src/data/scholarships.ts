// Scholarships come from the Supabase `scholarships` table.
export type ScholarshipLevel = 'National' | 'Local';

export type Scholarship = {
  id: string;
  name: string;
  grantor: string;
  level: ScholarshipLevel;
  benefit: string;
  /** Application deadline as yyyy-mm-dd (from the database). */
  deadline?: string | null;
  /** Worked out from `deadline` when the list loads. */
  daysLeft: number;
  about: string;
  eligibility: string[];
  requirements: string[];
  /** Where students apply or read the posting (http/https link). Empty = none. */
  applyUrl?: string;
  /** Logo or poster (link), if an admin uploaded one. */
  imageUrl?: string;
  /** Names of the courses it covers. Empty = open to any course. */
  courses?: string[];
};

/** Filled from Supabase after sign-in (see context/catalog.tsx). */
export const SCHOLARSHIPS: Scholarship[] = [];