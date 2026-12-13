// Vercel serverless function: stores and reads AnalysisSession rows in Neon.
// The Neon connection string (DATABASE_URL) only ever lives here on the server.
// Users are still signed in through Base44; their Base44 token is verified on every call.
import { neon } from "@neondatabase/serverless";

const APP_ID = process.env.BASE44_APP_ID || process.env.VITE_BASE44_APP_ID;
const APP_URL = (process.env.BASE44_APP_URL || process.env.VITE_BASE44_APP_BASE_URL || "").replace(/\/$/, "");

const COLUMNS =
  "id, user_id, user_email, state, summary, recommendation, profile_impact, confidence, bands, " +
  "scenario, patient_name, session_date, session_time, profile, created_at";

async function getUser(req) {
  const auth = req.headers.authorization || "";
  if (!auth.startsWith("Bearer ") || !APP_ID || !APP_URL) return null;
  try {
    const r = await fetch(`${APP_URL}/api/apps/${APP_ID}/entities/User/me`, {
      headers: { Authorization: auth, "X-App-Id": APP_ID },
    });
    if (!r.ok) return null;
    const u = await r.json();
    return u?.id ? u : null;
  } catch {
    return null;
  }
}

const toClient = (row) => ({ ...row, created_date: row.created_at });
const str = (v, max = 5000) => (typeof v === "string" ? v.slice(0, max) : null);

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (!process.env.DATABASE_URL) {
    return res.status(500).json({ error: "DATABASE_URL is not set on the server." });
  }
  const user = await getUser(req);
  if (!user) return res.status(401).json({ error: "Please sign in again." });

  const sql = neon(process.env.DATABASE_URL);
  const isAdmin = user.role === "admin";

  try {
    if (req.method === "GET") {
      const dir = req.query.order === "desc" ? "desc" : "asc";
      const rows =
        isAdmin && req.query.scope === "all"
          ? await sql.query(`select ${COLUMNS} from analysis_sessions order by created_at ${dir} limit 1000`)
          : await sql.query(
              `select ${COLUMNS} from analysis_sessions where user_id = $1 order by created_at ${dir} limit 1000`,
              [user.id]
            );
      return res.status(200).json(rows.map(toClient));
    }

    if (req.method === "POST") {
      const b = req.body && typeof req.body === "object" ? req.body : {};
      if (!str(b.state, 50)) return res.status(400).json({ error: "state is required." });
      const rows = await sql.query(
        `insert into analysis_sessions
           (user_id, user_email, state, summary, recommendation, profile_impact, confidence, bands,
            scenario, patient_name, session_date, session_time, profile)
         values ($1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb,$9,$10,$11,$12,$13::jsonb)
         returning ${COLUMNS}`,
        [
          user.id,
          user.email ?? null,
          str(b.state, 50),
          str(b.summary),
          str(b.recommendation),
          str(b.profile_impact),
          JSON.stringify(b.confidence && typeof b.confidence === "object" ? b.confidence : {}),
          JSON.stringify(Array.isArray(b.bands) ? b.bands.map(Number) : []),
          str(b.scenario, 50),
          str(b.patient_name, 200),
          str(b.session_date, 50),
          str(b.session_time, 50),
          JSON.stringify(b.profile && typeof b.profile === "object" ? b.profile : {}),
        ]
      );
      return res.status(201).json(toClient(rows[0]));
    }

    if (req.method === "DELETE") {
      if (req.query.all === "1") {
        // Deletes only the caller's own sessions.
        await sql.query("delete from analysis_sessions where user_id = $1", [user.id]);
        return res.status(200).json({ ok: true });
      }
      const id = req.query.id;
      if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return res.status(400).json({ error: "Valid id is required." });
      await sql.query(
        isAdmin
          ? "delete from analysis_sessions where id = $1::uuid"
          : "delete from analysis_sessions where id = $1::uuid and user_id = $2",
        isAdmin ? [id] : [id, user.id]
      );
      return res.status(200).json({ ok: true });
    }

    res.setHeader("Allow", "GET, POST, DELETE");
    return res.status(405).json({ error: "Method not allowed." });
  } catch (e) {
    console.error("neon-sessions error:", e);
    return res.status(500).json({ error: "Database error. Check the Neon connection and table." });
  }
}
