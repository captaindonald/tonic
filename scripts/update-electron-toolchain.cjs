#!/usr/bin/env node
"use strict";

// Points package.json at the newest CastLabs Electron and electron-builder
// releases. The "Update Electron Toolchain" workflow runs it weekly and opens a
// pull request when package.json changed; it installs nothing and builds
// nothing itself.
//
// Versions are read from git tags rather than the npm registry because the
// Widevine-enabled Electron ships from castlabs/electron-releases and is
// depended on as a GitHub tag, so the registry does not know about it.

const { execFileSync } = require("node:child_process");
const fs = require("node:fs");

const packageJsonPath = "package.json";
// Anchored on the +wvcus suffix: that is the Widevine CDM variant Sidra needs
// for DRM playback, and the bare version triplet keeps prereleases out.
const castLabsStableTagPattern = /^v(\d+)\.(\d+)\.(\d+)\+wvcus$/;
// electron-builder is released from a monorepo whose tags are prefixed
// "<package>@".
const electronBuilderStableTagPattern = /^electron-builder@(\d+)\.(\d+)\.(\d+)$/;

function run(command, args) {
  return execFileSync(command, args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  }).trim();
}

function compareTriplets(left, right) {
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) {
      return left[index] - right[index];
    }
  }

  return 0;
}

function parseTag(tag, pattern) {
  const match = pattern.exec(tag);
  if (match === null) {
    return null;
  }

  return match.slice(1).map((part) => Number.parseInt(part, 10));
}

function latestTag(repo, glob, pattern) {
  const refs = run("git", ["ls-remote", "--tags", repo, `refs/tags/${glob}`]);

  // git ls-remote lists an annotated tag twice, the second ref carrying a ^{}
  // suffix for the commit it dereferences to, so those refs are dropped to
  // leave one entry per release.
  const latest = refs
    .split(/\r?\n/)
    .map((line) => line.split(/\s+/)[1])
    .filter((ref) => ref !== undefined && !ref.endsWith("^{}"))
    .map((ref) => ref.replace("refs/tags/", ""))
    .map((tag) => ({ tag, parts: parseTag(tag, pattern) }))
    .filter((entry) => entry.parts !== null)
    .sort((left, right) => compareTriplets(left.parts, right.parts))
    .at(-1);

  if (latest === undefined) {
    throw new Error(`No stable ${glob} tags found in ${repo}`);
  }

  return latest.tag;
}

// Throws on an absent key rather than creating one: a dependency that moved
// section or was renamed should fail the workflow, not gain a second entry in
// the section this script expected it in.
function setDependency(packageJson, section, name, value) {
  if (packageJson[section]?.[name] === undefined) {
    throw new Error(`${section}.${name} is missing from package.json`);
  }

  if (packageJson[section][name] === value) {
    return false;
  }

  packageJson[section][name] = value;
  console.log(`${name}: ${value}`);
  return true;
}

const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, "utf8"));
const electronTag = latestTag(
  "https://github.com/castlabs/electron-releases.git",
  "v*+wvcus",
  castLabsStableTagPattern,
);
const electronBuilderTag = latestTag(
  "https://github.com/electron-userland/electron-builder.git",
  "electron-builder@*",
  electronBuilderStableTagPattern,
);
const targets = {
  electron: `github:castlabs/electron-releases#${electronTag}`,
  "electron-builder": `^${electronBuilderTag.replace("electron-builder@", "")}`,
};

const changed = [
  setDependency(packageJson, "devDependencies", "electron", targets.electron),
  setDependency(packageJson, "devDependencies", "electron-builder", targets["electron-builder"]),
].some(Boolean);

if (changed) {
  fs.writeFileSync(packageJsonPath, `${JSON.stringify(packageJson, null, 2)}\n`);
} else {
  console.log("Electron toolchain is current");
}
