// Scholarships come from the Supabase `scholarships` table.
export type ScholarshipLevel = 'National' | 'Local';

export type Scholarship = {
  id: string;
  name: string;
  grantor: string;
  level: ScholarshipLevel;
  benefit: string;
  /**
   * The closing date the admin set, as yyyy-mm-dd. Whether the scholarship is open, closing soon or
   * closed is worked out from this date when a screen is drawn (see lib/deadline.ts).
   */
  deadline?: string | null;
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