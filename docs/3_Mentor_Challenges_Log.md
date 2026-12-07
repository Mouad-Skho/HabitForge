# HabitForge – Mentor Challenges Log

This file is the running ledger of **Mentor Challenges** for the HabitForge project.
It implements the "Mentor Challenge" rule from `1_PROJECT_INSTRUCTIONS.md`:

> give me a decision/scenario, let me choose and justify, then confirm or challenge my reasoning.

Legend: **[Open]** = awaiting my decision · **[Decided]** = I chose and it was confirmed · **[Challenged]** = my reasoning was corrected/rejected.

---

## Format of a Mentor Challenge

Each challenge records:

| Field | Meaning |
|---|---|
| **ID** | Sequential identifier (MC-01, MC-02, …) |
| **Topic** | The area under decision |
| **Scenario / Question** | The decision or scenario presented |
| **Options** | The possible choices |
| **My Choice** | What I selected |
| **My Justification** | Why I chose it |
| **Mentor Verdict** | Confirm / Challenge + reasoning |
| **Status** | [Open] · [Decided] · [Challenged] |
| **Date** | When it was raised |

---

## Ledger

### MC-01 — Entry Page Type
- **Topic:** Frontend – first page
- **Scenario / Question:** What is the official entry page for HabitForge?
- **Options:** (A) Public marketing Landing page · (B) Auth (Login/Register) · (C) Onboarding Wizard
- **My Choice:** (A) Public marketing Landing page, implemented as `LandingPage.tsx` on route `/`.
- **My Justification:** A public page explains the product before login and matches the confirmed entry point; the component is named `LandingPage` (page-type convention) and kept static at early phases.
- **Mentor Verdict:** Confirmed — naming kept as `LandingPage` (not `Welcome`) to preserve the "public, pre-auth" meaning and match the `*Page` convention.
- **Status:** [Decided]
- **Date:** 2026-12-06

### MC-02 — Wizard vs Pages Order
- **Topic:** Build order – Onboarding
- **Scenario / Question:** Should I start with the Wizard, or build some pages first?
- **Options:** (A) Start with the Wizard · (B) Build Auth + Habit pages first, Wizard last
- **My Choice:** _Pending_
- **My Justification:** _Pending_
- **Mentor Verdict:** _Pending_ — note: the Wizard wraps Habit creation + AI Starter Action, so it sits **last** in the dependency chain.
- **Status:** [Open]
- **Date:** 2026-12-06

### MC-03 — Phase 0 vs Phase 1 Order
- **Topic:** Frontend skeleton vs Backend Auth
- **Scenario / Question:** Do I build the Router/Layout first, then Auth beneath it, or build the Auth backend first then mount the UI?
- **Options:** (A) Router/Layout first · (B) Auth backend first
- **My Choice:** _Pending_
- **My Justification:** _Pending_
- **Mentor Verdict:** _Pending_
- **Status:** [Open]
- **Date:** 2026-12-06

---

## Rules for this log
- One challenge is raised and decided at a time (per the "one main question" rule).
- A decision only becomes `Confirmed` in `2_HABITFORGE_PROJECT_CONTEXT.md` after my explicit choice — record the conflict there if any.
- Never invent requirements here; label anything not in the brief as **Assumption** or **Recommendation**.