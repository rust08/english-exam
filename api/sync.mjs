import {
  ticketKey,
  validTickets,
  isDrill,
  validDrill,
} from "../src/ticketSchema.mjs";
import { get, put, BlobPreconditionFailedError } from "@vercel/blob";
import { randomBytes, createHash } from "node:crypto";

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
  const path =
    "course/" + createHash("sha256").update(code).digest("hex") + ".json";
  try {
    if (action === "read") {
      const result = await get(path, { access: "private", useCache: false });
      if (!result) return res.status(404).end();
      const body = await new Response(result.stream).json();
      return res.json({ data: body, tag: result.blob.etag });
    }
    if (
      !create &&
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
