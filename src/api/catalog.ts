import { supabase } from "@/api/client";
import { friendlyError, type ApiResult } from "@/api/errors";
import { uploadImage } from "@/api/images";
import type { College, CollegeUnit } from "@/data/colleges";
import type { Course } from "@/data/courses";
import type { RiasecCode } from "@/data/riasec";
import type { Scholarship } from "@/data/scholarships";
import type { PickedImage } from "@/lib/pick-image";

// Courses table: id (text), name, codes[], about, careers[]. Any text column can be empty in the database.
const COURSE_COLUMNS = "id, name, codes, about, careers";

type CourseRow = {
  id: string;
  name: string;
  codes: string[] | null;
  about: string | null;
  careers: string[] | null;
};

function toCourse(row: CourseRow): Course {
  return {
    id: row.id,
    name: row.name,
    codes: (row.codes ?? []) as RiasecCode[],
    about: row.about ?? "",
    careers: row.careers ?? [],
  };
}

/** Every course, A to Z. */
export async function fetchCourses(): Promise<ApiResult<Course[]>> {
  const { data, error } = await supabase
    .from("courses")
    .select(COURSE_COLUMNS)
    .order("name");
  if (error) return { data: null, error: friendlyError(error.message) };
  return { data: (data as CourseRow[]).map(toCourse), error: null };
}

/** Adds the course, or updates it when a course with the same id already exists. */
export async function saveCourse(course: Course): Promise<ApiResult<Course>> {
  const { data, error } = await supabase
    .from("courses")
    .upsert({
      id: course.id,
      name: course.name,
      codes: course.codes,
      about: course.about,
      careers: course.careers,
    })
    .select(COURSE_COLUMNS)
    .single();
  if (error) return { data: null, error: friendlyError(error.message) };
  return { data: toCourse(data as CourseRow), error: null };
}

export async function deleteCourse(id: string): Promise<ApiResult<null>> {
  const { error } = await supabase.from("courses").delete().eq("id", id);
  if (error) return { data: null, error: friendlyError(error.message) };
  return { data: null, error: null };
}

// ---------------------------------------------------------------------------------------------
// Colleges. The programs a college offers live in the `college_programs` link table; here they
// are turned back into a list of course names so the screens keep reading `college.programs`.
// ---------------------------------------------------------------------------------------------
const COLLEGE_BASE = "id, name, short, city, type, tuition, about, image_url";
// Newest first. Each shape is tried in turn so the app keeps working before the optional SQL files
// (supabase/college-units.sql, supabase/program-tuition.sql) have been run.
const COLLEGE_COLUMNS = `${COLLEGE_BASE}, college_units(id, name, short), college_programs(unit_id, tuition, courses(name))`;
const COLLEGE_COLUMNS_UNITS = `${COLLEGE_BASE}, college_units(id, name, short), college_programs(unit_id, courses(name))`;
const COLLEGE_COLUMNS_LEGACY = `${COLLEGE_BASE}, college_programs(courses(name))`;

type CollegeRow = {
  id: string;
  name: string;
  short: string | null;
  city: string | null;
  type: string;
  tuition: number;
  about: string | null;
  image_url: string | null;
  college_units?: { id: string; name: string; short: string | null }[] | null;
  college_programs:
    | { unit_id?: string | null; tuition?: number | null; courses: { name: string } | null }[]
    | null;
};

