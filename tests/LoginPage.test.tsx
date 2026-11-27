import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LoginPage } from '../src/pages/LoginPage/LoginPage';

const { login } = vi.hoisted(() => ({ login: vi.fn() }));
vi.mock('../src/contexts/AuthContext', async importOriginal => {
  const original = await importOriginal<typeof import('../src/contexts/AuthContext')>();
  return { ...original, useAuth: () => ({ login, isAuthenticated: false, user: null }) };
});

let host: HTMLDivElement;
let root: Root;
const password = () => host.querySelector<HTMLInputElement>('#login-password')!;
const toggle = () => host.querySelector<HTMLButtonElement>('.login-password-toggle')!;
async function enter(input: HTMLInputElement, value: string) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}
async function mount() {
  await act(async () => root.render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin/dashboard" element={<div>Administrator destination</div>} />
        <Route path="/shelter/dashboard" element={<div>Shelter destination</div>} />
        <Route path="/" element={<div>Adopter destination</div>} />
      </Routes>
    </MemoryRouter>
  ));
}
beforeEach(async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  login.mockReset();
  host = document.createElement('div'); document.body.append(host);
  root = createRoot(host); await mount();
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });

describe('password visibility', () => {
  it('starts masked, preserves entered text across repeated toggles, and never submits from the toggle', async () => {
    expect(password().type).toBe('password');
    expect(toggle().getAttribute('aria-label')).toBe('Show Password');
    expect(toggle().type).toBe('button');
    await enter(password(), 'synthetic-test-value');
    expect(password().type).toBe('password');
    for (let i = 0; i < 3; i++) {
      await act(async () => toggle().click());
      expect(password().type).toBe('text');
      expect(toggle().getAttribute('aria-label')).toBe('Hide Password');
      expect(host.querySelector('.lucide-eye-off')).not.toBeNull();
      expect(password().value).toBe('synthetic-test-value');
      await act(async () => toggle().click());
      expect(password().type).toBe('password');
      expect(password().value).toBe('synthetic-test-value');
    }
    expect(login).not.toHaveBeenCalled();
    toggle().focus(); expect(document.activeElement).toBe(toggle());
  });
  it.each(['pageshow', 'pagehide', 'popstate'])('hides on %s without changing the entered value', async event => {
    await enter(password(), 'synthetic-test-value');
    await act(async () => toggle().click());
    await act(async () => window.dispatchEvent(new Event(event)));
    expect(password().type).toBe('password');
    expect(password().value).toBe('synthetic-test-value');
  });
  it('hides on form reset and a fresh mount; autofill-like input stays masked', async () => {
    expect(password().autocomplete).toBe('current-password');
    await enter(password(), 'synthetic-autofill');
    expect(password().type).toBe('password');
    await act(async () => toggle().click());
    await act(async () => host.querySelector('form')!.reset());
    expect(password().type).toBe('password');
    expect(password().value).toBe('');
    await act(async () => toggle().click());
    await act(async () => root.unmount());
    root = createRoot(host); await mount();
    expect(password().type).toBe('password');
  });
  it.each([
    ['platform_admin', 'Administrator destination'],
    ['shelter_admin', 'Shelter destination'],
    ['adopter', 'Adopter destination'],
  ])('preserves submission and redirection for %s', async (role, destination) => {
    login.mockResolvedValue({ role });
    await enter(host.querySelector('#login-email')!, 'demo@example.test');
    await enter(password(), 'synthetic-test-value');
    await act(async () => host.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    expect(login).toHaveBeenCalledWith('demo@example.test', 'synthetic-test-value');
    expect(host.textContent).toContain(destination);
  });
  it('keeps existing required validation and displays login failures', async () => {
    expect(password().required).toBe(true);
    expect(host.querySelector<HTMLInputElement>('#login-email')!.required).toBe(true);
    login.mockRejectedValue({ response: { data: { detail: 'Demonstration rejection' } } });
    await act(async () => host.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    expect(host.textContent).toContain('Demonstration rejection');
    expect(password().type).toBe('password');
  });
});
