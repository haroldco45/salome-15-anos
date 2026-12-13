// Muro de recuerdos de Salomé — guarda mensajes y fotos en Netlify Blobs
import { getStore } from "@netlify/blobs";

const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const clean = (v, n) => String(v || "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);

export default async (req) => {
  const store = getStore({ name: "recuerdos-salome", consistency: "strong" });
  const url = new URL(req.url);

  if (req.method === "GET") {
    const img = url.searchParams.get("img");
    if (img) {
      const data = await store.get("img/" + img, { type: "arrayBuffer" });
      if (!data) return new Response("No encontrada", { status: 404 });
      return new Response(data, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=31536000, immutable" } });
    }
    const { blobs } = await store.list({ prefix: "meta/" });
    const items = (await Promise.all(blobs.map(b => store.get(b.key, { type: "json" })))).filter(Boolean);
    items.sort((a, b) => b.ts - a.ts);
    return json(items);
  }

  if (req.method === "POST") {
    let body;
    try { body = await req.json(); } catch { return json({ error: "JSON inválido" }, 400); }
    const name = clean(body.name, 60) || "Invitado";
    const text = clean(body.text, 600);
    let photo = false;
    const id = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
    if (body.photo) {
      const m = /^data:image\/jpeg;base64,(.+)$/.exec(body.photo);
      if (!m) return json({ error: "Foto inválida" }, 400);
      const buf = Buffer.from(m[1], "base64");
      if (buf.length > 3_000_000) return json({ error: "Foto muy grande" }, 413);
      await store.set("img/" + id, buf);
      photo = true;
    }
    if (!text && !photo) return json({ error: "Vacío" }, 400);
    const item = { id, name, text, photo, ts: Date.now() };
    await store.setJSON("meta/" + id, item);
    return json(item, 201);
  }

  if (req.method === "DELETE") {
    const key = process.env.ADMIN_KEY;
    if (!key || url.searchParams.get("key") !== key) return json({ error: "No autorizado" }, 401);
    const id = url.searchParams.get("id");
    await store.delete("meta/" + id);
    await store.delete("img/" + id);
    return json({ ok: true });
  }

  return json({ error: "Método no permitido" }, 405);
};

export const config = { path: "/api/recuerdos" };
