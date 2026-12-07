import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Activity, ChevronRight, CircleHelp, Radar, Webhook, ArrowRight, BarChart3, Binary, BookOpen, GitCompare, Library, Route, Code, Copy, Download, FileUp, Globe, List, Menu, Search, ShieldCheck, TriangleAlert, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ThemeGrid, useTheme } from '@/components/theme-picker';
import { resolveTheme } from '@/lib/netlens/themes';
import { GitHubLink } from '@/components/github-link';
import { PktivoLogo } from '@/components/pktivo-logo';
import { bindTabLifetime } from '@/lib/netlens/tab-lifetime';
import { filterHttpEntries, httpCsv, MAX_EXPORT_BYTES, observations, parseBurpXml, type HttpEntry, type HttpMessage } from '@/lib/http-inspector/reader';
import { demoHttpXml } from '@/lib/http-inspector/demo';
import { extendedObservations } from '@/lib/http-inspector/analysis';
import { ComparePanel, DecoderPanel, EndpointsPanel, EntryExtras, ReferencePanel, StatsPanel } from '@/components/http-tools';

function Choice({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: [string, string][] }) {
  return <Select value={value} onValueChange={onChange}><SelectTrigger aria-label={label} className="w-36"><SelectValue /></SelectTrigger><SelectContent>{options.map(([id, text]) => <SelectItem key={id} value={id}>{text}</SelectItem>)}</SelectContent></Select>;
}

function MessageView({ message, label }: { message: HttpMessage; label: string }) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  let pretty = message.body;
  try { pretty = JSON.stringify(JSON.parse(message.body), null, 2); } catch { /* Non-JSON bodies stay plain text. */ }
  return <section className="min-w-0 border-t pt-4">
    <div className="mb-3 flex items-center justify-between"><h3 className="font-semibold">{label}</h3><Button variant="ghost" size="sm" disabled={!message.raw} title={`Copy ${label.toLowerCase()} to clipboard`} onClick={async () => { try { await navigator.clipboard.writeText(message.raw); setCopied(true); setError(''); } catch { setError('Clipboard unavailable. Select and copy the text instead.'); } }}><Copy />{copied ? 'Copied' : 'Copy'}</Button></div>
    {error && <p role="status" className="mb-2 text-xs text-destructive">{error}</p>}
    <Tabs defaultValue="headers"><TabsList className="h-auto flex-wrap"><TabsTrigger value="headers">Headers</TabsTrigger><TabsTrigger value="body">Body</TabsTrigger><TabsTrigger value="raw">Raw</TabsTrigger></TabsList>
      <TabsContent value="headers"><p className="mb-2 break-all font-mono text-xs text-primary">{message.start || 'No message saved'}</p><dl className="divide-y text-xs">{message.headers.map((h, i) => <div key={i} className="grid gap-1 py-2 sm:grid-cols-[10rem_1fr]"><dt className="break-all font-medium">{h.name}</dt><dd className="break-all font-mono text-muted-foreground">{h.value}</dd></div>)}</dl></TabsContent>
      <TabsContent value="body"><pre className="max-h-96 overflow-auto whitespace-pre-wrap break-all rounded-md bg-muted/40 p-3 font-mono text-xs leading-5">{pretty.slice(0, 100000) || 'No body saved'}</pre>{pretty.length > 100000 && <p className="text-xs text-muted-foreground">Preview limited to 100,000 characters. Copy includes the full saved message.</p>}</TabsContent>
      <TabsContent value="raw"><pre className="max-h-96 overflow-auto whitespace-pre-wrap break-all rounded-md bg-muted/40 p-3 font-mono text-xs leading-5">{message.raw.slice(0, 100000) || 'No message saved'}</pre>{message.raw.length > 100000 && <p className="text-xs text-muted-foreground">Preview limited to 100,000 characters. Copy includes the full saved message.</p>}</TabsContent>
    </Tabs>
  </section>;
}

