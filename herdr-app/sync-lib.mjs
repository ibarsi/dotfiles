#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Relative `import … from "./x.js"` and side-effect `import "./x.js"`.
const IMPORT_RE = /\b(?:from|import)\s+["']((?:\.\.?\/)+[^"']+)["']/g;
// ponytail: drops block comments and whole-line // comments only; an import inside a string still counts.
const stripComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const ICON_RE = /_lib\/icons\/([A-Za-z0-9._-]+\.svg)/g;

export function headerFor(relLibPath) {
	return `// GENERATED from herdr-app/lib/${relLibPath}. Edit the source, then run mise run herdr-sync.\n`;
}

export function registryHeader() {
	return "// GENERATED from herdr-app/mods.json. Edit the source, then run mise run herdr-sync.\n";
}

export function importsOf(source) {
	const out = [];
	for (const m of stripComments(source).matchAll(IMPORT_RE)) {
		out.push(m[1]);
	}
	return out;
}

function iconRefsOf(source) {
	const out = [];
	for (const m of source.matchAll(ICON_RE)) {
		out.push(m[1]);
	}
	return out;
}

function walkFiles(dir, { skipDirs = new Set() } = {}) {
	if (!fs.existsSync(dir)) return [];
	const out = [];
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		if (entry.isDirectory()) {
			if (skipDirs.has(entry.name)) continue;
			out.push(...walkFiles(path.join(dir, entry.name), { skipDirs }));
		} else if (entry.isFile()) {
			out.push(path.join(dir, entry.name));
		}
	}
	return out;
}

function toPosix(p) {
	return p.split(path.sep).join("/");
}

function renderRegistry(manifest) {
	const panels = manifest
		.filter((m) => m.kind === "panel")
		.map(({ name, title, icon }) => ({ name, title, icon }));
	return `${registryHeader()}export const PANELS = ${JSON.stringify(panels, null, 2)};\n`;
}

function readKeys(keysPath) {
	if (!fs.existsSync(keysPath)) return {};
	return JSON.parse(fs.readFileSync(keysPath, "utf8"));
}

function hasPopupBinding(keysObj, key, modName) {
	const expected = `mod.open:${modName}`;
	for (const section of Object.values(keysObj)) {
		if (!section || typeof section !== "object") continue;
		const binding = section[key];
		if (binding === expected) return true;
		if (binding && typeof binding === "object" && binding.command === expected) return true;
	}
	return false;
}

