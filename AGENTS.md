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
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Shared brand and service copy lives in src/lib/site.ts; header/footer in src/components/SiteChrome.tsx rendered by __root.tsx. Why: one source for site content.
- Public support email is defined by CONTACT_EMAIL in src/lib/site.ts and reused by contact links. Why: keep public contact details consistent without changing account identities.
- Shipment validation lives in src/lib/shipments.ts and Cloud calls in shipments.functions.ts; admin writes verify user_roles and RLS, and public lookup uses an exact-number RPC with safe fields only. Why: prevent unauthorized changes and shipment enumeration.
- Generate new shipment codes with 16 cryptographically random bytes encoded losslessly; enforce the new format in shipmentInput and keep the generated field read-only. Why: six-digit serials are guessable public access codes.
- Private routes use the client-only _authenticated.tsx layout and server auth middleware; profiles never hold roles. Why: avoid SSR sign-in loops and privilege escalation.

- Sitemap URLs derive from required staticData.sitemap decisions on routes via src/lib/sitemap.ts; exclude private subtrees and omit non-authoritative lastmod. Why: public discovery stays current without exposing private pages.
- PageLoading lives in the root shell and follows hydration/router loading state without a forced delay. Why: one branded loading screen covers initial openings and navigation without slowing ready pages.
- Tracking event notes are admin-only; both track_shipment and publicShipment omit their content. Why: free-text notes can contain sender and receiver contact details.
- Signup must never create administrator roles; preserve explicitly provisioned user_roles and the single-admin constraint. Why: public registration cannot authorize privileged access.
- TawkChat injects the supplied embed once after hydration on public pages, shutting down on private/auth pages without setting visitor identity. Why: live chat must not collect administrator profile or workspace data.
