export type HttpMessage = { raw: string; start: string; headers: { name: string; value: string }[]; body: string };
export type HttpEntry = { id: number; url: string; host: string; method: string; path: string; status: number; time: string; mime: string; comment: string; request: HttpMessage; response: HttpMessage };
export const MAX_EXPORT_BYTES = 20 * 1024 * 1024;

export function splitMessage(raw: string): HttpMessage {
  const boundary = /\r?\n\r?\n/.exec(raw);
  const head = boundary ? raw.slice(0, boundary.index) : raw;
  const lines = head.split(/\r?\n/);
  const start = lines.shift() ?? '';
  const headers = lines.flatMap(line => {
    const colon = line.indexOf(':');
    return colon > 0 ? [{ name: line.slice(0, colon), value: line.slice(colon + 1).trim() }] : [];
  });
  return { raw, start, headers, body: boundary ? raw.slice(boundary.index + boundary[0].length) : '' };
}

export function parseBurpXml(xml: string): HttpEntry[] {
  if (new TextEncoder().encode(xml).byteLength > MAX_EXPORT_BYTES) throw new Error('This export is larger than 20 MB. Export a smaller selection from Burp Suite.');
  // Burp includes an internal ELEMENT/ATTLIST schema. Permit that, but never entities or external DTDs.
  if (/<!ENTITY\b/i.test(xml) || /<!DOCTYPE\s+[^\s>\[]+\s+(?:SYSTEM|PUBLIC)\b/i.test(xml)) throw new Error('XML entities and external document definitions are not supported.');
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('The XML is malformed or incomplete. Export the selected items again.');
  if (doc.documentElement.tagName !== 'items') throw new Error('Choose a Burp Suite “Save items” XML export, not a .burp project or scan report.');
  const items = Array.from(doc.documentElement.children).filter(node => node.tagName === 'item');
  if (!items.length) throw new Error('This export contains no HTTP items. Select requests before saving.');
  if (items.length > 10000) throw new Error('Export at most 10,000 items at a time.');
  return items.map((item, index) => {
    const element = (name: string) => Array.from(item.children).find(node => node.tagName === name);
    const text = (name: string) => element(name)?.textContent ?? '';
    const message = (name: string) => {
      const node = element(name);
      const value = node?.textContent ?? '';
      if (node?.getAttribute('base64') !== 'true') return splitMessage(value);
      try {
        const bytes = Uint8Array.from(atob(value.replace(/\s/g, '')), char => char.charCodeAt(0));
        return splitMessage(new TextDecoder().decode(bytes));
      } catch { throw new Error(`Item ${index + 1} has invalid base64 ${name} data.`); }
    };
    const url = text('url');
    let parsed: URL;
    try { parsed = new URL(url); } catch { throw new Error(`Item ${index + 1} has an invalid URL.`); }
    if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error(`Item ${index + 1} is not an HTTP URL.`);
    const request = message('request');
    const response = message('response');
    const status = Number(text('status') || response.start.split(' ')[1] || 0);
    return { id: index + 1, url, host: parsed.host, method: text('method') || request.start.split(' ')[0] || 'UNKNOWN', path: text('path') || parsed.pathname + parsed.search, status: Number.isFinite(status) ? status : 0, time: text('time'), mime: text('mimetype') || response.headers.find(h => h.name.toLowerCase() === 'content-type')?.value || '', comment: text('comment'), request, response };
  });
}

export function filterHttpEntries(entries: HttpEntry[], query: string, method: string, status: string) {
  const needle = query.toLowerCase().trim();
  return entries.filter(entry => (method === 'all' || entry.method === method) && (status === 'all' || (status === 'missing' ? entry.status === 0 : Math.floor(entry.status / 100) === Number(status))) && (!needle || `${entry.host} ${entry.path} ${entry.method} ${entry.status} ${entry.mime} ${entry.comment}`.toLowerCase().includes(needle)));
}

export function observations(entry: HttpEntry[]): { title: string; detail: string; ids: number[] }[] {
  const rules = [
    { title: 'Unencrypted HTTP', detail: 'HTTP does not encrypt the connection. This may be intentional in a local lab; prefer HTTPS for sensitive traffic.', check: (e: HttpEntry) => e.url.startsWith('http:') },
    { title: 'Server errors', detail: 'A 5xx response means the server could not complete the request. It is not proof of a vulnerability.', check: (e: HttpEntry) => e.status >= 500 && e.status < 600 },
    { title: 'Cookies without HttpOnly', detail: 'Without HttpOnly, a cookie is accessible to page scripts. Some cookies need this; review session cookies in context.', check: (e: HttpEntry) => e.response.headers.some(h => h.name.toLowerCase() === 'set-cookie' && !/;\s*httponly(?:;|$)/i.test(h.value)) },
    { title: 'Cookies without Secure', detail: 'A cookie without Secure may be sent over HTTP. Review sensitive cookies and the application’s HTTPS setup.', check: (e: HttpEntry) => e.response.headers.some(h => h.name.toLowerCase() === 'set-cookie' && !/;\s*secure(?:;|$)/i.test(h.value)) },
  ];
  return rules.map(rule => ({ title: rule.title, detail: rule.detail, ids: entry.filter(rule.check).map(e => e.id) })).filter(rule => rule.ids.length);
}

export function httpCsv(entries: HttpEntry[]) {
  const cell = (value: string | number) => '"' + String(value).replace(/^[=+@\-\t\r]/, "'$&").replace(/"/g, '""') + '"';
  return ['ID,Method,URL,Status,MIME type', ...entries.map(e => [e.id, e.method, e.url, e.status, e.mime].map(cell).join(','))].join('\r\n');
}