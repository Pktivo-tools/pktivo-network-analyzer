import type { HttpEntry, HttpMessage } from './reader';

const header = (m: HttpMessage, name: string) => m.headers.filter(h => h.name.toLowerCase() === name).map(h => h.value);
export const hasHeader = (m: HttpMessage, name: string) => header(m, name).length > 0;
const isHtml = (e: HttpEntry) => /text\/html/i.test(e.mime) || header(e.response, 'content-type').some(v => /text\/html/i.test(v));

export type Hint = { title: string; detail: string; severity: 'info' | 'low' | 'medium'; ids: number[] };
const SENSITIVE_PARAM = /^(pass(word)?|pwd|token|access_token|api_?key|secret|session(id)?|auth)$/i;

export function extendedObservations(entries: HttpEntry[]): Hint[] {
  const responded = (e: HttpEntry) => e.status > 0;
  const rules: (Omit<Hint, 'ids'> & { check: (e: HttpEntry) => boolean })[] = [
    { title: 'No Strict-Transport-Security on HTTPS', severity: 'low', detail: 'HSTS tells browsers to always use HTTPS for this site. Often set once on the main pages; check whether it is missing everywhere.', check: e => responded(e) && e.url.startsWith('https:') && !hasHeader(e.response, 'strict-transport-security') },
    { title: 'HTML without Content-Security-Policy', severity: 'low', detail: 'A CSP limits which scripts a page may load and reduces the impact of injection bugs. Missing CSP is common and is not a vulnerability by itself.', check: e => responded(e) && isHtml(e) && !hasHeader(e.response, 'content-security-policy') },
    { title: 'No X-Content-Type-Options: nosniff', severity: 'info', detail: 'Without nosniff, older browsers may guess a file type differently from what the server declared.', check: e => responded(e) && !header(e.response, 'x-content-type-options').some(v => /nosniff/i.test(v)) },
    { title: 'HTML without framing protection', severity: 'info', detail: 'Neither X-Frame-Options nor CSP frame-ancestors was seen, so the page may be embeddable by other sites (clickjacking). Review pages with sensitive actions.', check: e => responded(e) && isHtml(e) && !hasHeader(e.response, 'x-frame-options') && !header(e.response, 'content-security-policy').some(v => /frame-ancestors/i.test(v)) },
    { title: 'Permissive CORS', severity: 'medium', detail: 'Access-Control-Allow-Origin is * or reflects the request Origin. Combined with Allow-Credentials this can expose data to other sites; confirm intent.', check: e => { const o = header(e.response, 'access-control-allow-origin'); const origin = header(e.request, 'origin')[0]; return o.includes('*') || (!!origin && o.includes(origin)); } },
    { title: 'Server version disclosure', severity: 'info', detail: 'Server or X-Powered-By headers include a version number. It helps attackers match known issues; usually low impact.', check: e => [...header(e.response, 'server'), ...header(e.response, 'x-powered-by')].some(v => /\d+\.\d+/.test(v)) },
    { title: 'Sensitive-looking values in the URL', severity: 'medium', detail: 'Parameters such as token or password in the URL can end up in logs, browser history and Referer headers.', check: e => { try { return [...new URL(e.url).searchParams.keys()].some(k => SENSITIVE_PARAM.test(k)); } catch { return false; } } },
    { title: 'Basic authentication', severity: 'low', detail: 'The request sends an Authorization: Basic header, which is only base64, not encryption. Treat this export as containing a password.', check: e => header(e.request, 'authorization').some(v => /^basic\s/i.test(v)) },
    { title: 'Bearer tokens present', severity: 'info', detail: 'Requests carry Authorization: Bearer tokens. Never share this export; tokens may still be valid.', check: e => header(e.request, 'authorization').some(v => /^bearer\s/i.test(v)) },
    { title: 'Cookies without SameSite', severity: 'info', detail: 'Without SameSite, browsers apply their default. Explicit Lax or Strict makes cross-site request behavior predictable.', check: e => header(e.response, 'set-cookie').some(v => !/;\s*samesite=/i.test(v)) },
    { title: 'Detailed error text in responses', severity: 'low', detail: 'Response bodies contain stack traces or exception words. Error details can reveal internals; check what users would see.', check: e => e.status >= 400 && /(exception|stack trace|traceback|at [\w.$]+\(|sqlstate|syntax error)/i.test(e.response.body) },
    { title: 'Directory listing', severity: 'low', detail: 'A response looks like an automatic directory index. Confirm the listed files are meant to be public.', check: e => /<title>\s*index of \//i.test(e.response.body) },
  ];
  return rules.map(({ check, ...r }) => ({ ...r, ids: entries.filter(check).map(e => e.id) })).filter(r => r.ids.length);
}

export type Cookie = { name: string; value: string; flags: string[] };
export function parseSetCookies(m: HttpMessage): Cookie[] {
  return header(m, 'set-cookie').map(v => {
    const [pair = '', ...attrs] = v.split(';');
    const eq = pair.indexOf('=');
    return { name: pair.slice(0, eq < 0 ? undefined : eq).trim(), value: eq < 0 ? '' : pair.slice(eq + 1).trim(), flags: attrs.map(a => a.trim()).filter(Boolean) };
  });
}

export const SECURITY_HEADERS: [string, string][] = [
  ['strict-transport-security', 'Forces HTTPS on future visits'],
  ['content-security-policy', 'Limits where scripts and content load from'],
  ['x-content-type-options', 'Stops browsers guessing file types'],
  ['x-frame-options', 'Controls embedding in other sites'],
  ['referrer-policy', 'Limits what the Referer header reveals'],
  ['permissions-policy', 'Restricts camera, mic and other features'],
];

export function messageSize(m: HttpMessage) { return new TextEncoder().encode(m.raw).byteLength; }

export function stats(entries: HttpEntry[]) {
  const count = (key: (e: HttpEntry) => string) => { const map = new Map<string, number>(); entries.forEach(e => map.set(key(e), (map.get(key(e)) ?? 0) + 1)); return [...map].sort((a, b) => b[1] - a[1]); };
  const sizes = entries.map(e => messageSize(e.response));
  return {
    methods: count(e => e.method),
    statuses: count(e => e.status ? `${Math.floor(e.status / 100)}xx` : 'No response'),
    mimes: count(e => (e.mime.split(';')[0] || 'unknown').trim() || 'unknown'),
    totalResponseBytes: sizes.reduce((a, b) => a + b, 0),
    largest: [...entries].sort((a, b) => messageSize(b.response) - messageSize(a.response)).slice(0, 5),
  };
}

export type Endpoint = { key: string; method: string; host: string; path: string; ids: number[]; params: string[]; statuses: number[] };
export function endpoints(entries: HttpEntry[]): Endpoint[] {
  const map = new Map<string, Endpoint>();
  for (const e of entries) {
    let url: URL; try { url = new URL(e.url); } catch { continue; }
    const path = url.pathname.replace(/\/\d+(?=\/|$)/g, '/{id}').replace(/\/[0-9a-f]{8}-[0-9a-f-]{27,}(?=\/|$)/gi, '/{uuid}');
    const key = `${e.method} ${e.host}${path}`;
    const ep = map.get(key) ?? { key, method: e.method, host: e.host, path, ids: [], params: [], statuses: [] };
    ep.ids.push(e.id);
    const names = [...url.searchParams.keys()];
    if (header(e.request, 'content-type').some(v => v.includes('application/x-www-form-urlencoded'))) names.push(...new URLSearchParams(e.request.body).keys());
    else if (header(e.request, 'content-type').some(v => v.includes('json'))) { try { const body = JSON.parse(e.request.body); if (body && typeof body === 'object' && !Array.isArray(body)) names.push(...Object.keys(body)); } catch { /* not JSON */ } }
    for (const n of names) if (!ep.params.includes(n)) ep.params.push(n);
    if (!ep.statuses.includes(e.status)) ep.statuses.push(e.status);
    map.set(key, ep);
  }
  return [...map.values()].sort((a, b) => a.key.localeCompare(b.key));
}

const shellQuote = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;
export function toCurl(e: HttpEntry): string {
  const skip = new Set(['host', 'content-length', 'connection']);
  const parts = ['curl', '-X', e.method, shellQuote(e.url)];
  for (const h of e.request.headers) if (!skip.has(h.name.toLowerCase())) parts.push('-H', shellQuote(`${h.name}: ${h.value}`));
  if (e.request.body) parts.push('--data-raw', shellQuote(e.request.body));
  return parts.join(' ');
}

export type DiffLine = { kind: 'same' | 'add' | 'remove'; text: string };
/** Line diff via LCS; inputs are capped so huge bodies cannot freeze the tab. */
export function diffLines(a: string, b: string, maxLines = 400): DiffLine[] {
  const x = a.split(/\r?\n/).slice(0, maxLines), y = b.split(/\r?\n/).slice(0, maxLines);
  const dp = Array.from({ length: x.length + 1 }, () => new Array<number>(y.length + 1).fill(0));
  for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) dp[i]![j] = x[i] === y[j] ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
  const out: DiffLine[] = []; let i = 0, j = 0;
  while (i < x.length && j < y.length) {
    if (x[i] === y[j]) { out.push({ kind: 'same', text: x[i]! }); i++; j++; }
    else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) out.push({ kind: 'remove', text: x[i++]! });
    else out.push({ kind: 'add', text: y[j++]! });
  }
  while (i < x.length) out.push({ kind: 'remove', text: x[i++]! });
  while (j < y.length) out.push({ kind: 'add', text: y[j++]! });
  return out;
}

