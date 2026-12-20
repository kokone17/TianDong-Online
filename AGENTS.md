# TianDong Online (网上田东) — Project Rules

## Git & GitHub Sync
- After completing and verifying any meaningful change in this project (run `npm run typecheck` and `npm run build` as applicable), automatically:
  1. Stage the intended files (never commit `node_modules/`, `dist/`, secrets, or temporary logs).
  2. Create a clear Conventional Commit (`feat:`, `fix:`, `chore:`, `docs:`, etc.).
  3. Push to `origin/main` (`https://github.com/kokone17/TianDong-Online`).
  4. Report the commit hash and brief summary in the final response.

## Minimal Project-Local Skills
- Keep installed skills lean and scoped strictly to this project (`.agents/skills/` via `-p`).
- Do **not** install skills globally (`-g`) unless the user explicitly asks.