function EntryDetail({ entry, beginner }: { entry: HttpEntry; beginner: boolean }) {
  const url = new URL(entry.url);
  const params = [...url.searchParams.entries()];
  if (entry.request.headers.some(h => h.name.toLowerCase() === 'content-type' && h.value.includes('application/x-www-form-urlencoded'))) params.push(...new URLSearchParams(entry.request.body).entries());
  const explanation = entry.status === 0 ? 'No response status was saved. The export may only contain the request.' : entry.status < 300 ? 'The server accepted the request. Check the response body for the actual result.' : entry.status < 400 ? 'The server redirected the browser. The Location header tells you where it would go.' : entry.status < 500 ? 'The server could not accept this request. Check the URL, permissions, and input.' : 'The server encountered an error. This alone does not confirm a security flaw.';
  return <div className="min-w-0 space-y-4">
    <div><div className="flex flex-wrap items-center gap-2 text-xs"><span className="font-mono font-semibold text-primary">{entry.method}</span><span className="rounded border px-2 py-1">{entry.status || 'No response'}</span><span className="text-muted-foreground">Item #{entry.id}</span></div><h2 className="mt-2 break-all text-base font-semibold">{entry.path}</h2><p className="mt-1 break-all text-xs text-muted-foreground">{entry.url}</p>{entry.time && <p className="mt-1 text-xs text-muted-foreground">Export time: {entry.time}</p>}</div>
    {beginner && <div className="border-l-2 border-primary bg-primary/5 p-3 text-sm leading-6"><p className="font-medium">What happened?</p><p className="text-muted-foreground">{entry.method === 'GET' ? 'Your browser asked for a resource.' : entry.method === 'POST' ? 'Your browser submitted data to the server.' : `The client sent a ${entry.method} request.`} {explanation}</p></div>}
    <div className="flex items-center gap-3 border-y py-3 text-xs"><span className="font-medium">Client</span><ArrowRight className="size-4 text-primary" /><span className="min-w-0 flex-1 break-all font-mono">{entry.host}</span><span className="text-muted-foreground">{entry.status || '—'}</span></div>
    <MessageView key={`request-${entry.id}`} message={entry.request} label="Request" /><MessageView key={`response-${entry.id}`} message={entry.response} label="Response" />
    <section className="border-t pt-4"><h3 className="font-semibold">Parameters</h3>{params.length ? <dl className="mt-2 divide-y text-xs">{params.map(([name, value], i) => <div key={i} className="grid gap-1 py-2 sm:grid-cols-[10rem_1fr]"><dt className="break-all font-medium">{name}</dt><dd className="break-all font-mono text-muted-foreground">{value}</dd></div>)}</dl> : <p className="mt-2 text-sm text-muted-foreground">No URL or form parameters. JSON and other payloads appear in the request body.</p>}</section>
    <EntryExtras entry={entry} beginner={beginner} />
    {entry.comment && <section className="border-t pt-4"><h3 className="font-semibold">Burp comment</h3><p className="mt-2 whitespace-pre-wrap break-all text-sm text-muted-foreground">{entry.comment}</p></section>}
  </div>;
}

function Guide() {
  return <div className="grid gap-8 py-5 lg:grid-cols-2"><section><h2 className="text-xl font-semibold">From Burp Suite to HTTP Inspector</h2><ol className="mt-5 space-y-5 text-sm leading-6">{[
    ['Record authorized traffic', 'Use Burp Suite’s Proxy HTTP history or Target site map for an application you own or have permission to test. Pktivo does not intercept browsers or run attacks.'],
    ['Save the selected items', 'Select the requests you want, open their context menu, and choose “Save items”. Save the XML export with requests and responses included. Base64-encoded messages are supported.'],
    ['Open the XML here', 'Choose Open XML. Filter by URL, host, method or status; select a row to inspect the request, response and parameters.'],
    ['Review in context', 'Review hints are observations, not vulnerability findings. Keep exported files private: they may contain passwords, session cookies and tokens.'],
  ].map(([title, text], index) => <li key={title} className="flex gap-3"><span className="grid size-7 shrink-0 place-items-center rounded-full border font-mono text-primary">{index + 1}</span><div><h3 className="font-medium">{title}</h3><p className="text-muted-foreground">{text}</p></div></li>)}</ol><p className="mt-5 text-xs text-muted-foreground">Supported: Burp HTTP item XML. Not supported: .burp project files, scanner issue reports, HAR, WebSockets, replay, or live interception. Binary bodies display as decoded text; compressed bodies are not decompressed.</p><a className="mt-3 inline-block text-sm text-primary underline" href="https://portswigger.net/burp/documentation/desktop/tools/target/site-map/workflow-tools" target="_blank" rel="noopener noreferrer">Burp Suite export documentation</a></section><section><h2 className="text-xl font-semibold">HTTP essentials</h2><dl className="mt-4 divide-y text-sm">{[
    ['Request / response', 'A request is what the browser asks; a response is what the server sends back.'],
    ['GET / POST', 'GET normally retrieves a resource. POST submits data; method alone does not tell you whether an action is safe.'],
    ['Status families', '2xx: success. 3xx: redirect. 4xx: request or access problem. 5xx: server problem.'],
    ['Headers / body', 'Headers carry metadata such as content type and cookies. The body holds JSON, HTML, forms or other content.'],
    ['Session cookies', 'Cookies can keep you signed in. Never share a real session cookie or paste it into an online service.'],
    ['For deeper review', 'Use Raw for the saved HTTP text, Parameters for URL and form inputs, and Review hints for a full-export overview. CSV exports only the currently filtered metadata, not message bodies.'],
  ].map(([term, meaning]) => <div key={term} className="py-3"><dt className="font-medium">{term}</dt><dd className="mt-1 leading-6 text-muted-foreground">{meaning}</dd></div>)}</dl></section></div>;
}

