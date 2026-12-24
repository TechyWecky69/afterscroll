# Afterscroll project rules

- Apply the global website checklist at `~/.config/opencode/rules/security.md` when available. Use [DESIGN.md](DESIGN.md) for UI changes.
- Keep Instagram archives and processing in the browser. Never bundle exports, serve the reference `data/` directory, or add uploads, analytics, or third-party scripts without an explicit change in scope.
- Persist only the derived recap needed for reopening. Never store ZIPs, raw records, account names, or credentials. Keep the session-only option, deletion control, and Terms accurate as storage behavior changes.
- Treat ZIP contents and saved browser state as untrusted. Keep processing bounded, render parsed values as text, and use synthetic fixtures for security tests.
- Check the production build as well as development. Deploy only `dist/`; verify host-specific HTTPS and response headers on an authorized deployment.
