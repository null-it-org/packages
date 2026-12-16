// Rewrites a workspace package.json in place so it can be published to GitHub Packages.
// Meant to run on a throwaway CI checkout.
//
// Usage: node prepare-package.mjs <directory> <name> <tag> <owner/repo> [--promote-dev-dependencies]
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [directory, name, tag, repository, flag] = process.argv.slice(2);

const version = tag.replace(/^v/, '');
if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(version)) {
  throw new Error(`Release tag "${tag}" is not a semver version (expected e.g. v1.2.3)`);
}

const path = join(directory, 'package.json');
const pkg = JSON.parse(readFileSync(path, 'utf8'));

if (flag === '--promote-dev-dependencies') {
  // Config packages need their devDependencies at runtime in the consuming project.
  const { eslint, ...rest } = pkg.devDependencies ?? {};
  pkg.dependencies = { ...pkg.dependencies, ...rest };
  if (eslint) {
    pkg.peerDependencies = { ...pkg.peerDependencies, eslint: `^${eslint.split('.')[0]}.0.0` };
  }
}

delete pkg.private;
delete pkg.devDependencies;
delete pkg.scripts;

Object.assign(pkg, {
  name,
  version,
  repository: { type: 'git', url: `git+https://github.com/${repository}.git`, directory },
  publishConfig: { registry: 'https://npm.pkg.github.com' },
});

writeFileSync(path, `${JSON.stringify(pkg, null, 2)}\n`);