const TAB_LABELS: Record<string, string> = { traffic: 'Traffic', endpoints: 'Endpoints', stats: 'Statistics', hosts: 'Hosts', hints: 'Review hints', compare: 'Compare', decoder: 'Decoder', reference: 'Reference', guide: 'Export guide' };

function HttpMenu({ onGuide }: { onGuide: () => void }) {
  const [open, setOpen] = useState(false);
  const { theme, select } = useTheme();
  const close = () => setOpen(false);
  return <DropdownMenu open={open} onOpenChange={setOpen}>
    <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="size-8 shrink-0" aria-label="Menu" title="Menu: tools, learning, themes"><Menu className="size-4" /></Button></DropdownMenuTrigger>
    <DropdownMenuContent align="start" className="max-h-[calc(100dvh-6rem)] w-72 overflow-y-auto p-2" aria-label="Pktivo menu">
      <DropdownMenuLabel className="px-2 text-[11px] font-medium text-muted-foreground">Pktivo</DropdownMenuLabel>
      <DropdownMenuItem asChild className="gap-2"><Link to="/packet-analyzer" onClick={close}><Activity className="size-4" />Packet viewer (Wireshark files)</Link></DropdownMenuItem>
      <DropdownMenuItem asChild className="gap-2"><Link to="/scan-map" onClick={close}><Radar className="size-4" />Scan Map (Nmap files)</Link></DropdownMenuItem>
      <DropdownMenuItem className="gap-2" onSelect={() => { close(); onGuide(); }}><Webhook className="size-4" />Export from Burp Suite</DropdownMenuItem>
      <DropdownMenuItem asChild className="gap-2"><Link to="/learn" onClick={close}><BookOpen className="size-4" />Learn networking and subnetting</Link></DropdownMenuItem>
      <DropdownMenuItem asChild className="gap-2"><Link to="/glossary" onClick={close}><BookOpen className="size-4" />Networking glossary</Link></DropdownMenuItem>
      <DropdownMenuItem asChild className="gap-2"><Link to="/privacy" onClick={close}><CircleHelp className="size-4" />Privacy</Link></DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuLabel className="px-2 text-[11px] font-medium text-muted-foreground">Appearance · {resolveTheme(theme).name}</DropdownMenuLabel>
      <div className="px-1 pb-1"><ThemeGrid theme={theme} className="grid-cols-3 sm:grid-cols-2" onSelect={(id) => { select(id); close(); }} /></div>
    </DropdownMenuContent>
  </DropdownMenu>;
}