export function plan(root) {
	const writes = new Map();
	const deletes = [];
	const problems = [];
	const fatalProblems = [];

	const manifestPath = path.join(root, "mods.json");
	const modsDir = path.join(root, "mods");
	const libDir = path.join(root, "lib");
	const keysPath = path.join(root, "keys.json");

	const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
	const manifestNames = new Set(manifest.map((m) => m.name));

	const modFolders = fs.existsSync(modsDir)
		? fs
				.readdirSync(modsDir, { withFileTypes: true })
				.filter((e) => e.isDirectory())
				.map((e) => e.name)
				.sort()
		: [];

	for (const folder of modFolders) {
		if (!manifestNames.has(folder)) {
			const msg = `mods/${folder} is not in mods.json`;
			problems.push(msg);
			fatalProblems.push(msg);
		}
	}

	for (const entry of manifest) {
		const modPath = path.join(modsDir, entry.name);
		if (!fs.existsSync(modPath) || !fs.statSync(modPath).isDirectory()) {
			const msg = `mods.json lists missing mod ${entry.name}`;
			problems.push(msg);
			fatalProblems.push(msg);
		}
	}

	const keysObj = readKeys(keysPath);
	for (const entry of manifest) {
		if (entry.kind === "popup" && !entry.key) {
			const msg = `mods.json popup ${entry.name} has no key`;
			problems.push(msg);
			fatalProblems.push(msg);
		} else if (entry.kind === "popup") {
			if (!hasPopupBinding(keysObj, entry.key, entry.name)) {
				const msg = `keys.json is missing binding "${entry.key}": "mod.open:${entry.name}"`;
				problems.push(msg);
				fatalProblems.push(msg);
			}
		}
	}

	const registrySource = renderRegistry(manifest);

	for (const folder of modFolders) {
		const modPath = path.join(modsDir, folder);
		const modFiles = walkFiles(modPath, { skipDirs: new Set(["_lib"]) }).filter(
			(f) => f.endsWith(".js") || f.endsWith(".mjs"),
		);

		const neededLib = new Set();
		const neededIcons = new Set();
		const queue = [];

		for (const file of modFiles) {
			const src = fs.readFileSync(file, "utf8");
			for (const spec of importsOf(src)) {
				const match = spec.match(/(?:^|\/)_lib\/(.+)$/);
				if (match) {
					const rel = match[1];
					if (!neededLib.has(rel)) {
						neededLib.add(rel);
						queue.push(rel);
					}
				}
			}
			for (const icon of iconRefsOf(src)) {
				neededIcons.add(icon);
			}
		}

		while (queue.length > 0) {
			const rel = queue.shift();
			if (rel === "registry.js") continue;
			const srcPath = path.join(libDir, rel);
			if (!fs.existsSync(srcPath)) {
				const msg = `mods/${folder} imports missing lib/${rel}`;
				problems.push(msg);
				fatalProblems.push(msg);
				continue;
			}
			const src = fs.readFileSync(srcPath, "utf8");
			for (const spec of importsOf(src)) {
				if (!spec.startsWith("./")) {
					const msg = `lib/${rel} imports ${spec}; lib files may import only ./ siblings`;
					problems.push(msg);
					fatalProblems.push(msg);
					continue;
				}
				const depRel = toPosix(path.posix.normalize(path.posix.join(path.posix.dirname(rel), spec)));
				if (!neededLib.has(depRel)) {
					neededLib.add(depRel);
					queue.push(depRel);
				}
			}
			for (const icon of iconRefsOf(src)) {
				neededIcons.add(icon);
			}
		}

		const expectedFiles = new Map();

		for (const rel of [...neededLib].sort()) {
			const destRel = `mods/${folder}/_lib/${rel}`;
			if (rel === "registry.js") {
				expectedFiles.set(destRel, { content: registrySource, sourceLabel: "mods.json" });
			} else {
				const srcPath = path.join(libDir, rel);
				if (!fs.existsSync(srcPath)) continue;
				const content = headerFor(rel) + fs.readFileSync(srcPath, "utf8");
				expectedFiles.set(destRel, { content, sourceLabel: `lib/${rel}` });
			}
		}

		for (const icon of [...neededIcons].sort()) {
			const srcPath = path.join(libDir, "icons", icon);
			if (!fs.existsSync(srcPath)) {
				const msg = `mods/${folder} references missing lib/icons/${icon}`;
				problems.push(msg);
				fatalProblems.push(msg);
				continue;
			}
			const destRel = `mods/${folder}/_lib/icons/${icon}`;
			expectedFiles.set(destRel, {
				content: fs.readFileSync(srcPath, "utf8"),
				sourceLabel: `lib/icons/${icon}`,
			});
		}

		for (const [destRel, { content, sourceLabel }] of expectedFiles) {
			const destAbs = path.join(root, destRel);
			if (!fs.existsSync(destAbs)) {
				writes.set(destRel, content);
				problems.push(`${destRel} is missing (from ${sourceLabel})`);
			} else {
				const current = fs.readFileSync(destAbs, "utf8");
				if (current !== content) {
					writes.set(destRel, content);
					problems.push(`${destRel} differs from ${sourceLabel}`);
				}
			}
		}

		const libCopyDir = path.join(modPath, "_lib");
		if (fs.existsSync(libCopyDir)) {
			for (const existingAbs of walkFiles(libCopyDir).sort()) {
				if (path.basename(existingAbs) === "gpui-kit.d.ts") continue;
				const existingRel = toPosix(path.relative(root, existingAbs));
				if (!expectedFiles.has(existingRel)) {
					deletes.push(existingRel);
					problems.push(`${existingRel} is unused`);
				}
			}
		}
	}

	return { writes, deletes, problems, fatalProblems };
}

function pruneEmptyDirs(dir, stopAt) {
	let cur = dir;
	while (cur !== stopAt && cur.startsWith(stopAt)) {
		if (!fs.existsSync(cur)) break;
		if (fs.readdirSync(cur).length > 0) break;
		fs.rmdirSync(cur);
		cur = path.dirname(cur);
	}
}

export function applyPlan(root, result) {
	for (const [rel, content] of result.writes) {
		const abs = path.join(root, rel);
		fs.mkdirSync(path.dirname(abs), { recursive: true });
		fs.writeFileSync(abs, content, "utf8");
	}
	for (const rel of result.deletes) {
		const abs = path.join(root, rel);
		if (fs.existsSync(abs)) {
			fs.unlinkSync(abs);
			pruneEmptyDirs(path.dirname(abs), path.join(root, "mods"));
		}
	}
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
	const check = process.argv.includes("--check");
	const root = path.dirname(fileURLToPath(import.meta.url));
	const result = plan(root);
	if (check) {
		for (const p of result.problems) console.error(p);
		process.exit(result.problems.length > 0 ? 1 : 0);
	}
	if (result.fatalProblems.length > 0) {
		for (const p of result.fatalProblems) console.error(p);
		process.exit(1);
	}
	applyPlan(root, result);
}
