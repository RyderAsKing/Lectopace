// package.json holds the version. This carries it into the Android and iPhone projects.
//   node scripts/version.mjs             write it everywhere and date the changelog (run by `npm version`)
//   node scripts/version.mjs --check     fail if anything disagrees; add a tag (v1.2.0) to check that too
//   node scripts/version.mjs --ready     fail if there are no notes for the next version yet
//   node scripts/version.mjs --notes     print this version's changelog section
import fs from 'node:fs';

const read = (f) => fs.readFileSync(f, 'utf8');
const { version } = JSON.parse(read('package.json'));
const parts = /^(\d+)\.(\d{1,2})\.(\d{1,2})$/.exec(version);
if (!parts) throw new Error(`"${version}" must look like 1.2.3, with the last two numbers below 100.`);

// Phones only accept an update whose build number is higher: 1.2.3 becomes 10203.
const build = parts[1] * 10000 + parts[2] * 100 + +parts[3];

const spots = [
  ['android/app/build.gradle', /(versionCode )\d+/g, build],
  ['android/app/build.gradle', /(versionName )"[^"]*"/g, `"${version}"`],
  ['ios/App/App.xcodeproj/project.pbxproj', /(CURRENT_PROJECT_VERSION = )[^;]+/g, build],
  ['ios/App/App.xcodeproj/project.pbxproj', /(MARKETING_VERSION = )[^;]+/g, version],
];
const log = read('CHANGELOG.md').replace(/\r/g, '');
const section = (name) => log.split(/^(?=## )/m).find((s) => s.startsWith(`## ${name}`) && /[\s]/.test(s[3 + name.length]));
const body = (s) => s.slice(s.indexOf('\n')).trim();

const needNotes = () => {
  const next = section('Unreleased');
  if (!next || !body(next)) { console.error('Write what changed under "## Unreleased" in CHANGELOG.md first.'); process.exit(1); }
};

const [mode, tag] = process.argv.slice(2);
if (mode === '--ready') {
  needNotes();
} else if (mode === '--notes') {
  console.log(body(section(version)));
} else if (mode === '--check') {
  const wrong = [];
  for (const [file, find, value] of spots) {
    const found = [...read(file).matchAll(find)].map((m) => m[0].slice(m[1].length));
    if (!found.length || found.some((v) => v !== String(value))) wrong.push(`${file} has ${found.join(', ') || 'no version'}, expected ${value}`);
  }
  const lock = JSON.parse(read('package-lock.json'));
  if (lock.version !== version || lock.packages[''].version !== version) wrong.push(`package-lock.json is not at ${version}`);
  if (!section(version) || !body(section(version))) wrong.push(`CHANGELOG.md has no notes for ${version}`);
  if (tag && tag !== `v${version}`) wrong.push(`the tag is ${tag}, but package.json says ${version}`);
  if (wrong.length) { console.error(wrong.join('\n')); process.exit(1); }
  console.log(`Version ${version} (build ${build}) matches everywhere.`);
} else {
  if (!section(version)) {
    needNotes();
    fs.writeFileSync('CHANGELOG.md', log.replace(/^## Unreleased.*$/m, `## Unreleased\n\n## ${version} - ${new Date().toISOString().slice(0, 10)}`));
  }
  for (const [file, find, value] of spots) fs.writeFileSync(file, read(file).replace(find, (_, a) => a + value));
  console.log(`Set version ${version} (build ${build}).`);
}
