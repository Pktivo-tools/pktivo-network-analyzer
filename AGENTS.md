<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Pktivo architecture
- Keep Open Graph titles and descriptions on public leaf routes only, so shared root metadata cannot introduce generic previews.
- Persist only validated Learn completion IDs in device-local storage after hydration, independently of capture state, so learning works offline without storing packet data.
- Keep capture analysis in browser-safe `src/lib/netlens` modules so saved captures remain local and work offline.
- Keep appearance presets in global semantic CSS tokens and apply the validated saved theme after hydration; store only the appearance preference locally so themes survive reopening without storing capture data.
- Derive the homepage featured-tool gradients from the active theme's semantic tokens in `src/styles.css` instead of hardcoded colors, so the highlight stays readable in every appearance preset.
- Keep warning detection as pure full-capture heuristics separate from display filters so beginner explanations remain consistent.
- Capture files/results must stay in tab memory with no persistence or outbound reporting; clear on pagehide to prevent back/forward cache restoration and mark capture views/portals private for recorder defense in depth.
- Keep Pktivo browser-only: Wireshark records traffic externally and the web workspace inspects saved files; no native capture bridge or desktop packaging is needed.
- Derive sitemap URLs from explicit route inclusion decisions so public pages stay discoverable without listing private capture data; omit lastmod without authoritative page timestamps.
- Keep capture-reading guides and networking glossaries in public static routes with illustrative examples independent of capture state, so educational pages cannot expose private traffic.
- Keep subnet calculations, scenario banks and exam grading in browser-safe learning modules; save only validated reading completion IDs, while practice and exam attempts remain in visit memory.
- Compute comparison summaries from independent full captures and label observed timing pairs explicitly; comparison files stay in component memory and are cleared on pagehide.
- Keep Nmap XML parsing, scan diffing and Nmap reference data in browser-safe `src/lib/scan` modules; scan files stay in tab memory and clear on pagehide like captures.
- Keep HTTP export parsing and observations in browser-safe `src/lib/http-inspector` modules; reject external XML definitions, render saved messages only as text, and invalidate pending reads on pagehide or unmount so private exports never persist or trigger network requests.
- Keep HTTP Inspector statistics, endpoint grouping, extra review hints, diffing and decoding in browser-safe `src/lib/http-inspector/analysis.ts`; decoder input is never stored so pasted tokens stay private.
