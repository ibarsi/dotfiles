import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { applyPlan, headerFor, importsOf, plan } from "./sync-lib.mjs";

function makeRoot(files = {}) {
	const root = fs.mkdtempSync(path.join(os.tmpdir(), "herdr-sync-"));
	fs.mkdirSync(path.join(root, "lib"), { recursive: true });
	fs.mkdirSync(path.join(root, "mods"), { recursive: true });
	fs.writeFileSync(path.join(root, "mods.json"), "[]\n");
	fs.writeFileSync(path.join(root, "keys.json"), '{"global":{}}\n');
	for (const [rel, content] of Object.entries(files)) {
		const abs = path.join(root, rel);
		fs.mkdirSync(path.dirname(abs), { recursive: true });
		fs.writeFileSync(abs, content);
	}
	return root;
}

describe("importsOf", () => {
	it("extracts relative import specifiers", () => {
		const src = [
			'import { a } from "./_lib/x.js";',
			"import { b } from './y.js';",
			'import { c } from "../_lib/z.js";',
			'import { run } from "herdr";',
		].join("\n");
		assert.deepEqual(importsOf(src), ["./_lib/x.js", "./y.js", "../_lib/z.js"]);
	});

	it("counts side-effect imports and skips commented-out ones", () => {
		const src = [
			'import "./_lib/side.js";',
			'// import { old } from "./_lib/old.js";',
			'/* import { gone } from "./_lib/gone.js"; */',
		].join("\n");
		assert.deepEqual(importsOf(src), ["./_lib/side.js"]);
	});
});

// Catches a renamed or removed lib export offline; herdr-app check needs the app.
describe("lib imports", () => {
	const here = path.dirname(new URL(import.meta.url).pathname);
	const jsFiles = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
		e.isDirectory() ? (e.name === "_lib" ? [] : jsFiles(path.join(dir, e.name)))
			: e.name.endsWith(".js") ? [path.join(dir, e.name)] : []);
	for (const top of ["templates", "mods"]) {
		it(`${top}/ imports only names that lib exports`, () => {
			for (const file of jsFiles(path.join(here, top))) {
				const src = fs.readFileSync(file, "utf8");
				for (const m of src.matchAll(/import\s*\{([^}]*)\}\s*from\s*"(?:\.\.?\/)+_lib\/([^"]+)"/g)) {
					if (m[2] === "registry.js") continue;
					const lib = fs.readFileSync(path.join(here, "lib", m[2]), "utf8");
					for (const name of m[1].split(",").map((s) => s.trim()).filter(Boolean)) {
						assert.match(lib, new RegExp(`export (const|function|class) ${name}\\b`), `${path.relative(here, file)}: lib/${m[2]} has no export ${name}`);
					}
				}
			}
		});
	}
});

describe("plan manifest rules", () => {
	it("reports a popup with no key", () => {
		const root = makeRoot({
			"mods.json": JSON.stringify([{ name: "p", kind: "popup" }]),
			"mods/p/main.js": "export default 1;\n",
		});
		assert.ok(plan(root).fatalProblems.includes("mods.json popup p has no key"));
	});

	it("reports a lib file that imports outside lib", () => {
		const root = makeRoot({
			"mods.json": JSON.stringify([{ name: "a", kind: "panel", title: "A", icon: "mods/a/i.svg" }]),
			"lib/x.js": 'import { y } from "../y.js";\n',
			"mods/a/main.js": 'import { x } from "./_lib/x.js";\n',
		});
		assert.ok(plan(root).fatalProblems.some((p) => p.startsWith("lib/x.js imports ../y.js")));
	});
});

