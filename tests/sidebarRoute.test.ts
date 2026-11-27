import { describe, expect, it } from 'vitest';
import { getActiveSidebarRoute } from '../src/utils/sidebarRoute';

const admin = ['dashboard', 'animals', 'animals/add', 'shelters', 'shelters/register',
  'messages', 'adoptions', 'users', 'stray-reports', 'reports', 'audit-logs', 'settings', 'account']
  .map(path => `/admin/${path}`);
const shelter = ['dashboard', 'my-shelter', 'animals', 'adoptions', 'history', 'contact-admin',
  'stray-reports', 'statistics', 'account'].map(path => `/shelter/${path}`);

describe('exclusive sidebar matching', () => {
  it.each([...admin, ...shelter])('selects the exact destination %s', path => {
    expect(getActiveSidebarRoute(path, [...admin, ...shelter])).toBe(path);
    expect(getActiveSidebarRoute(`${path}/`, [...admin, ...shelter])).toBe(path);
  });
  it.each([
    ['/admin/animals/demo/edit', '/admin/animals'],
    ['/admin/animals/demo', '/admin/animals'],
    ['/admin/shelters/demo/edit', '/admin/shelters'],
    ['/admin/shelters/demo', '/admin/shelters'],
    ['/shelter/animals/demo', '/shelter/animals'],
  ])('keeps %s under %s', (path, expected) => {
    expect(getActiveSidebarRoute(path, [...admin, ...shelter])).toBe(expected);
  });
  it('respects path segment boundaries and is independent of navigation order', () => {
    expect(getActiveSidebarRoute('/admin/animals-other', admin)).toBeUndefined();
    expect(getActiveSidebarRoute('/admin/animals/add', [...admin].reverse())).toBe('/admin/animals/add');
    expect(getActiveSidebarRoute('/login', admin)).toBeUndefined();
  });
});
