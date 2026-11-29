import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
const root = normalize(process.cwd());
const types = { ".html":"text/html", ".css":"text/css", ".js":"text/javascript", ".svg":"image/svg+xml", ".woff2":"font/woff2" };
createServer(async (request, response) => { const path = request.url === "/" ? "index.html" : request.url.slice(1); const file = join(root, path); try { response.writeHead(200, {"Content-Type": types[extname(file)] || "text/plain"}); response.end(await readFile(file)); } catch { response.writeHead(404); response.end("Not found"); } }).listen(4173, () => console.log("http://localhost:4173"));
