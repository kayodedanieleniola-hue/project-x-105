import { neon } from "@neondatabase/serverless";
export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  const { answers, photo } = req.body || {};
  const entries = Object.entries(answers || {});
  const bad = !entries.length || entries.length > 60 || entries.some(([, v]) => typeof v !== "string" || v.length > 3000)
    || typeof photo !== "string" || photo.length > 600000 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(photo);
  if (bad) return res.status(400).json({ error: "Please check your answers and photo." });
  try {
    const sql = neon(process.env.DATABASE_URL);
    await sql`CREATE TABLE IF NOT EXISTS members (id serial PRIMARY KEY, created timestamptz DEFAULT now(), answers json NOT NULL, photo text NOT NULL, review json NOT NULL DEFAULT '{}')`;
    await sql`INSERT INTO members (answers, photo) VALUES (${JSON.stringify(answers)}, ${photo})`;
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Could not save. Please try again." });
  }
}
