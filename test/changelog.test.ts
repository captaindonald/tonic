import fs from 'node:fs';
import { describe, expect, it } from 'vitest';

const changelog = fs.readFileSync('CHANGELOG.md', 'utf-8');
const { version } = JSON.parse(fs.readFileSync('package.json', 'utf-8')) as { version: string };

describe('changelog', () => {
  it('has the version in package.json as its newest release', () => {
    const newest = /^## \[(\d+\.\d+\.\d+)\] - \d{4}-\d{2}-\d{2}$/m.exec(changelog)?.[1];

    expect(newest).toBe(version);
  });

  it('links every version', () => {
    const headings = [...changelog.matchAll(/^## \[([^\]]+)\]/gm)].map((match) => match[1]);
    const links = [...changelog.matchAll(/^\[([^\]]+)\]: https:/gm)].map((match) => match[1]);

    expect(links).toEqual(headings);
    expect(changelog).toContain(`[Unreleased]: https://github.com/captaindonald/tonic/compare/${version}...HEAD`);
  });
});
