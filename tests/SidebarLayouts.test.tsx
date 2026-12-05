import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AdminLayout } from '../src/layouts/AdminLayout/AdminLayout';
import { ShelterLayout } from '../src/layouts/ShelterLayout/ShelterLayout';

vi.mock('../src/contexts/AuthContext', () => ({ useAuth: () => ({ user: { full_name: 'Demo', assigned_shelter: { name: 'Demo Shelter' } }, logout: vi.fn() }) }));
vi.mock('../src/contexts/ThemeContext', () => ({ useTheme: () => ({ theme: 'light', toggleTheme: vi.fn() }) }));
vi.mock('@tanstack/react-query', () => ({ useQuery: () => ({ data: { unread_count: 3 } }) }));
let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement('div'); document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });
function HistoryControls() {
  const navigate = useNavigate();
  return <><button onClick={() => navigate(-1)}>Test back</button><button onClick={() => navigate(1)}>Test forward</button></>;
}
async function mount(path: string) {
  await act(async () => root.render(<MemoryRouter initialEntries={[path]}>
    <HistoryControls />
    <Routes><Route path="/admin/*" element={<AdminLayout />} /><Route path="/shelter/*" element={<ShelterLayout />} /></Routes>
  </MemoryRouter>));
}
function active(destination: string) {
  const links = host.querySelectorAll<HTMLAnchorElement>('.dashboard-sidebar__link--active');
  expect(links).toHaveLength(1);
  expect(links[0].getAttribute('href')).toBe(destination);
  expect(host.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
}
it.each([
  ['/admin/shelter-reports/demo', '/admin/shelter-reports'],
  ['/admin/user-reports/demo', '/admin/user-reports'],
  ['/shelter/complaints/demo', '/shelter/complaints'],
  ['/admin/animals/add', '/admin/animals/add'],
  ['/admin/animals/demo/edit', '/admin/animals'],
  ['/admin/shelters/register', '/admin/shelters/register'],
  ['/admin/shelters/demo/edit', '/admin/shelters'],
  ['/admin/messages?conv=demo', '/admin/messages'],
  ['/shelter/animals/demo', '/shelter/animals'],
  ['/shelter/contact-admin', '/shelter/contact-admin'],
])('renders exactly one active link at %s', async (path, destination) => {
  await mount(path); active(destination);
});
it('updates on navigation/back/forward and retains collapse, mobile controls and unread counters', async () => {
  await mount('/admin/animals/add');
  expect(host.querySelector('a[href="/admin/messages"]')!.textContent).toContain('3');
  await act(async () => host.querySelector<HTMLAnchorElement>('a[href="/admin/shelters/register"]')!.click());
  active('/admin/shelters/register');
  await act(async () => [...host.querySelectorAll('button')].find(button => button.textContent === 'Test back')!.click());
  active('/admin/animals/add');
  await act(async () => [...host.querySelectorAll('button')].find(button => button.textContent === 'Test forward')!.click());
  active('/admin/shelters/register');
  await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="Collapse sidebar"]')!.click());
  expect(host.querySelector('.dashboard-sidebar--collapsed')).not.toBeNull();
  active('/admin/shelters/register');
  await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="Expand sidebar"]')!.click());
  expect(host.querySelector('a[href="/admin/messages"]')!.textContent).toContain('3');
  await act(async () => host.querySelector<HTMLButtonElement>('[aria-label="Open menu"]')!.click());
  expect(host.querySelector('.dashboard-sidebar--mobile-open')).not.toBeNull();
  await act(async () => host.querySelector<HTMLAnchorElement>('a[href="/admin/messages"]')!.click());
  expect(host.querySelector('.dashboard-sidebar--mobile-open')).toBeNull();
  active('/admin/messages');
});
