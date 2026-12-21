import { buildAtlasPages } from "./build-atlas-pages.ts";

const separator = Deno.build.os === "windows" ? "\\" : "/";
await buildAtlasPages([Deno.cwd(), "_site", "assets", "atlas-pages"].join(separator), true);
