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

## NWP architecture

- Keep domain types and calculations in `src/features/workspace/models.ts`, with browser persistence and demo authentication behind replaceable service adapters; this avoids coupling the UI to future backend choices.
- The root workspace provider owns cross-page state and the shell hides private demo screens until a demo session exists; frontend gating is an interaction prototype, not a security boundary.
- Keep vault items metadata-only and credentials dummy-only until encrypted authenticated storage is integrated; masking must never be presented as encryption.
- Content pages are top-level TanStack routes with leaf metadata; the project detail route is un-nested to avoid rendering the project list around the workspace.
- Preserve legacy `/backend` modules and storage but redirect their URLs into `/admin`; this keeps prior work without exposing a third access area.
- Keep the owner prototype in `src/features/owner` with replaceable browser-only adapters, its own session/profile and a route-level demo gate; production authorization must replace these checks with server-validated ownership.
- Scope CRM persistence by regular-user ID while retaining the original workspace key for the original demo user; this isolates new demo workspaces without resetting existing data.
- Demo password invitations are expiring single-use hashed-token previews and never sent emails; future account creation, recovery, approval and access controls must run through authenticated server operations.
- Admin template application copies defaults into new tasks, and target defaults are copied only on explicit per-project action; global edits must not mutate existing project commitments.
- Admin upload previews use temporary object URLs while only file metadata persists, and application theme selection follows the current surface; this preserves clear demo storage limits and independent appearance preferences.
