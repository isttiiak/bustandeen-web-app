import { describe, expect, it } from 'vitest';
import routes from '../../adminRoutes.tsx?raw';
import { ADMIN_NAV, adminNavFor } from './adminNav.js';

const pages = ADMIN_NAV.flatMap((g) => g.pages);
const routeOf = (path: string) =>
  routes.split('<Route\n').find((r) => r.includes(`path="${path}"`)) ?? '';

describe('the admin menu', () => {
  it('has every page of the panel', () => {
    const paths = [...routes.matchAll(/path="(\/admin\/[^":]+)"/g)].map((m) => m[1]);
    // My account and the guide are at the bottom; an invitation is only a link.
    const elsewhere = ['/admin/account', '/admin/guide', '/admin/invite'];
    expect([...pages.map((p) => p.to), ...elsewhere].sort()).toEqual(paths.sort());
  });

  it.each(pages.map((p) => [p.to, p.ansar] as const))('%s: %s matches its guard', (to, ansar) => {
    const route = routeOf(to);
    expect(route.includes('ServantProtected')).toBe(ansar === null);
  });

  it('an Ansar sees their area, one without an area sees none', () => {
    const labels = (area: string | null) =>
      adminNavFor(false, area).flatMap((g) => g.pages.map((p) => p.label));
    expect(labels('sadaqah')).toEqual(['Sadaqah']);
    expect(labels('general')).toContain('Feedback');
    expect(labels('general')).not.toContain('Users');
    expect(labels(null)).toEqual([]);
    expect(adminNavFor(true, null)).toEqual(ADMIN_NAV);
  });
});