function toCollege(row: CollegeRow): College {
  const links = row.college_programs ?? [];
  const nameOf = (link: (typeof links)[number]) => link.courses?.name;
  const programs = links
    .map(nameOf)
    .filter((name): name is string => !!name)
    .sort();
  const programTuition: Record<string, number> = {};
  for (const link of links) {
    const name = nameOf(link);
    if (name && typeof link.tuition === "number") programTuition[name] = link.tuition;
  }
  const units: CollegeUnit[] = (row.college_units ?? [])
    .map((u) => ({
      id: u.id,
      name: u.name,
      short: u.short ?? "",
      programs: links
        .filter((link) => link.unit_id === u.id)
        .map(nameOf)
        .filter((name): name is string => !!name)
        .sort(),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return {
    id: row.id,
    name: row.name,
    short: row.short ?? "",
    city: row.city ?? "",
    type: row.type === "Private" ? "Private" : "Public",
    tuition: row.tuition,
    programTuition,
    about: row.about ?? "",
    programs,
    units,
    imageUrl: row.image_url ?? "",
  };
}

/**
 * Makes the link table hold exactly the given courses (by name) for one college or scholarship.
 * Returns an error message, or null when everything was saved.
 */
async function syncCourseLinks(
  table: "college_programs" | "scholarship_courses",
  ownerColumn: "college_id" | "scholarship_id",
  ownerId: string,
  courseNames: string[],
): Promise<string | null> {
  const courses = await supabase.from("courses").select("id").in("name", courseNames);
  if (courses.error) return friendlyError(courses.error.message);
  const courseIds = (courses.data as { id: string }[]).map((c) => c.id);

  // Add the new links first, then remove the ones that were unticked.
  if (courseIds.length > 0) {
    const added = await supabase
      .from(table)
      .upsert(courseIds.map((course_id) => ({ [ownerColumn]: ownerId, course_id })));
    if (added.error) return friendlyError(added.error.message);
  }
  const prune = supabase.from(table).delete().eq(ownerColumn, ownerId);
  const pruned = courseIds.length
    ? await prune.not("course_id", "in", `(${courseIds.map((id) => `"${id}"`).join(",")})`)
    : await prune;
  return pruned.error ? friendlyError(pruned.error.message) : null;
}

/** Uploads a college photo or scholarship logo and saves its link on the row. Returns an error message, or null. */
async function savePicture(table: "colleges" | "scholarships", id: string, picked: PickedImage): Promise<string | null> {
  const uploaded = await uploadImage("catalog-images", `${table}/${id}`, picked);
  if (uploaded.error !== null) return uploaded.error;
  const { error } = await supabase.from(table).update({ image_url: uploaded.data }).eq("id", id);
  return error ? friendlyError(error.message) : null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Reads colleges (one, or all) with their academic colleges and programs. If the college_units table
 * does not exist yet, falls back to the old query so the app keeps working before the SQL is run.
 */
async function selectColleges(id?: string): Promise<ApiResult<CollegeRow[]>> {
  const run = (columns: string) => {
    const base = supabase.from("colleges").select(columns);
    return (id ? base.eq("id", id) : base).order("name");
  };
  let res = await run(COLLEGE_COLUMNS);
  if (res.error) res = await run(COLLEGE_COLUMNS_UNITS);
  if (res.error) res = await run(COLLEGE_COLUMNS_LEGACY);
  if (res.error) return { data: null, error: friendlyError(res.error.message) };
  return { data: res.data as unknown as CollegeRow[], error: null };
}

/** Every college with its academic colleges and programs, A to Z. */
export async function fetchColleges(): Promise<ApiResult<College[]>> {
  const result = await selectColleges();
  if (result.error !== null) return result;
  return { data: result.data.map(toCollege), error: null };
}

/**
 * Adds the college, or updates it when its id is already in the database (new colleges get their
 * id from the database). Its programs are managed per academic college (see saveCollegeUnit).
 */
export async function saveCollege(college: College, picked?: PickedImage): Promise<ApiResult<College>> {
  const fields = {
    name: college.name,
    short: college.short,
    city: college.city,
    type: college.type,
    tuition: college.tuition,
    about: college.about,
    image_url: college.imageUrl?.trim() || null, // '' (removed) clears it
  };
  const saved = await supabase
    .from("colleges")
    .upsert((UUID.test(college.id) ? { id: college.id, ...fields } : fields) as Record<string, unknown>)
    .select("id")
    .single();
  if (saved.error) return { data: null, error: friendlyError(saved.error.message) };
  const collegeId = (saved.data as { id: string }).id;

  if (picked) {
    const pictureError = await savePicture("colleges", collegeId, picked);
    if (pictureError) return { data: null, error: pictureError };
  }

  const fresh = await selectColleges(collegeId);
  if (fresh.error !== null) return fresh;
  if (!fresh.data[0]) return { data: null, error: "Could not reload the college after saving." };
  return { data: toCollege(fresh.data[0]), error: null };
}

/**
 * Adds an academic college to a school (or updates it when its id is already in the database) and makes
 * the programs placed in it match `unit.programs` (course names). A program belongs to one academic
 * college per school, so ticking one that sits in another moves it here; unticking one removes it
 * from the school's programs.
 */
export async function saveCollegeUnit(collegeId: string, unit: CollegeUnit): Promise<ApiResult<null>> {
  const fields = { college_id: collegeId, name: unit.name, short: unit.short.trim() || null };
  const saved = await supabase
    .from("college_units")
    .upsert((UUID.test(unit.id) ? { id: unit.id, ...fields } : fields) as Record<string, unknown>)
    .select("id")
    .single();
  if (saved.error) return { data: null, error: friendlyError(saved.error.message) };
  const unitId = (saved.data as { id: string }).id;

  let courseIds: string[] = [];
  if (unit.programs.length > 0) {
    const courses = await supabase.from("courses").select("id").in("name", unit.programs);
    if (courses.error) return { data: null, error: friendlyError(courses.error.message) };
    courseIds = (courses.data as { id: string }[]).map((c) => c.id);
  }

  if (courseIds.length > 0) {
    const added = await supabase
      .from("college_programs")
      .upsert(courseIds.map((course_id) => ({ college_id: collegeId, course_id, unit_id: unitId })), {
        onConflict: "college_id,course_id",
      });
    if (added.error) return { data: null, error: friendlyError(added.error.message) };
  }
  const prune = supabase.from("college_programs").delete().eq("unit_id", unitId);
  const pruned = courseIds.length
    ? await prune.not("course_id", "in", `(${courseIds.map((id) => `"${id}"`).join(",")})`)
    : await prune;
  if (pruned.error) return { data: null, error: friendlyError(pruned.error.message) };
  return { data: null, error: null };
}

/**
 * Sets (or clears, with null) the tuition per semester of one program at one school. Programs without
 * their own rate fall back to the school's usual tuition. Needs supabase/program-tuition.sql.
 */
export async function saveProgramTuition(
  collegeId: string,
  courseName: string,
  tuition: number | null,
): Promise<ApiResult<null>> {
  const course = await supabase.from("courses").select("id").eq("name", courseName).limit(1).maybeSingle();
  if (course.error) return { data: null, error: friendlyError(course.error.message) };
  if (!course.data) return { data: null, error: `The course "${courseName}" no longer exists.` };

  const updated = await supabase
    .from("college_programs")
    .update({ tuition })
    .eq("college_id", collegeId)
    .eq("course_id", (course.data as { id: string }).id)
    .select("course_id");
  if (updated.error) {
    return /tuition/i.test(updated.error.message)
      ? { data: null, error: "Per-program tuition is not set up yet. Run supabase/program-tuition.sql in the Supabase SQL Editor, then try again." }
      : { data: null, error: friendlyError(updated.error.message) };
  }
  if (!updated.data || updated.data.length === 0) {
    return { data: null, error: `This school does not offer "${courseName}" (or you do not have permission to change it).` };
  }
  return { data: null, error: null };
}

/** Removes an academic college. Its programs stay offered by the school, just not placed in any college. */
export async function deleteCollegeUnit(id: string): Promise<ApiResult<null>> {
  const { error } = await supabase.from("college_units").delete().eq("id", id);
  if (error) return { data: null, error: friendlyError(error.message) };
  return { data: null, error: null };
}

export async function deleteCollege(id: string): Promise<ApiResult<null>> {
  const { error } = await supabase.from("colleges").delete().eq("id", id);
  if (error) return { data: null, error: friendlyError(error.message) };
  return { data: null, error: null };
}

// ---------------------------------------------------------------------------------------------
// Scholarships. The database stores the admin's closing `deadline`; the screens work out open / closing
// soon / closed from it every time they draw (see lib/deadline.ts). The courses a scholarship covers live in `scholarship_courses`
// (no rows = open to any course).
// ---------------------------------------------------------------------------------------------
const SCHOLARSHIP_COLUMNS =
  "id, name, grantor, level, benefit, deadline, apply_url, image_url, about, eligibility, requirements, scholarship_courses(courses(name))";

type ScholarshipRow = {
  id: string;
  name: string;
  grantor: string | null;
  level: string;
  benefit: string | null;
  deadline: string | null;
  apply_url: string | null;
  image_url: string | null;
  about: string | null;
  eligibility: string[] | null;
  requirements: string[] | null;
  scholarship_courses: { courses: { name: string } | null }[] | null;
};

function toScholarship(row: ScholarshipRow): Scholarship {
  const courses = (row.scholarship_courses ?? [])
    .map((link) => link.courses?.name)
    .filter((name): name is string => !!name)
    .sort();
  return {
    id: row.id,
    name: row.name,
    grantor: row.grantor ?? "",
    level: row.level === "Local" ? "Local" : "National",
    benefit: row.benefit ?? "",
    deadline: row.deadline,
    applyUrl: row.apply_url ?? "",
    imageUrl: row.image_url ?? "",
    about: row.about ?? "",
    eligibility: row.eligibility ?? [],
    requirements: row.requirements ?? [],
    courses,
  };
}

/** Every scholarship, closing soonest first. */
export async function fetchScholarships(): Promise<ApiResult<Scholarship[]>> {
  const { data, error } = await supabase
    .from("scholarships")
    .select(SCHOLARSHIP_COLUMNS)
    .order("deadline", { nullsFirst: false });
  if (error) return { data: null, error: friendlyError(error.message) };
  return { data: (data as unknown as ScholarshipRow[]).map(toScholarship), error: null };
}

/** Adds the scholarship, or updates it when its id is already in the database. */
export async function saveScholarship(s: Scholarship, picked?: PickedImage): Promise<ApiResult<Scholarship>> {
  const deadline = (s.deadline ?? "").trim();
  const real = /^\d{4}-\d{2}-\d{2}$/.test(deadline) && !isNaN(new Date(deadline).getTime());
  if (!real) return { data: null, error: "Enter the deadline as year-month-day, like 2026-12-31." };

  const applyUrl = (s.applyUrl ?? "").trim();
  if (applyUrl && !/^https?:\/\/\S+$/i.test(applyUrl))
    return { data: null, error: "The application link must start with http:// or https://" };

  const fields = {
    name: s.name,
    grantor: s.grantor,
    level: s.level,
    benefit: s.benefit,
    deadline,
    apply_url: applyUrl || null,
    image_url: s.imageUrl?.trim() || null, // '' (removed) clears it
    about: s.about,
    eligibility: s.eligibility,
    requirements: s.requirements,
  };
  const saved = await supabase
    .from("scholarships")
    .upsert((UUID.test(s.id) ? { id: s.id, ...fields } : fields) as Record<string, unknown>)
    .select("id")
    .single();
  if (saved.error) return { data: null, error: friendlyError(saved.error.message) };
  const scholarshipId = (saved.data as { id: string }).id;

  const linkError = await syncCourseLinks("scholarship_courses", "scholarship_id", scholarshipId, s.courses ?? []);
  if (linkError) return { data: null, error: linkError };
  if (picked) {
    const pictureError = await savePicture("scholarships", scholarshipId, picked);
    if (pictureError) return { data: null, error: pictureError };
  }

  const fresh = await supabase
    .from("scholarships")
    .select(SCHOLARSHIP_COLUMNS)
    .eq("id", scholarshipId)
    .single();
  if (fresh.error) return { data: null, error: friendlyError(fresh.error.message) };
  return { data: toScholarship(fresh.data as unknown as ScholarshipRow), error: null };
}

export async function deleteScholarship(id: string): Promise<ApiResult<null>> {
  const { error } = await supabase.from("scholarships").delete().eq("id", id);
  if (error) return { data: null, error: friendlyError(error.message) };
  return { data: null, error: null };
}