describe("plan", () => {
	it("copies only imported files with the GENERATED header", () => {
		const root = makeRoot({
			"mods.json": JSON.stringify([{ name: "a", kind: "panel", title: "A", icon: "mods/a/i.svg" }]),
			"lib/x.js": "export const x = 1;\n",
			"lib/y.js": "export const y = 2;\n",
			"mods/a/main.js": 'import { x } from "./_lib/x.js";\n',
		});
		const res = plan(root);
		assert.equal(res.writes.has("mods/a/_lib/x.js"), true);
		assert.equal(res.writes.has("mods/a/_lib/y.js"), false);
		assert.equal(res.writes.get("mods/a/_lib/x.js"), `${headerFor("x.js")}export const x = 1;\n`);
	});

	it("copies transitive deps", () => {
		const root = makeRoot({
			"mods.json": JSON.stringify([{ name: "a", kind: "panel", title: "A", icon: "mods/a/i.svg" }]),
			"lib/x.js": 'import { y } from "./y.js";\nexport const x = y;\n',
			"lib/y.js": "export const y = 2;\n",
			"mods/a/main.js": 'import { x } from "./_lib/x.js";\n',
		});
		const res = plan(root);
		assert.equal(res.writes.has("mods/a/_lib/x.js"), true);
		assert.equal(res.writes.has("mods/a/_lib/y.js"), true);
	});

	it("deletes unused copies and prunes empty _lib dirs", () => {
		const root = makeRoot({
			"mods.json": JSON.stringify([{ name: "a", kind: "panel", title: "A", icon: "mods/a/i.svg" }]),
			"mods/a/main.js": "export default class {}\n",
			"mods/a/_lib/z.js": "stale\n",
		});
		const res = plan(root);
		assert.deepEqual(res.deletes, ["mods/a/_lib/z.js"]);
		applyPlan(root, res);
		assert.equal(fs.existsSync(path.join(root, "mods/a/_lib")), false);
	});

	it("reports drift when a copy is hand-edited", () => {
		const root = makeRoot({
			"mods.json": JSON.stringify([{ name: "a", kind: "panel", title: "A", icon: "mods/a/i.svg" }]),
			"lib/x.js": "export const x = 1;\n",
			"mods/a/main.js": 'import { x } from "./_lib/x.js";\n',
			"mods/a/_lib/x.js": "hand edited\n",
		});
		const res = plan(root);
		assert.ok(res.problems.includes("mods/a/_lib/x.js differs from lib/x.js"));
	});

	it("reports manifest mismatches in both directions", () => {
		const root = makeRoot({
			"mods.json": JSON.stringify([{ name: "c", kind: "panel", title: "C", icon: "mods/c/i.svg" }]),
			"mods/b/main.js": "export default class {}\n",
		});
		const res = plan(root);
		assert.ok(res.problems.includes("mods/b is not in mods.json"));
		assert.ok(res.problems.includes("mods.json lists missing mod c"));
	});

	it("reports missing popup key binding in keys.json", () => {
		const root = makeRoot({
			"mods.json": JSON.stringify([{ name: "search", kind: "popup", key: "ctrl-space /" }]),
			"mods/search/main.js": "export default class {}\n",
			"keys.json": JSON.stringify({ global: {} }),
		});
		const res = plan(root);
		assert.ok(res.problems.some((p) => p.includes("ctrl-space /") && p.includes("mod.open:search")));
	});

	it("generates _lib/registry.js with only panel entries", () => {
		const root = makeRoot({
			"mods.json": JSON.stringify([
				{ name: "t", kind: "clone", of: "tabs" },
				{ name: "p1", kind: "panel", title: "One", icon: "mods/p1/icon.svg" },
				{ name: "s", kind: "popup", key: "ctrl-space /" },
				{ name: "p2", kind: "panel", title: "Two", icon: "mods/p2/icon.svg" },
			]),
			"keys.json": JSON.stringify({ global: { "ctrl-space /": "mod.open:s" } }),
			"mods/t/main.js": 'import { PANELS } from "./_lib/registry.js";\n',
			"mods/p1/main.js": "",
			"mods/p2/main.js": "",
			"mods/s/main.js": "",
		});
		const res = plan(root);
		const reg = res.writes.get("mods/t/_lib/registry.js");
		assert.ok(reg);
		assert.ok(reg.includes("export const PANELS ="));
		assert.ok(reg.includes('"p1"'));
		assert.ok(reg.includes('"p2"'));
		assert.ok(!reg.includes('"s"'));
		assert.ok(!reg.includes('"t"'));
	});

	it("copies referenced _lib/icons/*.svg files", () => {
		const root = makeRoot({
			"mods.json": JSON.stringify([{ name: "a", kind: "panel", title: "A", icon: "mods/a/i.svg" }]),
			"lib/icons/refresh.svg": "<svg></svg>\n",
			"mods/a/view.js": 'const p = "mods/a/_lib/icons/refresh.svg";\n',
		});
		const res = plan(root);
		assert.equal(res.writes.get("mods/a/_lib/icons/refresh.svg"), "<svg></svg>\n");
	});

	it("ignores gpui-kit.d.ts generated by gpui-shell inside _lib", () => {
		const root = makeRoot({
			"mods.json": JSON.stringify([{ name: "a", kind: "panel", title: "A", icon: "mods/a/i.svg" }]),
			"lib/x.js": "export const x = 1;\n",
			"mods/a/main.js": 'import { x } from "./_lib/x.js";\n',
			"mods/a/_lib/x.js": `${headerFor("x.js")}export const x = 1;\n`,
			"mods/a/_lib/gpui-kit.d.ts": "// auto-generated\n",
		});
		const res = plan(root);
		assert.deepEqual(res.deletes, []);
		assert.deepEqual(res.problems, []);
	});
});
