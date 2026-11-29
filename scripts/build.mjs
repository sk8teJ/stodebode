import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
await mkdir("dist", { recursive: true });
await writeFile("dist/index.html", await readFile("index.html"));
await cp("assets", "dist/assets", { recursive: true });
console.log("Built AI Study Buddy → dist/");
