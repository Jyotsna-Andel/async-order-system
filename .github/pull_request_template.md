## What

<!-- One or two sentences: what changes -->

## Why

<!-- Which goal / failure mode / phase item this serves -->

## How verified

<!-- Commands run and their result, tests added, manual checks -->

## Checklist (Definition of Done — docs/ENGAGEMENT.md)

- [ ] `pnpm typecheck` and `pnpm test` pass
- [ ] Reliability invariants respected (outbox, inbox, manual ack, guarded transitions, no cross-DB access)
- [ ] Contracts updated (`@aos/contracts` + `docs/contracts`) if messages changed
- [ ] Event-flow / failure-mode docs updated if the flow changed
- [ ] ADR added/updated if a significant decision was made
- [ ] `docs/PROGRESS.md` updated
- [ ] `.env.example` updated for new config; no secrets committed
