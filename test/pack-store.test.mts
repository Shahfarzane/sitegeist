import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash, generateKeyPairSync } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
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

// --include-key (`store-zip.sh --first-upload`) succeeds only with the private half of the store item's
// key, which no test holds. So these cases run the packer as it is, copied byte for byte into a
// stand-in package root whose src/channels.json gives production the id of a key made here; the copy
// resolves jszip through a link to this repo's node_modules.
const repo = join(import.meta.dirname, "..");
const firstKey = newKey();
const idFor = (key: string) =>
	[...createHash("sha256").update(Buffer.from(key, "base64")).digest("hex").slice(0, 32)]
		.map((c) => String.fromCharCode(97 + Number.parseInt(c, 16)))
		.join("");
const standIn = join(work, "stand-in");
mkdirSync(join(standIn, "scripts"), { recursive: true });
mkdirSync(join(standIn, "src"), { recursive: true });
for (const name of ["pack-store.mjs", "channel-build.mjs"]) copyFileSync(join(repo, "scripts", name), join(standIn, "scripts", name));
writeFileSync(
	join(standIn, "src/channels.json"),
	JSON.stringify({ ...channels, production: { ...channels.production, extensionId: idFor(publicKey(firstKey)) } }),
);
symlinkSync(join(repo, "node_modules"), join(standIn, "node_modules"), "dir");
const standInDist = build("stand-in-dist", publicKey(firstKey));
const firstKeyFile = join(work, "first-key.pem");
writeFileSync(firstKeyFile, pem(firstKey));
const packStandIn = (out: string | undefined, keyFile: string) =>
	spawnSync(
		process.execPath,
		[join(standIn, "scripts/pack-store.mjs"), "--dir", standInDist, ...(out ? ["--out", out] : []), "--include-key", keyFile],
		{ encoding: "utf8" },
	);

test("--include-key puts the matching private key at the zip root as key.pem", async () => {
	const out = join(work, "first");
	const result = packStandIn(out, firstKeyFile);
	assert.equal(result.status, 0, result.stderr);
	assert.equal(result.stdout.trim(), join(out, "sitegeist-1.2.3.zip"));
	const zip = await read(result.stdout.trim());
	assert.deepEqual(Object.keys(zip.files).sort(), ["background.js", "key.pem", "manifest.json"]);
	assert.equal(await zip.file("key.pem")!.async("string"), pem(firstKey));
	const manifest = JSON.parse(await zip.file("manifest.json")!.async("string"));
	assert.equal(manifest.key, undefined);
	assert.equal(manifest.update_url, undefined);
});

test("--include-key refuses a key that would give the item another id, and writes no zip", () => {
	const otherFile = join(work, "other.pem");
	writeFileSync(otherFile, pem(newKey()));
	const out = join(work, "wrong");
	const result = packStandIn(out, otherFile);
	assert.notEqual(result.status, 0);
	assert.match(result.stderr, /does not match the manifest key/);
	assert.ok(!existsSync(out), `${out} was written`);
});

test("--include-key refuses to write the key without an explicit --out, and writes no zip", () => {
	const result = packStandIn(undefined, firstKeyFile);
	assert.notEqual(result.status, 0);
	assert.match(result.stderr, /needs --out/);
	// Without --out the packer writes to release/store in its package root.
	assert.ok(!existsSync(join(standIn, "release")), "a zip was written to release/store");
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
