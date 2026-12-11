## Summary
<!-- Briefly describe what changed and why -->

## Consistency & Wiki Checklist
- [ ] Read [`AGENTS.md`](../AGENTS.md) and relevant [`docs/wiki/`](../docs/wiki/INDEX.md) docs before editing
- [ ] Followed [`docs/wiki/ui-design-rules.md`](../docs/wiki/ui-design-rules.md) (no neon/arbitrary card colors, clean contrast, 8px spacing)
- [ ] Updated `docs/wiki/*.md` if architecture, data models, UI tokens, or cloud workflows changed

## Verification
- [ ] `npm run check` passes (`tsc --noEmit`, `next lint`, `vitest run`)
- [ ] `node scripts/check-hosting-build.mjs` passes
- [ ] Verified on Vercel Preview URL before merging into `main`
