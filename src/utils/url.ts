export function normalizeUrl(input: string): string {
  const url = new URL(input);
  url.hash = '';
  if (url.pathname !== '/') {
    url.pathname = url.pathname.replace(/\/$/, '');
  }
  if (url.pathname === '/') {
    url.pathname = '';
  }
  return url.toString().replace(/\/$/, '');
}

export function fallbackTitleFromUrl(input: string): string {
  const hostname = new URL(input).hostname;
  return hostname.replace(/^www\./, '');
}
