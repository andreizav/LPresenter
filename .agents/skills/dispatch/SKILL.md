---
name: dispatch
description: Plan and route a LPresenter task using GitHub (andreizav/LPresenter) as Source of Truth and Google Drive (projects/lpresenter) as optional lightweight NEXT_TASK relay, outputting a terse current-step Routing Card.
---

# Dispatch (LPresenter)

1. Read `HANDOFF.md` and check queue (`gh issue list --repo andreizav/LPresenter --label ready --state open`; in Drive mode also `scripts/drive-relay.sh queue`).
2. Output **only** the current step:
   - **Режим:** Последовательно (or Параллельно only if non-overlapping).
   - **Куда и какой моделью:** `Antigravity` / `Claude Code` + exact model + `Low`/`Medium`/`High`.
   - **Готовый промпт:** concise copy-paste prompt scoped to 1 module/slice.
