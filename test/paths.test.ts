import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getProductInfo } from '../src/paths';

describe('getProductInfo', () => {
  it('gives the author from package.json without the email address', () => {
    const { author } = JSON.parse(fs.readFileSync('package.json', 'utf-8')) as { author: string };
    expect(author).toContain('<');

    const shown = getProductInfo().author;
    expect(shown).not.toBe('');
    expect(shown).not.toMatch(/[<>@]/);
    expect(author.startsWith(`${shown} <`)).toBe(true);
  });
});
