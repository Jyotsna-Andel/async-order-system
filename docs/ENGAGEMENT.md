# Engagement Agreement — How We Work (Human + AI)

This is the working contract between the project owner and AI coding agents
(Claude Code or others). Agents must follow it; humans may change it.

## 1. Roles

| Role                     | Who           | Responsibilities                                                                  |
| ------------------------ | ------------- | --------------------------------------------------------------------------------- |
| Product owner / reviewer | Human (Tanvi) | Chooses scope, approves phase starts and ADRs, reviews PRs, merges                |
| Implementer / explainer  | AI agent      | Plans, implements in small slices, verifies, documents, **explains what and why** |

## 2. Working loop (per phase)

1. **Kickoff** — agent reads `PROGRESS.md`, relevant ADRs and contracts; proposes the slice plan; human confirms.
2. **Build in slices** — each slice is small, compiles, and has tests where it has logic.
3. **Verify** — run `pnpm typecheck`, `pnpm test`, and anything the slice needs (infra up, manual curl). Report real output — never claim a check that was not run.
4. **Document** — update contracts, diagrams, ADRs, runbooks affected by the slice.
5. **Log** — update `docs/PROGRESS.md` (use the `update-progress` skill).
6. **Explain** — end with a short summary: what changed, why, how it was verified, what is next.

## 3. Definition of Done (every slice)

- [ ] Code compiles (`pnpm typecheck`) and tests pass (`pnpm test`)
- [ ] Reliability invariants in `CLAUDE.md` respected (outbox, inbox, manual ack, no cross-DB access)
- [ ] New/changed messages have a versioned schema in `@aos/contracts` + entry in `docs/contracts`
- [ ] Event-flow / failure-mode docs updated if the flow changed
- [ ] ADR written if a significant decision was made (see below)
- [ ] `docs/PROGRESS.md` updated
- [ ] No secrets committed; `.env.example` updated for new config

## 4. When an ADR is required

Write one (skill: `write-adr`) when a decision is **hard to reverse** or **others would ask "why?"**:
new technology/library, message topology change, delivery-guarantee change, data ownership change,
or deviating from an existing ADR. Superseding an ADR = new ADR + mark the old one `Superseded`.

## 5. When the agent must stop and ask

- Starting a new phase, or expanding scope beyond the agreed slice
- Any change that contradicts an `Accepted` ADR
- Destructive operations: dropping data/volumes, force-push, rewriting history, deleting files it did not create
- Adding a paid service or external network dependency
- Committing, pushing, or opening PRs (unless asked in that session)

## 6. Git conventions

- Branch per phase/slice: `phase-1/order-api`, `fix/outbox-relay-lock`
- [Conventional Commits](https://www.conventionalcommits.org/): `feat(order): ...`, `fix(payment): ...`, `docs(adr): ...`
- PRs use `.github/pull_request_template.md`; `main` stays green.

## 7. Explanation standard

This is a learning-oriented project. Every non-trivial piece of code or design must be
explainable as: **what it does → which failure it protects against → what would break without it.**
Prefer comments that state _why_, not _what_.
