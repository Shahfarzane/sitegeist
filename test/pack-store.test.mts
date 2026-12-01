import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { generateKeyPairSync } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import JSZip from "jszip";

const packStore = join(import.meta.dirname, "../scripts/pack-store.mjs");
const work = mkdtempSync(join(tmpdir(), "pack-store-"));
after(() => rmSync(work, { recursive: true, force: true }));

const newKey = () => generateKeyPairSync("rsa", { modulusLength: 2048 });
const pem = (key: ReturnType<typeof newKey>) => key.privateKey.export({ type: "pkcs8", format: "pem" }).toString();
const publicKey = (key: ReturnType<typeof newKey>) => key.publicKey.export({ type: "spki", format: "der" }).toString("base64");

// A production build carries the store item's key, as the build copies it from the source manifest.
const productionKey: string = JSON.parse(readFileSync(join(import.meta.dirname, "../static/manifest.chrome.json"), "utf8")).key;
const channels = JSON.parse(readFileSync(join(import.meta.dirname, "../src/channels.json"), "utf8"));

/** A build folder whose manifest has `key` (none when undefined), plus a script and its source map. */
function build(name: string, key: string | undefined): string {
	const dir = join(work, name);
	mkdirSync(dir, { recursive: true });
	writeFileSync(
		join(dir, "manifest.json"),
		JSON.stringify({ manifest_version: 3, name, version: "1.2.3", ...(key ? { key } : {}), update_url: "file:///tmp/updates.xml" }),
	);
	writeFileSync(join(dir, "background.js"), "");
	writeFileSync(join(dir, "background.js.map"), "{}");
	return dir;
}

const dist = build("dist", productionKey);

const pack = (dir: string, out: string | undefined, ...args: string[]) =>
	spawnSync(process.execPath, [packStore, "--dir", dir, ...(out ? ["--out", out] : []), ...args], { encoding: "utf8" });

const read = async (zipPath: string) => JSZip.loadAsync(readFileSync(zipPath));

test("the store zip drops key and update_url, source maps, and adds no key.pem", async () => {
	const result = pack(dist, join(work, "plain"));
	assert.equal(result.status, 0, result.stderr);
	const zip = await read(result.stdout.trim());
	assert.deepEqual(Object.keys(zip.files).sort(), ["background.js", "manifest.json"]);
	const manifest = JSON.parse(await zip.file("manifest.json")!.async("string"));
	assert.equal(manifest.key, undefined);
	assert.equal(manifest.update_url, undefined);
	assert.equal(manifest.version, "1.2.3");
});

test("--include-key refuses a key that would give the item another id", () => {
	const otherFile = join(work, "other.pem");
	writeFileSync(otherFile, pem(newKey()));
	const result = pack(dist, join(work, "wrong"), "--include-key", otherFile);
	assert.notEqual(result.status, 0);
	assert.match(result.stderr, /does not match the manifest key/);
});

test("--include-key refuses to write the key without an explicit --out", () => {
	const keyFile = join(work, "key.pem");
	writeFileSync(keyFile, pem(newKey()));
	const result = pack(dist, undefined, "--include-key", keyFile);
	assert.notEqual(result.status, 0);
	assert.match(result.stderr, /needs --out/);
});

// Only the production build goes to the store; each refusal writes nothing.
for (const [what, dir, message] of [
	["a dev build", build("dev-build", channels.dev.manifest.key), /this is a dev build/],
	["a build without a key", build("keyless", undefined), /has no `key`/],
	["a build under a key of no channel", build("stray", publicKey(newKey())), /which is no channel's/],
] as const) {
	test(`${what} is refused: only the production build goes to the store`, () => {
		const out = join(work, `${what}-out`);
		const result = pack(dir, out);
		assert.notEqual(result.status, 0);
		assert.match(result.stderr, message);
		assert.match(result.stderr, /the store takes the production build/);
		assert.ok(!existsSync(out), `${out} was written`);
	});
}
