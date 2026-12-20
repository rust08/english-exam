// Run with Node 24. Only Blob is replaced. The production handler validates requests.
import { registerHooks } from "node:module";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
const mock = `
 const objects = new Map()
 export class BlobPreconditionFailedError extends Error{}
 export async function get(key){
 const row=objects.get(key)
 return row?{stream:row.body,blob:{etag:row.tag}}:null
 }
 export async function put(key,body,options){
 if(options.access!=="private")throw Error()
 if(objects.get(key)?.tag!==options.ifMatch)throw new BlobPreconditionFailedError()
 const tag=crypto.randomUUID()
 objects.set(key,{body,tag})
 return {etag:tag}
 }`;
registerHooks({
  resolve(name, ctx, next) {
    return name === "@vercel/blob"
      ? {
          shortCircuit: true,
          url: "data:text/javascript," + encodeURIComponent(mock),
        }
      : next(name, ctx);
  },
});
const { default: handler } = await import("../api/sync.mjs");
createServer(async (req, res) => {
  try {
    if (req.url === "/api/sync") {
      let body = "";
      for await (const chunk of req) body += chunk;
      req.body = JSON.parse(body);
      if (req.headers.origin === "http://127.0.0.1:4307")
        req.headers.origin = "https://" + req.headers.host;
      res.status = (n) => {
        res.statusCode = n;
        return res;
      };
      res.json = (data) => {
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify(data));
      };
      return await handler(req, res);
    }
    const path = /^\/assets\/[\w.-]+$/.test(req.url) ? req.url : "/index.html";
    res.setHeader(
      "Content-Type",
      path.endsWith(".js")
        ? "application/javascript"
        : path.endsWith(".css")
          ? "text/css"
          : path.endsWith(".woff2")
            ? "font/woff2"
            : "text/html",
    );
    res.end(await readFile("dist" + path));
  } catch {
    res.writeHead(400).end();
  }
}).listen(4307, "127.0.0.1");
