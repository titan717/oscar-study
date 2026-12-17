import { json, CORS } from "@/lib/guard";
import { meta, LEVELS, EXAMS } from "@/lib/data";
export const runtime = "nodejs";
export const OPTIONS = () => new Response(null, { headers: CORS });
export function GET(req: Request) { return json(req, { ...meta(), levelList: LEVELS, exams: EXAMS }); }
