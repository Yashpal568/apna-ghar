import { buildSafeAdminUpstreamUrl } from '../../web/src/app/admin/lib/adminProxyPath';

describe('buildSafeAdminUpstreamUrl (Admin Proxy Path Validation)', () => {
  const base = 'https://api.example.com/api/v1';

  it('allows valid admin API routes and preserves query strings', () => {
    expect(buildSafeAdminUpstreamUrl(base, ['overview'])).toBe(`${base}/admin/overview`);
    expect(buildSafeAdminUpstreamUrl(base, ['users'], '?page=2&limit=20')).toBe(
      `${base}/admin/users?page=2&limit=20`,
    );
    expect(buildSafeAdminUpstreamUrl(base, ['users', 'user_abc123', 'status'])).toBe(
      `${base}/admin/users/user_abc123/status`,
    );
    expect(buildSafeAdminUpstreamUrl(base, ['properties', '507f1f77bcf86cd799439011', 'status'])).toBe(
      `${base}/admin/properties/507f1f77bcf86cd799439011/status`,
    );
    expect(buildSafeAdminUpstreamUrl(base, ['categories', 'villa', 'toggle'])).toBe(
      `${base}/admin/categories/villa/toggle`,
    );
    expect(buildSafeAdminUpstreamUrl(base, ['audit-logs'], '?action=settings_update')).toBe(
      `${base}/admin/audit-logs?action=settings_update`,
    );
    expect(buildSafeAdminUpstreamUrl(base, ['settings'])).toBe(`${base}/admin/settings`);
    expect(buildSafeAdminUpstreamUrl(base, ['plans', 'free-community'])).toBe(
      `${base}/admin/plans/free-community`,
    );
  });

  it('bridges valid reports routes to /property-reports/admin', () => {
    expect(buildSafeAdminUpstreamUrl(base, ['reports'], '?status=open')).toBe(
      `${base}/property-reports/admin?status=open`,
    );
    expect(buildSafeAdminUpstreamUrl(base, ['reports', 'rep_123', 'status'])).toBe(
      `${base}/property-reports/admin/rep_123/status`,
    );
  });

  it('rejects path traversal, encoded traversal, malformed segments, and unknown roots', () => {
    const invalidPaths: string[][] = [
      [],
      [''],
      ['..'],
      ['.'],
      ['users', '..', 'settings'],
      ['%2e%2e'],
      ['users', '%2E%2E', 'me'],
      ['%ZZ'],
      ['users', 'a/b'],
      ['users', 'a\\b'],
      ['users', 'id\0null'],
      ['settings?bypass=1'],
      ['unknown-root'],
      ['auth', 'token'],
      ['conversations'],
      ['a'.repeat(129)],
    ];

    for (const parts of invalidPaths) {
      expect(buildSafeAdminUpstreamUrl(base, parts)).toBeNull();
    }
  });
});
