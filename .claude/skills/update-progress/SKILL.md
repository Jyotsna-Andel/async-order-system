---
name: update-progress
description: Update docs/PROGRESS.md at the end of a slice, phase or session, covering current state, phase checklist, open decisions and a session log entry.
---

# Update progress

Edit `docs/PROGRESS.md`:

1. **Current state** line: phase, status, next step.
2. **Phase overview** table: update the status emoji (⬜ not started, ⏳ in progress, ✅ done, ⚠️ blocked).
3. **Phase section**: tick completed checklist items; add new items discovered during work.
   Only tick items that were actually verified (tests or command output). Unverified work stays unticked with a note.
4. **Open decisions**: remove ones resolved (link the ADR), add new ones found.
5. **Session log**: append one row `| YYYY-MM-DD | <what changed, in one line> |` using today's absolute date.
6. If a blocker exists, state it at the top under Current state with what's needed to unblock.

Keep it short. PROGRESS.md is a dashboard, not a diary. Details belong in ADRs, docs and commit messages.
