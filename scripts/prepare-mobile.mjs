import { cp, mkdir, rm } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();
const www = join(root, "www");

await rm(www, { recursive: true, force: true });
await mkdir(www, { recursive: true });

await cp(join(root, "public"), join(www, "public"), { recursive: true });
await cp(join(root, "dist"), join(www, "dist"), { recursive: true });

await cp(join(root, "public", "index.html"), join(www, "index.html"));
await cp(join(root, "public", "manifest.webmanifest"), join(www, "manifest.webmanifest"));
await cp(join(root, "public", "sw.js"), join(www, "sw.js"));
