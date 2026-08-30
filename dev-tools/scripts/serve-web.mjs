import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..", "..");
const PORT = Number(process.env.PORT || 8080);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".webp": "image/webp",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  let path = decodeURIComponent(url.pathname);
  if (path.endsWith("/")) path += "index.html";

  const safe = normalize(path).replace(/^(\.\.[\/\\])+/, "");
  let file = join(ROOT, safe);

  try {
    let data = await readFile(file);
    const type = MIME[extname(file)] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": type });
    res.end(data);
  } catch {
    const notFound = join(ROOT, "404.html");
    try {
      const data = await readFile(notFound);
      res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
      res.end(data);
    } catch {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("404 Not Found");
    }
  }
}).on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.error(`[WEB] Port ${PORT} is already in use — a previous dev server is still running.`);
    console.error(`[WEB] Find it with:  Get-NetTCPConnection -LocalPort ${PORT} -State Listen`);
    console.error(`[WEB] Stop it with:  Stop-Process -Id <pid> -Force`);
    console.error(`[WEB] Then re-run 'npm run dev'.`);
  } else {
    console.error(err);
  }
  process.exit(1);
}).listen(PORT, () => {
  console.log(`web/ preview: http://localhost:${PORT}`);
  console.log(`geo page sample: http://localhost:${PORT}/sandton/`);
});
