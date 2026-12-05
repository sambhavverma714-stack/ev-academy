import { cacheLife } from "next/cache";
import { PROGRAMMES, type Programme } from "./catalogue";
import { API_URL } from "./site";

// Server-side course data for pages, metadata, sitemap, llms.txt and JSON-LD.
// Live data comes from the Express API (public endpoints, no login). If the API cannot be
// reached, the real fallback catalogue in lib/catalogue.ts is used and `source` says so.

export interface SeoCourse {
  id: string;
  title: string;
  level: string;
  hours: number;
  passingScore: number;
  description: string;
  price: number;
  moduleCount: number;
  modules: { id: string; title: string }[];
  questionCount: number | null;
  rating: { average: number | null; count: number } | null;
  source: "api" | "fallback";
}

class HttpError extends Error {
  constructor(public status: number) {
    super(`API responded with ${status}`);
  }
}

async function getJson(path: string) {
  const res = await fetch(`${API_URL}${path}`, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new HttpError(res.status);
  return res.json();
}

function parseRating(r: any): SeoCourse["rating"] {
  if (!r || typeof r.count !== "number") return null;
  return { average: typeof r.average === "number" ? r.average : null, count: r.count };
}

function fromProgramme(p: Programme): SeoCourse {
  return {
    id: p.id,
    title: p.title,
    level: p.level,
    hours: p.hours,
    passingScore: p.passingScore,
    description: p.description,
    price: p.price,
    moduleCount: p.modules,
    modules: [],
    questionCount: p.questions,
    rating: null,
    source: "fallback",
  };
}

// All programmes (public catalogue). Refreshed at most once an hour.
export async function getCourses(): Promise<SeoCourse[]> {
  "use cache";
  cacheLife("hours");
  try {
    const { courses } = await getJson("/api/courses");
    if (!Array.isArray(courses) || courses.length === 0) throw new Error("empty catalogue");
    return courses.map((c: any) => ({
      id: String(c.id),
      title: String(c.title),
      level: String(c.level),
      hours: Number(c.hours),
      passingScore: Number(c.passingScore),
      description: String(c.description),
      price: Number(c.price),
      moduleCount: Number(c.moduleCount),
      modules: [],
      questionCount: null,
      rating: parseRating(c.rating),
      source: "api" as const,
    }));
  } catch {
    return PROGRAMMES.map(fromProgramme);
  }
}

// One programme with its syllabus (module titles). Returns null when it does not exist.
export async function getCourse(id: string): Promise<SeoCourse | null> {
  "use cache";
  cacheLife("hours");
  try {
    const { course } = await getJson(`/api/courses/${encodeURIComponent(id)}/preview`);
    return {
      id: String(course.id),
      title: String(course.title),
      level: String(course.level),
      hours: Number(course.hours),
      passingScore: Number(course.passingScore),
      description: String(course.description),
      price: Number(course.price),
      moduleCount: Array.isArray(course.modules) ? course.modules.length : 0,
      modules: (course.modules || []).map((m: any) => ({ id: String(m.id), title: String(m.title) })),
      questionCount: typeof course.questionCount === "number" ? course.questionCount : null,
      rating: parseRating(course.rating),
      source: "api",
    };
  } catch (err) {
    if (err instanceof HttpError && err.status === 404) return null;
    const fallback = PROGRAMMES.find((p) => p.id === id);
    return fallback ? fromProgramme(fallback) : null;
  }
}
