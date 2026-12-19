export function authPath(path, destination) {
  return path + '?returnTo=' + encodeURIComponent(destination);
}

export function returnPath(search) {
  const path = new URLSearchParams(search).get('returnTo');
  if (!path || !/^\/(gigs|dashboard|messages|profile|saved-gigs)([/?#]|$)/.test(path)) return '/gigs';
  const url = new URL(path, window.location.origin);
  if (!/^\/(gigs|dashboard|messages|profile|saved-gigs)(\/|$)/.test(url.pathname)) return '/gigs';
  return url.pathname + url.search + url.hash;
}
