import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';

interface Archive {
  file: string;
  integrity: string;
}

interface ReleasePackage extends Archive {
  name: string;
}

interface Identity {
  version: string;
  sha: string;
}

interface Release extends Identity {
  packages: ReleasePackage[];
  assets: Archive[];
}

interface Publication extends Identity {
  digest: string;
  directory: string;
  target: 'npm' | 'mcpb';
}

export interface Delivery {
  checkTag(tag: string, sha: string): void;
  npmIntegrity(name: string, version: string): Promise<string | undefined>;
  publish(path: string): void;
  wait(): Promise<void>;
  listAssets(tag: string): string[];
  download(tag: string, file: string): Buffer;
  upload(tag: string, path: string): void;
}

function integrity(bytes: Buffer): string {
  return `sha512-${createHash('sha512').update(bytes).digest('base64')}`;
}

function verifyArchive(directory: string, archive: Archive, extension: string): void {
  assert.match(archive.file, /^[a-zA-Z0-9][a-zA-Z0-9._+-]*$/);
  assert(archive.file.endsWith(extension), `Unexpected archive: ${archive.file}`);
  const path = join(directory, archive.file);
  assert(lstatSync(path).isFile(), `Expected regular file: ${path}`);
  assert.equal(integrity(readFileSync(path)), archive.integrity, `Invalid digest: ${path}`);
}

function verifiedRelease(input: Publication): Release {
  const { directory, digest, sha, version } = input;
  const path = join(directory, 'release.json');
  assert(lstatSync(path).isFile());
  const bytes = readFileSync(path);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), digest, 'Invalid release.json');
  // prepare-release проверяет состав, порядок и содержимое архивов до фиксации дайджеста.
  const release = JSON.parse(bytes.toString()) as Release;
  assert.match(sha, /^[a-f0-9]{40}$/);
  assert.match(version, /^\d+\.\d+\.\d+(?:-[\w.-]+)?$/);
  assert.equal(release.sha, sha, 'Unexpected release SHA');
  assert.equal(release.version, version, 'Unexpected release version');
  assert(release.packages.length > 0 && release.assets.length > 0, 'Empty release');
  const files = ['release.json'];
  const names = new Set<string>();
  for (const pkg of release.packages) {
    assert.match(pkg.name, /^(?:@[\w.-]+\/)?[\w.-]+$/);
    assert(!names.has(pkg.name), `Duplicate package: ${pkg.name}`);
    names.add(pkg.name);
    verifyArchive(directory, pkg, '.tgz');
    files.push(pkg.file);
  }
  for (const asset of release.assets) {
    verifyArchive(directory, asset, '.mcpb');
    files.push(asset.file);
  }
  assert.deepEqual(readdirSync(directory).sort(), files.sort(), 'Unexpected release contents');
  return release;
}

function missingAssets(release: Release, delivery: Delivery): Archive[] {
  const tag = `v${release.version}`;
  const names = new Set(delivery.listAssets(tag));
  return release.assets.filter(({ file, integrity: expected }) => {
    if (!names.has(file)) return true;
    assert.equal(integrity(delivery.download(tag, file)), expected, `Asset conflict: ${file}`);
    return false;
  });
}

async function visible(pkg: ReleasePackage, version: string, delivery: Delivery): Promise<boolean> {
  const actual = await delivery.npmIntegrity(pkg.name, version);
  if (actual === undefined) return false;
  assert.equal(actual, pkg.integrity, `npm conflict: ${pkg.name}@${version}`);
  return true;
}

async function waitForPackage(
  pkg: ReleasePackage,
  version: string,
  delivery: Delivery
): Promise<void> {
  for (let attempt = 0; attempt < 12; attempt++) {
    await delivery.wait();
    if (await visible(pkg, version, delivery)) return;
  }
  throw new Error(`Not visible: ${pkg.name}@${version}`);
}

export async function publishRelease(input: Publication, delivery: Delivery): Promise<void> {
  const release = verifiedRelease(input);
  const { version, sha, directory } = input;
  const tag = `v${version}`;
  delivery.checkTag(tag, sha);

  // Сначала исключаем конфликты в обоих сервисах, включая конец очереди.
  const assets = missingAssets(release, delivery);
  const packages: ReleasePackage[] = [];
  for (const pkg of release.packages) {
    if (!(await visible(pkg, version, delivery))) packages.push(pkg);
  }
  if (input.target === 'npm') {
    for (const pkg of packages) {
      delivery.checkTag(tag, sha);
      delivery.publish(join(directory, pkg.file));
      await waitForPackage(pkg, version, delivery);
    }
  } else {
    for (const pkg of packages) await waitForPackage(pkg, version, delivery);
    for (const asset of assets) {
      delivery.checkTag(tag, sha);
      delivery.upload(tag, join(directory, asset.file));
    }
    assert.equal(missingAssets(release, delivery).length, 0, 'Missing MCPB after upload');
  }
  delivery.checkTag(tag, sha);
}

function checkTag(tag: string, sha: string): void {
  assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), sha);
  const ref = `refs/tags/${tag}`;
  const peeled = `${ref}^{}`;
  const output = execFileSync('git', ['ls-remote', '--exit-code', 'origin', ref, peeled], {
    encoding: 'utf8',
  });
  const refs = new Map<string, string>();
  for (const line of output.trim().split('\n')) {
    const [hash, name] = line.split('\t');
    assert(hash && name);
    refs.set(name, hash);
  }
  assert.equal(refs.get(peeled) ?? refs.get(ref), sha, `Tag moved: ${tag}`);
}

const registry = 'https://registry.npmjs.org';

async function npmIntegrity(name: string, version: string): Promise<string | undefined> {
  const response = await fetch(`${registry}/${name.replace('/', '%2f')}/${version}`, {
    signal: AbortSignal.timeout(30_000),
    cache: 'no-store',
  });
  if (response.status === 404) return undefined;
  assert(response.ok, `npm ${name}: HTTP ${response.status}`);
  const manifest = (await response.json()) as {
    name: string;
    version: string;
    dist: { integrity: string };
  };
  assert.equal(manifest.name, name);
  assert.equal(manifest.version, version);
  assert.equal(typeof manifest.dist.integrity, 'string');
  return manifest.dist.integrity;
}

const delivery: Delivery = {
  checkTag,
  npmIntegrity,
  wait: () => setTimeout(5000),
  publish(path) {
    const args = [
      'publish',
      path,
      '--access=public',
      '--ignore-scripts',
      `--registry=${registry}/`,
    ];
    execFileSync('npm', args, { stdio: 'inherit' });
  },
  listAssets(tag) {
    const result = execFileSync('gh', ['release', 'view', tag, '--json', 'assets']);
    const { assets } = JSON.parse(result.toString()) as { assets: { name: string }[] };
    return assets.map(({ name }) => name);
  },
  download(tag, file) {
    return execFileSync('gh', ['release', 'download', tag, '-p', file, '-O', '-'], {
      maxBuffer: 256 * 1024 * 1024,
    });
  },
  upload(tag, path) {
    execFileSync('gh', ['release', 'upload', tag, path], { stdio: 'inherit' });
  },
};

if (import.meta.main) {
  const [, , target, directory] = process.argv;
  const { RELEASE_VERSION: version, RELEASE_SHA: sha, RELEASE_DIGEST: digest } = process.env;
  assert(target === 'npm' || target === 'mcpb');
  assert(directory && version && sha && digest, 'Missing release inputs');
  await publishRelease({ target, directory, version, sha, digest }, delivery);
}