export type Codec = 'base64-decode' | 'base64-encode' | 'url-decode' | 'url-encode' | 'html-decode' | 'html-encode' | 'hex-encode' | 'jwt';
export function transform(input: string, codec: Codec): string {
  const b64ToText = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').replace(/\s/g, '') + '='.repeat((4 - (s.replace(/\s/g, '').length % 4)) % 4)), c => c.charCodeAt(0)));
  switch (codec) {
    case 'base64-decode': return b64ToText(input);
    case 'base64-encode': return btoa(String.fromCharCode(...new TextEncoder().encode(input)));
    case 'url-decode': return decodeURIComponent(input.replace(/\+/g, ' '));
    case 'url-encode': return encodeURIComponent(input);
    case 'html-encode': return input.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    case 'html-decode': return input.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&');
    case 'hex-encode': return [...new TextEncoder().encode(input)].map(b => b.toString(16).padStart(2, '0')).join(' ');
    case 'jwt': {
      const parts = input.trim().replace(/^bearer\s+/i, '').split('.');
      if (parts.length < 2) throw new Error('A JWT has three dot-separated parts.');
      const pretty = (s: string) => JSON.stringify(JSON.parse(b64ToText(s)), null, 2);
      return `Header:\n${pretty(parts[0]!)}\n\nPayload:\n${pretty(parts[1]!)}\n\nSignature is not verified.`;
    }
  }
}
