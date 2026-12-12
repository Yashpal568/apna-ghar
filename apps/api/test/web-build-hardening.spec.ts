import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { getBuildSha } from '../../web/src/app/utils/buildInfo';

describe('M8.3 Web Build Hardening', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.NEXT_PUBLIC_BUILD_SHA;
    delete process.env.GITHUB_SHA;
    delete process.env.CF_PAGES_COMMIT_SHA;
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('resolves NEXT_PUBLIC_BUILD_SHA first when valid', () => {
    process.env.NEXT_PUBLIC_BUILD_SHA = 'abc123def456';
    process.env.GITHUB_SHA = 'fallback999';
    expect(getBuildSha()).toBe('abc123def456');
  });

  it('falls back to GITHUB_SHA or CF_PAGES_COMMIT_SHA if NEXT_PUBLIC_BUILD_SHA is missing or "local"', () => {
    process.env.NEXT_PUBLIC_BUILD_SHA = 'local';
    process.env.GITHUB_SHA = 'deadbeef1234';
    expect(getBuildSha()).toBe('deadbeef1234');

    delete process.env.GITHUB_SHA;
    process.env.CF_PAGES_COMMIT_SHA = 'cafebabe5678';
    expect(getBuildSha()).toBe('cafebabe5678');
  });

  it('returns "local" when no valid SHA env var is present', () => {
    process.env.NEXT_PUBLIC_BUILD_SHA = '  ';
    expect(getBuildSha()).toBe('local');
  });

  it('does not include cdn.tailwindcss.com or inline tailwind-config in root layout', () => {
    const layoutPath = resolve(__dirname, '../../web/src/app/layout.tsx');
    const content = readFileSync(layoutPath, 'utf8');
    expect(content).not.toContain('cdn.tailwindcss.com');
    expect(content).not.toContain('id="tailwind-config"');
    expect(content).toContain('getBuildSha()');
  });
});
