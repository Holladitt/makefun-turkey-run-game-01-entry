// serve.ts — tiny static server for play-testing GOBBLE RUN v2.
// Serves game/ on http://localhost:8080 (Node stdlib http only).
// Usage: node serve.ts [port]
import * as http from "node:http";
import * as fs from "node:fs";
import * as path from "node:path";

const ROOT = path.join(process.cwd(), "game");
const PORT = Number(process.argv[2] || 8080);

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".json": "application/json",
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
  let rel = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
  const file = path.join(ROOT, rel);
  if (!file.startsWith(ROOT)) {
    res.writeHead(403);
    res.end("forbidden");
    return;
  }
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end("not found");
      return;
    }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log("GOBBLE RUN v2 served at http://localhost:" + PORT + "/");
});
