import { neon } from "@neondatabase/serverless";
import { createHash, timingSafeEqual } from "node:crypto";
const hash = s => createHash("sha256").update(String(s)).digest();
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const pass = process.env.ADMIN_PASSWORD;
  if (!pass || !timingSafeEqual(hash(req.headers["x-admin-password"]), hash(pass))) {
    await new Promise(r => setTimeout(r, 1000));
    return res.status(401).json({ error: "Wrong password" });
  }
  try {
    const sql = neon(process.env.DATABASE_URL);
    const [{ t }] = await sql`SELECT to_regclass('members') AS t`;
    if (!t) return res.json([]);
    if (req.method === "POST") {
      const { id, review } = req.body;
      await sql`UPDATE members SET review = ${JSON.stringify(review)} WHERE id = ${id}`;
      return res.json({ ok: true });
    }
    if (req.method === "DELETE") {
      await sql`DELETE FROM members WHERE id = ${req.query.id}`;
      return res.json({ ok: true });
    }
    if (req.query.id) return res.json((await sql`SELECT * FROM members WHERE id = ${req.query.id}`)[0]);
    res.json(await sql`SELECT id, created, answers, review FROM members ORDER BY id DESC`);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Database error" });
  }
}
