import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const registry = 'https://registry.npmjs.org/';
const names = ['iphone-geometry', 'rounded-drawer'];
const [command, directory] = process.argv.slice(2);
if (!['pack', 'publish'].includes(command) || !directory) {
  throw new Error('Usage: node tools/release-npm.mjs <pack|publish> <directory>');
}
const destination = resolve(directory);
const planPath = join(destination, 'release.json');

function latest(name) {
  const result = execFileSync('npm', ['view', name, 'dist-tags.latest', '--json', '--prefer-online', '--registry', registry], { encoding: 'utf8' });
  const version = JSON.parse(result);
  versionParts(version);
  return version;
}

function versionParts(version) {
  if (typeof version !== 'string' || !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version)) {
    throw new Error(`Expected a stable npm version, received ${version}`);
  }
  return version.split('.').map(BigInt);
}

function compare(a, b) {
  const right = versionParts(b);
  for (const [index, part] of versionParts(a).entries()) {
    if (part !== right[index]) return part > right[index] ? 1 : -1;
  }
  return 0;
}

function isAlreadyPublished(name, version, tarball) {
  const result = spawnSync('npm', ['view', `${name}@${version}`, 'dist.integrity', '--json', '--prefer-online', '--registry', registry], { encoding: 'utf8' });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    if (JSON.parse(result.stdout).error?.code === 'E404') return false;
    throw new Error(result.stderr.trim());
  }
  if (!result.stdout.trim()) return false;
  const integrity = 'sha512-' + createHash('sha512').update(readFileSync(tarball)).digest('base64');
  if (JSON.parse(result.stdout) !== integrity) throw new Error(`${name}@${version} already exists with different contents`);
  return true;
}

if (command === 'pack') {
  const packages = names.map(name => {
    const directory = join('packages', name);
    const path = join(directory, 'package.json');
    const source = readFileSync(path, 'utf8');
    return { directory, path, source, manifest: JSON.parse(source), current: latest(name) };
  });
  for (const { manifest, current } of packages) {
    if (compare(manifest.version, current) < 0) {
      throw new Error(`${manifest.name}@${manifest.version} is older than npm latest (${current})`);
    }
  }

  const stable = packages.filter(({ manifest, current }) => compare(manifest.version, current) > 0);
  const channel = stable.length ? 'latest' : 'canary';
  const selected = stable.length ? stable : packages;
  const plan = { channel, packages: [] };
  mkdirSync(destination, { recursive: true });
  try {
    if (channel === 'canary') {
      const { GITHUB_RUN_ID, GITHUB_RUN_ATTEMPT } = process.env;
      if (!/^\d+$/.test(GITHUB_RUN_ID ?? '') || !/^\d+$/.test(GITHUB_RUN_ATTEMPT ?? '')) {
        throw new Error('A GitHub run ID and attempt are required for canary versions');
      }
      for (const { manifest } of packages) {
        manifest.version += `-canary.${GITHUB_RUN_ID}.${GITHUB_RUN_ATTEMPT}`;
      }
      // A canary drawer must install its corresponding geometry canary.
      packages[1].manifest.dependencies['iphone-geometry'] = packages[0].manifest.version;
      for (const { path, manifest } of packages) writeFileSync(path, JSON.stringify(manifest, null, 2) + '\n');
    }
    for (const { directory, manifest, current } of selected) {
      const { name, version } = manifest;
      execFileSync('pnpm', ['--dir', directory, 'pack', '--pack-destination', destination], { stdio: 'inherit' });
      plan.packages.push({ name, version, current });
    }
    writeFileSync(planPath, JSON.stringify(plan, null, 2) + '\n');
  } finally {
    if (channel === 'canary') {
      for (const { path, source } of packages) writeFileSync(path, source);
    }
  }
} else {
  const { channel, packages } = JSON.parse(readFileSync(planPath, 'utf8'));
  const head = execFileSync('git', ['ls-remote', 'origin', 'refs/heads/main'], { encoding: 'utf8' }).split(/\s/)[0];
  if (!head || head !== process.env.GITHUB_SHA) throw new Error('The build is no longer the main branch head');
  if (!['canary', 'latest'].includes(channel) || !packages.length) throw new Error('Invalid npm release plan');
  const pending = [];
  for (const { name, version, current } of packages) {
    if (!names.includes(name)) throw new Error(`Unexpected package: ${name}`);
    const manifest = JSON.parse(readFileSync(join('packages', name, 'package.json'), 'utf8'));
    if (channel === 'latest') {
      if (version !== manifest.version || compare(version, current) <= 0) {
        throw new Error(`Only a newer version committed to main can update latest: ${name}@${version}`);
      }
      const published = latest(name);
      if (published !== current && published !== version) {
        throw new Error(`${name} latest changed since packaging: ${published}`);
      }
    } else {
      const expected = `${manifest.version}-canary.${process.env.GITHUB_RUN_ID}.`;
      // Rerunning only the publish job can reuse an artifact from an earlier attempt.
      if (!version.startsWith(expected) || !/^\d+$/.test(version.slice(expected.length))) {
        throw new Error(`Invalid canary version: ${name}@${version}`);
      }
    }
    const tarball = join(destination, `${name}-${version}.tgz`);
    if (isAlreadyPublished(name, version, tarball)) {
      if (channel === 'latest' && latest(name) !== version) {
        throw new Error(`${name}@${version} already exists under a different npm tag`);
      }
      console.log(`${name}@${version} is already published with the same contents`);
      continue;
    }
    pending.push(tarball);
  }
  for (const tarball of pending) {
    execFileSync('npm', ['publish', tarball, '--tag', channel, '--access', 'public', '--ignore-scripts', '--registry', registry], { stdio: 'inherit' });
  }
}
