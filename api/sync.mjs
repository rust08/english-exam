import {
  ticketKey,
  validTickets,
  isDrill,
  validDrill,
} from "../src/ticketSchema.mjs";
import { get, put, BlobPreconditionFailedError } from "@vercel/blob";
import { randomBytes, randomUUID, createHash } from "node:crypto";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (
    req.method !== "POST" ||
    req.headers["content-type"] !== "application/json" ||
    (req.headers.origin && req.headers.origin !== "https://" + req.headers.host)
  )
    return res.status(403).end();
  const { action, data, tag } = req.body ?? {};
  const create = action === "create";
  const code = create
    ? randomBytes(12).toString("hex")
    : req.headers["x-course-key"];
  if (typeof code !== "string" || !/^[a-f0-9]{24}$/.test(code))
    return res.status(401).end();
  const id = createHash("sha256").update(code).digest("hex");
  const db = !!process.env.COURSE_DATABASE;
  const path = "course/" + id + ".json";
  try {
    if (action === "read") {
      if (db) return await database(res, action, id);
      const result = await get(path, { access: "private", useCache: false });
      if (!result) return res.status(404).end();
      const body = await new Response(result.stream).json();
      return res.json({ data: body, tag: result.blob.etag });
    }
    if (
      !create &&
      !(db && action === "migrate") &&
      (action !== "write" ||
        typeof tag !== "string" ||
        !tag ||
        tag.includes("*"))
    )
      return res.status(400).end();
    if (
      !data ||
      typeof data !== "object" ||
      Array.isArray(data) ||
      Object.entries(data).some(([k, v]) =>
        isDrill(k)
          ? !validDrill(v)
          : k === ticketKey
            ? !validTickets(v)
            : !/^lesson-(0[1-9]|1[0-7])$|^(star|read|copied)\.[\w-]{1,60}$/.test(
                k,
              ) || typeof v !== "string",
      )
    )
      return res.status(400).end();
    const body = JSON.stringify(data);
    if (Buffer.byteLength(body) > 256000) return res.status(413).end();
    if (db) return await database(res, action, id, code, data, tag);
    const saved = await put(path, body, {
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
      ...(!create ? { allowOverwrite: true, ifMatch: tag } : {}),
    });
    return res.json({ tag: saved.etag, ...(create ? { code } : {}) });
  } catch (e) {
    if (e instanceof BlobPreconditionFailedError) return res.status(409).end();
    return res.status(503).end();
  }
}

// Never switch back to Blob on an error. Two writable stores would diverge.
async function database(res, action, id, code, data, tag) {
  const { url, key, server } = JSON.parse(process.env.COURSE_DATABASE);
  if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) || !key || !server)
    throw Error();
  const read = action === "read",
    write = action === "write";
  if (write && !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(tag))
    return res.status(409).end();
  const path =
    "/rest/v1/english_progress?select=" +
    (read ? "revision,payload" : "revision") +
    (read || write ? "&id=eq." + id : "") +
    (write ? "&revision=eq." + tag : "");
  const response = await fetch(url + path, {
    method: read ? "GET" : write ? "PATCH" : "POST",
    headers: {
      apikey: key,
      "Content-Type": "application/json",
      "x-course-id": id,
      "x-course-server": server,
      Prefer: "return=representation",
    },
    body: read
      ? undefined
      : JSON.stringify({
          ...(write ? { updated_at: new Date().toISOString() } : { id }),
          payload: data,
          revision: randomUUID(),
        }),
    signal: AbortSignal.timeout(12000),
    redirect: "error",
    cache: "no-store",
  });
  if (response.status === 409) return res.status(409).end();
  if (!response.ok) throw Error();
  const [row] = await response.json();
  if (!row) return res.status(read ? 410 : 409).end();
  return res.json({
    tag: row.revision,
    ...(read ? { data: row.payload } : action === "create" ? { code } : {}),
  });
}
