import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

function inject(apiKey: string, apiSecret: string) {
  return spawnSync(process.execPath, ['scripts/inject-lastfm-credentials.cjs'], {
    encoding: 'utf8',
    env: { ...process.env, SIDRA_LASTFM_API_KEY: apiKey, SIDRA_LASTFM_API_SECRET: apiSecret },
  });
}

// Neither case writes credentials, so running these leaves a working local
// assets/lastfm-credentials.json as it was.
describe('Last.fm credential injection', () => {
  it('lets a build without credentials go ahead with Last.fm hidden', () => {
    const result = inject('', '');

    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/written empty|credentials kept/);
  });

  it.each([
    ['key', ''],
    ['', 'secret'],
    ['key', ' '],
  ])('rejects a partial credential pair (%j, %j)', (apiKey, apiSecret) => {
    const result = inject(apiKey, apiSecret);

    expect(result.status).toBe(1);
    expect(result.stderr).toContain('SIDRA_LASTFM_API_KEY and SIDRA_LASTFM_API_SECRET must be set together');
  });
});
