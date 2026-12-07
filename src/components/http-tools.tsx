import { useMemo, useState } from 'react';
import { ArrowRight, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { HttpEntry } from '@/lib/http-inspector/reader';
import { diffLines, endpoints, hasHeader, messageSize, parseSetCookies, SECURITY_HEADERS, stats, toCurl, transform, type Codec } from '@/lib/http-inspector/analysis';

const bytes = (n: number) => n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`;
const empty = <p className="mt-4 text-sm text-muted-foreground">Open an export or try the example first.</p>;

function Bars({ title, rows }: { title: string; rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map(r => r[1]));
  return <section className="rounded-md border p-4"><h3 className="font-semibold">{title}</h3><ul className="mt-3 space-y-2 text-xs">{rows.slice(0, 8).map(([k, v]) => <li key={k} className="grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)_auto] items-center gap-2"><span className="truncate font-mono">{k}</span><span className="h-2 rounded bg-primary/70" style={{ width: `${(v / max) * 100}%` }} /><span className="text-muted-foreground">{v}</span></li>)}</ul></section>;
}

export function StatsPanel({ entries, onInspect }: { entries: HttpEntry[]; onInspect: (id: number) => void }) {
  const s = useMemo(() => stats(entries), [entries]);
  if (!entries.length) return empty;
  return <div className="mt-5 space-y-4"><h2 className="text-xl font-semibold">Statistics</h2><p className="text-sm text-muted-foreground">{entries.length} requests · {bytes(s.totalResponseBytes)} of saved responses</p>
    <div className="grid gap-4 md:grid-cols-3"><Bars title="Methods" rows={s.methods} /><Bars title="Status families" rows={s.statuses} /><Bars title="Content types" rows={s.mimes} /></div>
    <section className="rounded-md border p-4"><h3 className="font-semibold">Largest responses</h3><ul className="mt-2 divide-y text-xs">{s.largest.map(e => <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 py-2"><span className="truncate font-mono">{e.method} {e.host}{e.path}</span><span className="text-muted-foreground">{bytes(messageSize(e.response))}</span><Button variant="ghost" size="sm" aria-label={`Inspect request ${e.id} from statistics`} onClick={() => onInspect(e.id)}>Inspect<ArrowRight /></Button></li>)}</ul></section>
  </div>;
}

export function EndpointsPanel({ entries, beginner, onFocus }: { entries: HttpEntry[]; beginner: boolean; onFocus: (ids: number[]) => void }) {
  const list = useMemo(() => endpoints(entries), [entries]);
  if (!entries.length) return empty;
  return <div className="mt-5"><h2 className="text-xl font-semibold">Endpoints & parameters</h2>{beginner && <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">An endpoint is one kind of request the application accepts. Numbers and IDs in paths are grouped as {'{id}'}, so you can see the application’s shape and every input name it uses — the starting point of any authorized test plan.</p>}
    <div className="mt-4 overflow-auto rounded-md border"><table className="w-full text-left text-xs"><thead className="bg-muted text-muted-foreground"><tr><th className="px-3 py-2">Endpoint</th><th className="px-3 py-2">Inputs</th><th className="px-3 py-2">Statuses</th><th className="px-3 py-2" /></tr></thead><tbody>{list.map(ep => <tr key={ep.key} className="border-t align-top"><td className="px-3 py-2"><span className="font-mono text-primary">{ep.method}</span> <span className="break-all font-mono">{ep.host}{ep.path}</span></td><td className="px-3 py-2">{ep.params.length ? <div className="flex flex-wrap gap-1">{ep.params.map(p => <span key={p} className="rounded border px-1.5 py-0.5 font-mono">{p}</span>)}</div> : <span className="text-muted-foreground">—</span>}</td><td className="px-3 py-2 font-mono">{ep.statuses.map(s => s || '—').join(', ')}</td><td className="px-3 py-2"><Button variant="outline" size="sm" onClick={() => onFocus(ep.ids)}>{ep.ids.length} req<ArrowRight /></Button></td></tr>)}</tbody></table></div></div>;
}

export function EntryExtras({ entry, beginner }: { entry: HttpEntry; beginner: boolean }) {
  const cookies = parseSetCookies(entry.response);
  const [copied, setCopied] = useState('');
  const curl = toCurl(entry);
  return <>
    {entry.status > 0 && <section className="border-t pt-4"><h3 className="font-semibold">Security headers</h3><ul className="mt-2 grid gap-1 text-xs sm:grid-cols-2">{SECURITY_HEADERS.map(([h, why]) => { const ok = hasHeader(entry.response, h); return <li key={h} className="flex items-start gap-2"><span className={ok ? 'text-primary' : 'text-muted-foreground'}>{ok ? '✓' : '○'}</span><span><span className="font-mono">{h}</span>{beginner && <span className="block text-muted-foreground">{why}</span>}</span></li>; })}</ul></section>}
    {cookies.length > 0 && <section className="border-t pt-4"><h3 className="font-semibold">Cookies set</h3><ul className="mt-2 divide-y text-xs">{cookies.map((c, i) => <li key={i} className="py-2"><span className="font-mono font-medium">{c.name}</span><div className="mt-1 flex flex-wrap gap-1">{['Secure', 'HttpOnly', 'SameSite'].map(f => { const on = c.flags.find(x => x.toLowerCase().startsWith(f.toLowerCase())); return <span key={f} className={`rounded border px-1.5 py-0.5 ${on ? 'border-primary/50 text-primary' : 'text-muted-foreground line-through'}`}>{on ?? f}</span>; })}</div></li>)}</ul></section>}
    <section className="border-t pt-4"><div className="flex items-center justify-between"><h3 className="font-semibold">Copy as cURL</h3><Button variant="ghost" size="sm" onClick={async () => { try { await navigator.clipboard.writeText(curl); setCopied('Copied'); } catch { setCopied('Clipboard unavailable'); } }}><Copy />{copied || 'Copy'}</Button></div>{beginner && <p className="mt-1 text-xs text-muted-foreground">A terminal command that repeats this request. Pktivo never sends it; only run it against systems you are allowed to test. It includes cookies and tokens.</p>}<pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-all rounded-md bg-muted/40 p-3 font-mono text-xs">{curl.slice(0, 20000)}</pre></section>
  </>;
}

export function ComparePanel({ entries }: { entries: HttpEntry[] }) {
  const [a, setA] = useState('1'); const [b, setB] = useState(String(Math.min(2, entries.length)));
  const [part, setPart] = useState<'request' | 'response'>('response');
  const ea = entries.find(e => String(e.id) === a), eb = entries.find(e => String(e.id) === b);
  const lines = useMemo(() => ea && eb ? diffLines(ea[part].raw, eb[part].raw) : [], [ea, eb, part]);
  if (entries.length < 2) return <p className="mt-4 text-sm text-muted-foreground">Open an export with at least two requests to compare them.</p>;
  const pick = (label: string, value: string, set: (v: string) => void) => <Select value={value} onValueChange={set}><SelectTrigger aria-label={label} className="w-full sm:w-72"><SelectValue /></SelectTrigger><SelectContent>{entries.slice(0, 500).map(e => <SelectItem key={e.id} value={String(e.id)}>#{e.id} {e.method} {e.path.slice(0, 40)}</SelectItem>)}</SelectContent></Select>;
  return <div className="mt-5"><h2 className="text-xl font-semibold">Compare two requests</h2><p className="mt-2 text-sm text-muted-foreground">See exactly what changed between two saved messages — useful for spotting how a login, a role or a changed parameter alters the server’s answer. First 400 lines are compared.</p>
    <div className="mt-4 flex flex-wrap gap-2">{pick('First request', a, setA)}{pick('Second request', b, setB)}<Select value={part} onValueChange={v => setPart(v as 'request' | 'response')}><SelectTrigger aria-label="Message part" className="w-36"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="request">Requests</SelectItem><SelectItem value="response">Responses</SelectItem></SelectContent></Select></div>
    <p className="mt-3 text-xs text-muted-foreground">{lines.filter(l => l.kind === 'remove').length} lines only in first · {lines.filter(l => l.kind === 'add').length} lines only in second</p>
    <pre aria-label="Differences" className="mt-2 max-h-[32rem] overflow-auto rounded-md border font-mono text-xs leading-5">{lines.map((l, i) => <div key={i} className={`whitespace-pre-wrap break-all px-3 ${l.kind === 'add' ? 'bg-primary/15' : l.kind === 'remove' ? 'bg-destructive/15' : ''}`}>{l.kind === 'add' ? '+ ' : l.kind === 'remove' ? '- ' : '  '}{l.text}</div>)}</pre></div>;
}

const CODECS: [Codec, string][] = [['base64-decode', 'Base64 decode'], ['base64-encode', 'Base64 encode'], ['url-decode', 'URL decode'], ['url-encode', 'URL encode'], ['html-decode', 'HTML decode'], ['html-encode', 'HTML encode'], ['hex-encode', 'Text → hex'], ['jwt', 'Read JWT']];
export function DecoderPanel() {
  const [input, setInput] = useState(''); const [codec, setCodec] = useState<Codec>('base64-decode');
  let output = '', error = '';
  try { output = input ? transform(input, codec) : ''; } catch (e) { error = e instanceof Error && e.message.includes('JWT') ? e.message : 'This input cannot be converted with the chosen method.'; }
  return <div className="mt-5 max-w-4xl"><h2 className="text-xl font-semibold">Decoder</h2><p className="mt-2 text-sm text-muted-foreground">Decode cookies, tokens and parameters you find in traffic — like Burp’s Decoder. Everything runs on this device and nothing is kept.</p>
    <div className="mt-4 flex flex-wrap gap-2">{CODECS.map(([id, label]) => <Button key={id} size="sm" variant={codec === id ? 'secondary' : 'outline'} aria-pressed={codec === id} onClick={() => setCodec(id)}>{label}</Button>)}</div>
    <div className="mt-4 grid gap-4 md:grid-cols-2"><Textarea data-private aria-label="Decoder input" className="min-h-48 font-mono text-xs" placeholder="Paste a value…" value={input} onChange={e => setInput(e.target.value)} /><pre data-private aria-label="Decoder output" className="min-h-48 overflow-auto whitespace-pre-wrap break-all rounded-md border bg-muted/40 p-3 font-mono text-xs">{error ? <span className="text-destructive">{error}</span> : output}</pre></div></div>;
}

const STATUS_REF: [string, string][] = [['200 OK', 'Success.'], ['201 Created', 'A new resource was made.'], ['204 No Content', 'Success with no body.'], ['301 / 308', 'Permanent redirect.'], ['302 / 307', 'Temporary redirect.'], ['304 Not Modified', 'Use the cached copy.'], ['400 Bad Request', 'Malformed input.'], ['401 Unauthorized', 'Not signed in or bad credentials.'], ['403 Forbidden', 'Signed in, but not allowed.'], ['404 Not Found', 'Nothing at this path (or hidden).'], ['405 Method Not Allowed', 'Wrong method for this endpoint.'], ['409 Conflict', 'Clashes with current state.'], ['415 Unsupported Media Type', 'Body format not accepted.'], ['429 Too Many Requests', 'Rate limited.'], ['500 Internal Server Error', 'Unhandled server failure.'], ['502 / 504', 'A gateway could not reach the app.'], ['503 Service Unavailable', 'Overloaded or in maintenance.']];
const HEADER_REF: [string, string][] = [['Authorization', 'Credentials such as Basic or Bearer tokens.'], ['Cookie / Set-Cookie', 'State the browser stores and sends back.'], ['Content-Type', 'Format of the body (JSON, form, HTML…).'], ['Origin / Referer', 'Where the request came from.'], ['Access-Control-Allow-*', 'CORS rules for other websites.'], ['Cache-Control', 'Whether responses may be stored.'], ['Location', 'Redirect target.'], ['X-Forwarded-For', 'Client IP added by proxies; can be spoofed.'], ['User-Agent', 'Browser or tool identity.'], ['Strict-Transport-Security', 'HTTPS-only for future visits.']];
const BURP_REF: [string, string][] = [['Proxy', 'Intercepts browser traffic and records HTTP history.'], ['Target', 'Site map of everything seen, with scope control.'], ['Repeater', 'Edit and resend one request by hand.'], ['Intruder', 'Automates many variations of a request.'], ['Decoder', 'Encode and decode values.'], ['Comparer', 'Diff two requests or responses.'], ['Logger', 'Records traffic from all Burp tools.'], ['Scanner (Pro)', 'Automated vulnerability scanning.']];

export function ReferencePanel() {
  const [q, setQ] = useState('');
  const block = (title: string, rows: [string, string][]) => { const r = rows.filter(([a, b]) => `${a} ${b}`.toLowerCase().includes(q.toLowerCase())); return r.length ? <section className="rounded-md border p-4"><h3 className="font-semibold">{title}</h3><dl className="mt-2 divide-y text-sm">{r.map(([a, b]) => <div key={a} className="grid gap-1 py-2 sm:grid-cols-[12rem_1fr]"><dt className="font-mono text-xs">{a}</dt><dd className="text-muted-foreground">{b}</dd></div>)}</dl></section> : null; };
  return <div className="mt-5 space-y-4"><h2 className="text-xl font-semibold">HTTP & Burp reference</h2><Input aria-label="Search reference" placeholder="Search status codes, headers, Burp tools…" value={q} onChange={e => setQ(e.target.value)} className="max-w-md" /><div className="grid gap-4 lg:grid-cols-3">{block('Status codes', STATUS_REF)}{block('Important headers', HEADER_REF)}{block('Burp Suite tools', BURP_REF)}</div></div>;
}
