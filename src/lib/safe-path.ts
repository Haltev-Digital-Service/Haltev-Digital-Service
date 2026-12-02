/** Cegah open redirect: hanya path internal. */
export function safePath(next: string | null | undefined): string {
  return next && /^\/(?![/\\])/.test(next) ? next : "/";
}
