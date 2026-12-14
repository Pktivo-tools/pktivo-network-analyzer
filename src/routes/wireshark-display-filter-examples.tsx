import { createFileRoute, Link } from '@tanstack/react-router';
import { Activity, ArrowRight, BookOpen, Filter, Lightbulb } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PktivoLogo } from '@/components/pktivo-logo';
import { ThirdPartyNotice } from '@/components/third-party-notice';
import { FILTER_GROUPS } from '@/lib/learn/filter-examples';

const url = 'https://pktivo.com/wireshark-display-filter-examples';
const title = 'Wireshark display filter examples with explanations — Pktivo';
const description = 'Practical Wireshark display filter examples for IP addresses, ports, TCP flags, DNS, HTTP, TLS and frame size, each explained in plain language.';
export const Route = createFileRoute('/wireshark-display-filter-examples')({
  staticData: { sitemap: true },
  head: () => ({
    meta: [{ title }, { name: 'description', content: description }, { property: 'og:title', content: 'Wireshark display filter examples, explained — Pktivo' }, { property: 'og:description', content: 'Copy-ready display filters for addresses, ports, TCP problems, DNS, web and TLS traffic, with notes on common mistakes.' }, { property: 'og:type', content: 'article' }, { property: 'og:url', content: url }, { name: 'twitter:card', content: 'summary' }],
    links: [{ rel: 'canonical', href: url }],
  }),
  component: FilterExamplesPage,
});

function FilterExamplesPage() {
  return <div className="min-h-screen bg-background text-foreground">
    <header className="border-b"><div className="mx-auto flex max-w-5xl items-center px-4 py-4 sm:px-8"><Link to="/" className="flex items-center gap-2 font-semibold"><PktivoLogo className="size-7 text-primary" />pktivo.</Link></div></header>
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-8">
      <div className="flex items-center gap-2 text-sm font-medium text-primary"><Filter className="size-4" />Filter guide</div>
      <h1 className="mt-4 max-w-3xl text-3xl font-semibold sm:text-4xl">Wireshark display filter examples</h1>
      <p className="mt-4 max-w-2xl text-lg leading-8 text-muted-foreground">Display filters hide packets you do not need from a capture you already have. Type one into Wireshark’s display-filter bar, or into the Packets view of Pktivo’s Packet Viewer. Every example below also works in Pktivo.</p>
      <div className="mt-6 flex flex-wrap gap-3"><Button asChild><Link to="/packet-analyzer"><Activity />Try them in Packet Viewer<ArrowRight /></Link></Button><Button asChild variant="outline"><Link to="/how-to-read-wireshark-capture"><BookOpen />How to read a capture</Link></Button></div>
      <nav aria-label="On this page" className="mt-8 flex flex-wrap gap-2">{FILTER_GROUPS.map(g => <a key={g.id} href={`#${g.id}`} className="rounded-full border px-3 py-1 text-sm hover:bg-muted">{g.title}</a>)}</nav>
      <section className="mt-10 border-t pt-8"><h2 className="text-2xl font-semibold">How the syntax works</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 leading-7 text-muted-foreground"><li>A filter is a field, a comparison and a value: <code className="text-sm text-primary">tcp.port == 443</code>.</li><li>Combine with <code className="text-sm">and</code>, <code className="text-sm">or</code> and <code className="text-sm">not</code>; group with brackets.</li><li>Comparisons: <code className="text-sm">==</code>, <code className="text-sm">!=</code>, <code className="text-sm">&gt;</code>, <code className="text-sm">&lt;</code>, <code className="text-sm">&gt;=</code>, <code className="text-sm">&lt;=</code>, plus <code className="text-sm">contains</code> for text.</li><li>Display filters are not capture filters. Capture filters (such as <code className="text-sm">host 192.168.1.10</code>) decide what gets recorded and use different syntax.</li></ul>
      </section>
      {FILTER_GROUPS.map(g => <section key={g.id} id={g.id} className="mt-10 scroll-mt-6 border-t pt-8"><h2 className="text-2xl font-semibold">{g.title}</h2><p className="mt-3 leading-7 text-muted-foreground">{g.intro}</p>
        <dl className="mt-4 divide-y">{g.examples.map(e => <div key={e.filter} className="py-4"><dt><code className="break-all text-sm text-primary">{e.filter}</code></dt><dd className="mt-1 text-sm leading-6 text-muted-foreground">{e.meaning}{e.tip && <span className="mt-1 flex gap-1.5"><Lightbulb className="mt-1 size-3.5 shrink-0 text-primary" />{e.tip}</span>}</dd></div>)}</dl>
      </section>)}
      <section className="mt-10 border-t pt-8"><h2 className="text-2xl font-semibold">If a filter does not work</h2><p className="mt-3 leading-7 text-muted-foreground">A red filter bar means a typing mistake: check field names, quotes around text and the double equals sign. A green bar with no results means nothing in the capture matches — clear the filter and check the address or port you used. Filters never delete packets; clearing them shows everything again.</p></section>
      <ThirdPartyNotice tools={['wireshark']} className="mt-10" />
    </main>
  </div>;
}
