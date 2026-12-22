import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { checkConsumer, checkStandalone } from './packed-consumer.js';
import { releasePackages } from './release-packages.js';

function artifact(dir: string, file: string): { file: string; integrity: string } {
  if (!file || basename(file) !== file) throw new Error(`Некорректное имя архива: ${file}`);
  const hash = createHash('sha512')
    .update(readFileSync(join(dir, file)))
    .digest('base64');
  return { file, integrity: `sha512-${hash}` };
}

function bundle(
  dir: string,
  path: string,
  asset: string,
  version: string
): ReturnType<typeof artifact> {
  if (basename(asset) !== asset) throw new Error(`Некорректное имя MCPB: ${asset}`);
  execFileSync('npm', ['run', 'build:mcpb'], { cwd: path });
  const manifest = JSON.parse(readFileSync(join(path, 'manifest.json'), 'utf8')) as {
    name: string;
    version: string;
    server: { entry_point: string };
  };
  if (
    basename(manifest.name) !== manifest.name ||
    manifest.version.split('+')[0] !== version ||
    basename(manifest.version) !== manifest.version
  )
    throw new Error(`Неверный manifest ${path}`);
  const target = join(dir, asset);
  copyFileSync(`${manifest.name}-${manifest.version}.mcpb`, target);
  const files = execFileSync('unzip', ['-Z1', target], { encoding: 'utf8' }).trim().split('\n');
  const entry = manifest.server.entry_point;
  if (
    !files.includes(entry) ||
    !files.includes('manifest.json') ||
    !files.includes('package.json') ||
    files.some((f) => ![entry, 'manifest.json', 'package.json', 'README.md', 'dist/'].includes(f))
  ) {
    throw new Error(`Проверь содержимое ${asset}: ${entry}`);
  }
  const temp = mkdtempSync(join(tmpdir(), 'mcp-standalone-'));
  try {
    mkdirSync(join(temp, 'dist'));
    if (!/^dist\/[\w-]+\.bundle\.cjs$/.test(entry)) throw new Error(`Неверный entry: ${entry}`);
    for (const file of ['manifest.json', 'package.json', entry]) {
      const bytes = execFileSync('unzip', ['-p', target, file], { maxBuffer: 64 * 1024 * 1024 });
      if (!bytes.equals(readFileSync(join(path, file))))
        throw new Error(`${asset}: изменён ${file}`);
      writeFileSync(join(temp, file), bytes);
    }
    checkStandalone(temp, join(temp, entry), version);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
  return artifact(dir, asset);
}

function prepare(dir: string, publish: boolean): void {
  mkdirSync(dir, { recursive: true });
  if (readdirSync(dir).length) throw new Error('Для выпуска нужен пустой каталог');
  const workspaces = releasePackages(process.cwd());
  const version = workspaces[0]?.version;
  if (!version) throw new Error('Нет публичных пакетов');
  const packages = workspaces.map(({ name, path }) => {
    const raw = execFileSync(
      'npm',
      ['pack', '--json', '--ignore-scripts', '--pack-destination', dir],
      { cwd: path, encoding: 'utf8' }
    );
    // npm 11 возвращает массив, npm 12 — объект с именем пакета в качестве ключа.
    const records = Object.values(JSON.parse(raw)) as {
      name: string;
      filename: string;
      version: string;
    }[];
    const [packed] = records;
    if (records.length !== 1 || packed?.name !== name || packed.version !== version)
      throw new Error(`Неверный архив ${name}`);
    return { name, ...artifact(dir, packed.filename) };
  });
  checkConsumer(dir, packages);
  const assets = workspaces.flatMap(({ path, asset }) =>
    asset ? [bundle(dir, path, asset, version)] : []
  );
  if (publish) {
    const sha = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
    writeFileSync(join(dir, 'release.json'), JSON.stringify({ version, sha, packages, assets }));
  }
  console.log(`Проверены npm: ${packages.length}, MCPB: ${assets.length}, версия ${version}`);
}

const output = process.argv[2];
if (output) {
  prepare(resolve(output), true);
} else {
  const temp = mkdtempSync(join(tmpdir(), 'mcp-pack-'));
  try {
    prepare(temp, false);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}
