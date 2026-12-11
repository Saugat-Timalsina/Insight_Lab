// Loopback-only exported-artifact check server; not a public hosting service.
import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { securityHeaders } from "../config/security-headers.mjs";
const root = path.resolve("work/release/static-build"),
  port = Number(process.argv[2] ?? 3100);
const types = {
  ".html": "text/html; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json",
  ".csv": "text/csv",
  ".woff2": "font/woff2",
  ".png": "image/png",
};
http
  .createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
      let file = path.resolve(root, "." + pathname);
      if (file !== root && !file.startsWith(root + path.sep)) {
        res.writeHead(403).end();
        return;
      }
      if (pathname.endsWith("/")) file = path.join(file, "index.html");
      let status = 200;
      try {
        if (!(await stat(file)).isFile()) throw Error();
      } catch {
        try {
          if (!(await stat(file + ".html")).isFile()) throw Error();
          file += ".html";
        } catch {
          file = path.join(root, "404.html");
          status = 404;
        }
      }
      // Technical fixture must remain an HTTP 404 on a static host as well.
      if (pathname.startsWith("/internal/")) {
        file = path.join(root, "404.html");
        status = 404;
      }
      const headers = Object.fromEntries(securityHeaders().map((h) => [h.key, h.value]));
      res.writeHead(status, {
        ...headers,
        "Content-Type": types[path.extname(file)] ?? "application/octet-stream",
        "Cache-Control": pathname.startsWith("/_next/static/")
          ? "public, max-age=31536000, immutable"
          : "no-cache",
      });
      res.end(await readFile(file));
    } catch {
      res.writeHead(500).end("Static check could not serve this resource.");
    }
  })
  .listen(port, "127.0.0.1", () =>
    console.log("Static artifact check on loopback:" + port),
  );