export function HttpInspector() {
  const [entries, setEntries] = useState<HttpEntry[]>([]);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState(1);
  const [query, setQuery] = useState('');
  const [method, setMethod] = useState('all');
  const [status, setStatus] = useState('all');
  const [beginner, setBeginner] = useState(true);
  const [tab, setTab] = useState('traffic');
  const [focusIds, setFocusIds] = useState<number[] | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const generation = useRef(0);
  const clear = () => { generation.current++; setEntries([]); setName(''); setQuery(''); setMethod('all'); setStatus('all'); setFocusIds(null); setError(''); setLoading(false); };
  useEffect(() => { const unbind = bindTabLifetime(window, clear); return () => { generation.current++; unbind(); }; }, []);
  const filtered = useMemo(() => filterHttpEntries(entries, query, method, status).filter(e => !focusIds || focusIds.includes(e.id)), [entries, query, method, status, focusIds]);
  const active = filtered.find(e => e.id === selected) ?? filtered[0];
  const hints = useMemo(() => [...observations(entries), ...extendedObservations(entries)], [entries]);
  const hosts = useMemo(() => [...new Set(entries.map(e => e.host))], [entries]);
  const open = async (file?: File) => {
    if (!file) return;
    const current = ++generation.current;
    setLoading(true); setError('');
    try {
      if (file.size > MAX_EXPORT_BYTES) throw new Error('This export is larger than 20 MB. Export a smaller selection from Burp Suite.');
      const xml = await file.text();
      if (generation.current !== current) return;
      const parsed = parseBurpXml(xml);
      setEntries(parsed); setName(file.name); setSelected(1); setQuery(''); setMethod('all'); setStatus('all'); setFocusIds(null); setTab('traffic');
    } catch (e) { if (generation.current === current) setError(e instanceof Error ? e.message : 'Could not read this export.'); }
    finally { if (generation.current === current) setLoading(false); }
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([httpCsv(filtered)], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = 'pktivo-http-metadata.csv'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <div className="min-h-screen bg-background text-foreground">
    <header className="border-b px-4 py-3 sm:px-6"><div className="mx-auto flex max-w-7xl min-w-0 items-center gap-2 text-xs text-muted-foreground">
      <Link to="/" className="mr-2 flex items-center gap-2 text-base font-semibold text-foreground" aria-label="Pktivo home"><span className="size-6"><PktivoLogo /></span>pktivo<span className="text-primary">.</span></Link>
      <HttpMenu onGuide={() => setTab('guide')} />
      <span className="hidden sm:inline">HTTP Inspector</span><ChevronRight className="hidden size-3 sm:inline" /><span className="truncate font-medium text-foreground">{TAB_LABELS[tab]}</span>
      <span className="ml-2 hidden items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] md:inline-flex"><ShieldCheck className="size-3" />On this device</span>
    </div></header>
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="text-sm text-primary"><span className="inline-flex items-center gap-2"><Webhook className="size-4" />Burp Suite exports, explained</span></div><h1 className="mt-2 text-2xl font-semibold sm:text-3xl">HTTP Inspector for Burp Suite</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">Read saved HTTP requests and responses, explore parameters, and review security clues. Start with plain-language explanations or switch to a focused expert view.</p>
      <div className="mt-4 flex flex-wrap items-center gap-2 rounded-md border bg-muted/40 px-3 py-2 text-xs text-muted-foreground"><ShieldCheck className="size-4 shrink-0 text-primary" /><p className="min-w-0 flex-1">Local, not uploaded. Exports stay in this tab’s memory and disappear when you close or leave it. Clipboard copies and downloads are yours to protect.</p><GitHubLink label="View code" iconSize={14} /></div>
      <div className="mt-5 flex flex-wrap items-center gap-2"><Button onClick={() => input.current?.click()} disabled={loading}><FileUp />{loading ? 'Reading…' : 'Open XML'}</Button><Button variant="outline" onClick={() => { generation.current++; setLoading(false); setEntries(parseBurpXml(demoHttpXml)); setName('Synthetic example'); setError(''); setSelected(1); setQuery(''); setMethod('all'); setStatus('all'); setFocusIds(null); setTab('traffic'); }}>Try example</Button><div className="ml-auto flex rounded-md border p-1" role="group" aria-label="Experience level"><Button size="sm" variant={beginner ? 'secondary' : 'ghost'} aria-pressed={beginner} onClick={() => setBeginner(true)}>Guided</Button><Button size="sm" variant={!beginner ? 'secondary' : 'ghost'} aria-pressed={!beginner} onClick={() => setBeginner(false)}>Expert</Button></div><input ref={input} type="file" accept=".xml,application/xml,text/xml" className="hidden" aria-label="Open Burp Suite XML export" onChange={e => { void open(e.target.files?.[0]); e.target.value = ''; }} /></div>
      {error && <p role="alert" data-private className="mt-3 break-words text-sm text-destructive">{error}</p>}
      <Tabs value={tab} onValueChange={setTab} className="mt-5"><TabsList className="flex h-auto flex-wrap justify-start"><TabsTrigger value="traffic"><List className="size-4" />Traffic</TabsTrigger><TabsTrigger value="hosts"><Globe className="size-4" />Hosts</TabsTrigger><TabsTrigger value="endpoints"><Route className="size-4" />Endpoints</TabsTrigger><TabsTrigger value="stats"><BarChart3 className="size-4" />Statistics</TabsTrigger><TabsTrigger value="hints"><TriangleAlert className="size-4" />Review hints</TabsTrigger><TabsTrigger value="compare"><GitCompare className="size-4" />Compare</TabsTrigger><TabsTrigger value="decoder"><Binary className="size-4" />Decoder</TabsTrigger><TabsTrigger value="reference"><Library className="size-4" />Reference</TabsTrigger><TabsTrigger value="guide"><BookOpen className="size-4" />Export guide</TabsTrigger></TabsList>
        <div data-private data-recording="off" className="ph-no-capture rr-block">
          {entries.length > 0 && !['guide', 'decoder', 'reference'].includes(tab) && <div className="mt-4 flex flex-wrap items-center gap-3 border-y py-3 text-xs"><span className="min-w-0 flex-1 break-all font-medium">{name}</span><span>{entries.length} requests</span><span>{hosts.length} hosts</span><Button variant="ghost" size="icon" title="Clear opened export" aria-label="Clear opened export" onClick={clear}><X /></Button></div>}
          <TabsContent value="traffic">
            {!entries.length ? <section className="py-12 text-center"><div className="mx-auto flex max-w-sm items-center justify-center gap-6 text-primary"><Webhook className="size-10" /><ArrowRight className="size-6" /><Code className="size-10" /></div><h2 className="mt-5 text-xl font-semibold">Open a saved HTTP conversation</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">Choose a Burp Suite “Save items” XML export, or explore the synthetic example. Up to 20 MB and 10,000 items.</p><Button variant="link" className="mt-2" onClick={() => setTab('guide')}>How to export from Burp Suite<ArrowRight /></Button></section> : <>
              <div className="my-4 flex flex-wrap gap-2"><div className="relative min-w-0 flex-1 basis-56"><Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" /><Input className="pl-9" placeholder="Search host, path, status, comment…" aria-label="Search HTTP traffic" value={query} onChange={e => setQuery(e.target.value)} /></div><Choice label="HTTP method" value={method} onChange={setMethod} options={[[ 'all', 'All methods'], ...[...new Set(entries.map(e => e.method))].sort().map(m => [m, m] as [string, string])]} /><Choice label="Response status" value={status} onChange={setStatus} options={[[ 'all', 'All statuses'], ['2', '2xx · Success'], ['3', '3xx · Redirect'], ['4', '4xx · Client error'], ['5', '5xx · Server error'], ['missing', 'No response']]} /><Button variant="outline" size="icon" disabled={!filtered.length} title="Download filtered metadata CSV (may contain sensitive URLs)" aria-label="Download filtered metadata CSV" onClick={download}><Download /></Button></div>
              {focusIds && <div className="mb-3 flex items-center gap-2 text-xs">Review hint focus active<Button variant="ghost" size="sm" onClick={() => setFocusIds(null)}>Clear focus<X /></Button></div>}
              <p className="mb-2 text-xs text-muted-foreground">{filtered.length} of {entries.length} requests{filtered.length > 500 ? ' · First 500 displayed; narrow the search to see others.' : ''}</p>
              <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"><div className="min-w-0"><div className="max-h-[38rem] overflow-auto rounded-md border"><table className="w-full text-left text-xs"><thead className="sticky top-0 bg-muted text-muted-foreground"><tr><th className="px-3 py-3">#</th><th className="px-2 py-3">Method</th><th className="px-2 py-3">Host / path</th><th className="px-3 py-3">Status</th></tr></thead><tbody>{filtered.slice(0, 500).map(e => <tr key={e.id} className={`border-t ${active?.id === e.id ? 'bg-primary/10' : ''}`}><td className="px-3 py-2 font-mono text-muted-foreground">{e.id}</td><td className="px-2 py-2 font-mono text-primary">{e.method}</td><td className="max-w-48 px-2 py-2"><Button variant="ghost" className="h-auto w-full min-w-0 flex-col items-start gap-1 whitespace-normal p-0 text-left text-xs" aria-label={`Inspect request ${e.id}`} aria-pressed={active?.id === e.id} onClick={() => setSelected(e.id)}><span className="break-all font-medium">{e.host}</span><span className="break-all text-muted-foreground">{e.path}</span></Button></td><td className={`px-3 py-2 font-mono ${e.status >= 500 ? 'text-destructive' : ''}`}>{e.status || '—'}</td></tr>)}</tbody></table>{!filtered.length && <p className="p-6 text-sm text-muted-foreground">No requests match these filters.</p>}</div></div><div className="min-w-0">{active ? <EntryDetail key={active.id} entry={active} beginner={beginner} /> : <p className="py-5 text-sm text-muted-foreground">Clear filters to inspect a request.</p>}</div></div>
            </>}
          </TabsContent>
          <TabsContent value="endpoints"><EndpointsPanel entries={entries} beginner={beginner} onFocus={ids => { setFocusIds(ids); setQuery(''); setMethod('all'); setStatus('all'); setSelected(ids[0] ?? 1); setTab('traffic'); }} /></TabsContent><TabsContent value="stats"><StatsPanel entries={entries} onInspect={id => { setFocusIds(null); setQuery(''); setMethod('all'); setStatus('all'); setSelected(id); setTab('traffic'); }} /></TabsContent><TabsContent value="compare"><ComparePanel key={name} entries={entries} /></TabsContent><TabsContent value="decoder"><DecoderPanel /></TabsContent><TabsContent value="reference"><ReferencePanel /></TabsContent><TabsContent value="hosts"><h2 className="mt-5 text-xl font-semibold">Hosts in this export</h2><div className="mt-4 divide-y">{hosts.map(host => <div key={host} className="flex flex-wrap items-center justify-between gap-3 py-4"><div className="min-w-0"><p className="break-all font-mono text-sm">{host}</p><p className="mt-1 text-xs text-muted-foreground">{entries.filter(e => e.host === host).length} requests · {[...new Set(entries.filter(e => e.host === host).map(e => e.method))].join(', ')}</p></div><Button variant="outline" size="sm" onClick={() => { setQuery(host); setFocusIds(entries.filter(e => e.host === host).map(e => e.id)); setMethod('all'); setStatus('all'); setTab('traffic'); }}>Inspect<ArrowRight /></Button></div>)}</div>{!entries.length && <p className="mt-3 text-sm text-muted-foreground">Open an export or try the example to see hosts.</p>}</TabsContent>
          <TabsContent value="hints"><h2 className="mt-5 text-xl font-semibold">Review hints</h2><p className="mt-2 text-sm text-muted-foreground">Full-export checks, independent of traffic filters. These clues are not a security audit or confirmed vulnerabilities.</p><div className="mt-4 divide-y">{hints.map(h => <div key={h.title} className="py-5"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">{h.title}{'severity' in h && <span className="ml-2 rounded border px-1.5 py-0.5 text-xs font-normal uppercase text-muted-foreground">{String(h.severity)}</span>}</h3><Button variant="outline" size="sm" onClick={() => { setFocusIds(h.ids); setQuery(''); setMethod('all'); setStatus('all'); setTab('traffic'); }}>Review {h.ids.length} requests<ArrowRight /></Button></div><p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{h.detail}</p></div>)}</div>{!hints.length && <p className="mt-4 text-sm text-muted-foreground">{entries.length ? 'None of these limited checks matched. This does not mean the application is secure.' : 'Open an export or try the example to see review hints.'}</p>}</TabsContent>
        </div>
        <TabsContent value="guide"><Guide /></TabsContent>
      </Tabs>
      <footer className="mt-10 space-y-3 border-t pb-12 pt-5 text-xs leading-5 text-muted-foreground"><p role="note" className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-foreground"><TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" />Only intercept, record or test applications and networks you own or have explicit permission to assess.</p><p>Burp Suite is a separate product by PortSwigger, not part of Pktivo. Pktivo is not affiliated with or endorsed by PortSwigger. Trademarks belong to their owners.</p><p>Built by AI. Double-check important results. <Link to="/privacy" className="underline">Privacy</Link></p></footer>
    </main>
  </div>;
}