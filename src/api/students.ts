import { supabase } from "@/api/client";
import { friendlyError, type ApiResult } from "@/api/errors";
import type { Student } from "@/data/students";

// The admin's view of signed-up students: the rows of the `profiles` table whose role is 'student'.
// Reading every profile and editing other people's rows only works for admins (see
// supabase/admin-students.sql); for anyone else the database returns nothing or refuses.

const STUDENT_COLUMNS = "id, name, email, level, strand, municipality, needs_scholarship";

type StudentRow = {
  id: string;
  name: string | null;
  email: string | null;
  level: string | null;
  strand: string | null;
  municipality: string | null;
  needs_scholarship: string | null;
};

const toStudent = (row: StudentRow): Student => ({
  id: row.id,
  name: row.name ?? "",
  email: row.email ?? "",
  level: row.level ?? "",
  strand: row.strand ?? "",
  municipality: row.municipality ?? "",
  needsScholarship: row.needs_scholarship ?? "",
});

/** Every student, A to Z. */
export async function fetchStudents(): Promise<ApiResult<Student[]>> {
  const { data, error } = await supabase
    .from("profiles")
    .select(STUDENT_COLUMNS)
    .eq("role", "student")
    .order("name");
  if (error) return { data: null, error: friendlyError(error.message) };
  return { data: (data as StudentRow[]).map(toStudent), error: null };
}

/**
 * Saves an admin's edits to a student. The email is not changed here: it belongs to the student's
 * sign-in account, not to the profile.
 */
export async function saveStudent(student: Student): Promise<ApiResult<Student>> {
  const { data, error } = await supabase
    .from("profiles")
    .update({
      name: student.name,
      level: student.level || null,
      strand: student.strand || null,
      municipality: student.municipality || null,
      needs_scholarship: student.needsScholarship || null,
    })
    .eq("id", student.id)
    .select(STUDENT_COLUMNS)
    .maybeSingle();
  if (error) return { data: null, error: friendlyError(error.message) };
  // An update that touches no row (not an admin, or the student is gone) comes back empty, not as an error.
  if (!data) return { data: null, error: "Could not save: you may not have permission to edit students." };
  return { data: toStudent(data as StudentRow), error: null };
}
