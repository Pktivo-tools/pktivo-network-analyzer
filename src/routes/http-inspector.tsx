import { createFileRoute } from '@tanstack/react-router';
import { HttpInspector } from '@/components/http-inspector';

const HEADING = 'Pktivo HTTP Inspector for Burp Suite XML exports';
const INTRO = 'Open a Burp Suite “Save items” XML export and read the saved HTTP requests and responses in your browser. Inspect headers, bodies, parameters and hosts, and review security clues with plain-language explanations.';

export const Route = createFileRoute('/http-inspector')({
  staticData: { sitemap: true },
  head: () => ({ meta: [
    { title: 'Private Burp Suite XML reader & HTTP Inspector — Pktivo' },
    { name: 'description', content: 'Inspect Burp Suite HTTP item XML exports privately in your browser. Explore requests, responses, headers and parameters with guided explanations and expert views.' },
    { property: 'og:title', content: 'HTTP Inspector — Private Burp Suite export reader by Pktivo' },
    { property: 'og:description', content: 'Read saved Burp Suite requests and responses without uploading files. Filter HTTP traffic, explore hosts and parameters, and review security clues with beginner-friendly explanations.' },
    { property: 'og:url', content: 'https://pktivo.com/http-inspector' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: HttpInspectorPage,
});

export function HttpInspectorPage() {
  return <HttpInspector heading={HEADING} intro={INTRO} />;
}
