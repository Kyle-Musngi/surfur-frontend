/** Choose one navigation destination, preserving parent matches for detail pages. */
export function getActiveSidebarRoute(pathname: string, destinations: readonly string[]): string | undefined {
  const path = pathname.replace(/\/+$/, '') || '/';
  return destinations
    .filter(to => path === to || path.startsWith(`${to}/`))
    .reduce<string | undefined>((best, to) => !best || to.length > best.length ? to : best, undefined);
}
