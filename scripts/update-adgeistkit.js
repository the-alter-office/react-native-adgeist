#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Buffer } = require('buffer');

const IOS_RELEASES_URL =
  'https://github.com/the-alter-office/adgeist-publisher-ios-sdk/releases/download';
const ANDROID_RELEASES_URL =
  'https://repo1.maven.org/maven2/ai/adgeist/adgeistkit';
const IOS_RELEASES_API =
  'https://api.github.com/repos/the-alter-office/adgeist-publisher-ios-sdk/releases?per_page=100';
const ANDROID_SNAPSHOTS_URL =
  'https://central.sonatype.com/repository/maven-snapshots/ai/adgeist/adgeistkit';

const USAGE = 'Usage: yarn update-adgeistkit <ios|android> <version|x.y.z-qa>';

const packageJsonPath = path.join(__dirname, '../package.json');

async function latestIosQa(version) {
  const { GITHUB_TOKEN } = process.env;
  const res = await fetch(IOS_RELEASES_API, {
    headers: GITHUB_TOKEN ? { Authorization: `Bearer ${GITHUB_TOKEN}` } : {},
  });
  if (!res.ok)
    throw new Error(
      `GitHub releases lookup failed: ${res.status} ${res.statusText}`
    );

  const prefix = `${version}.`;
  const numbers = (await res.json())
    .map((release) => release.tag_name)
    .filter(
      (tag) => tag.startsWith(prefix) && /^\d+$/.test(tag.slice(prefix.length))
    )
    .map((tag) => Number(tag.slice(prefix.length)));
  if (!numbers.length)
    throw new Error(`No AdgeistKit ios ${prefix}N release found`);

  return `${prefix}${Math.max(...numbers)}`;
}

async function resolveIos(requested) {
  const version = requested.endsWith('-qa')
    ? await latestIosQa(requested)
    : requested;
  const url = `${IOS_RELEASES_URL}/${version}/AdgeistKit.xcframework.zip`;

  console.log(`⬇️  Downloading AdgeistKit ios ${version}`);
  const res = await fetch(url);
  if (res.status === 404) {
    throw new Error(`AdgeistKit ios release ${version} not found at ${url}`);
  }
  if (!res.ok)
    throw new Error(`Download failed: ${res.status} ${res.statusText}`);
  const zip = Buffer.from(await res.arrayBuffer());

  const checksum = crypto.createHash('sha256').update(zip).digest('hex');

  return { version, url, checksum };
}

async function resolveAndroid(requested) {
  const isQa = requested.endsWith('-qa');
  const version = isQa ? `${requested}-SNAPSHOT` : requested;
  const url = isQa
    ? `${ANDROID_SNAPSHOTS_URL}/${version}/maven-metadata.xml`
    : `${ANDROID_RELEASES_URL}/${version}/`;

  console.log(`🔎 Checking AdgeistKit android ${version} on Maven Central`);
  const res = await fetch(url);
  if (res.status === 404) {
    throw new Error(
      `AdgeistKit android release ${version} not found at ${url}`
    );
  }
  if (!res.ok)
    throw new Error(
      `Maven Central check failed: ${res.status} ${res.statusText}`
    );

  return { version };
}

const PLATFORMS = {
  ios: resolveIos,
  android: resolveAndroid,
};

async function main() {
  const [platform, version] = process.argv.slice(2);
  if (!Object.hasOwn(PLATFORMS, platform) || !version) {
    throw new Error(USAGE);
  }

  const updatedAdgeistKitEntry = await PLATFORMS[platform](version);

  const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
  packageJson.adgeistKit = {
    ...packageJson.adgeistKit,
    [platform]: updatedAdgeistKitEntry,
  };

  fs.writeFileSync(
    packageJsonPath,
    JSON.stringify(packageJson, null, 2) + '\n',
    'utf8'
  );

  console.log(
    `✅ Updated adgeistKit.${platform} in package.json to ${updatedAdgeistKitEntry.version}`
  );
  if (updatedAdgeistKitEntry.checksum) {
    console.log(`   checksum: ${updatedAdgeistKitEntry.checksum}`);
  }
}

main().catch((e) => {
  console.error(`❌ ${e.message}`);
  process.exit(1);
});
