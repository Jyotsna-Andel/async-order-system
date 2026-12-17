---
name: write-adr
description: Write an Architecture Decision Record in docs/adr when making a significant or hard-to-reverse decision (new library/technology, message topology, delivery guarantees, data ownership, or deviating from an existing ADR).
---

# Write an ADR

1. Read `docs/adr/README.md` to find the next number and check that no existing ADR already covers the decision.
   If one does and the decision changes it, this new ADR **supersedes** it.
2. Copy `docs/adr/0000-template.md` to `docs/adr/NNNN-kebab-case-title.md` (4-digit number).
3. Fill every section:
   - **Context**: the problem and forces, with no solution yet. Name the concrete failure or cost involved.
   - **Decision**: concrete rules others must follow (table names, headers, limits), not vague intent.
   - **Alternatives**: at least two real options with honest pros and cons.
   - **Consequences**: positive, negative and follow-ups.
4. Status: `Proposed` if the human hasn't agreed yet, `Accepted` once they have.
5. If superseding: set the old ADR's status to `Superseded by NNNN` (the only edit allowed to an accepted ADR).
6. Add a row to the index table in `docs/adr/README.md`.
7. Link the ADR from the code or docs it governs (CLAUDE.md invariants, architecture docs) where relevant.
8. Summarise the decision and its main trade-off to the user in 2–3 sentences.
