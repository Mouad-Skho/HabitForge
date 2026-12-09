
# Contribution Guidelines

## Branch Naming
- feature/: New features
- fix/: Bug fixes
- refactor/: Code improvements
- docs/: Documentation

## Commit Convention
- feat: New feature
- fix: Bug fix
- refactor: Code refactoring
- test: Add or update tests
- docs: Documentation changes

## Pull Request Rules
1. Never push directly to main.
2. Every feature must use a separate branch.
3. Every change must be submitted through a Pull Request.
4. CI checks must pass before merging.
5. At least one approval is required.
6. Resolve review comments before merging.
7. Keep Pull Requests small and focused.

## Branching Strategy & Shared-Branch Protection
- `main` = production, `stage` = shared integration branch. **Both are protected: no direct pushes, merge only via PR (CI green + ≥1 approval); force-push disabled.**
- Branch every task from the latest `stage`: `feature/<task-id>-<slug>` (e.g. `feature/c5.1-habit-crud`).
- Keep branches short-lived; rebase before opening the PR: `git fetch origin && git rebase origin/stage`.
- Set `git config pull.rebase true` to keep shared history linear.

## Protecting Teammates' Work (incl. AI-generated commits)
- Review `git status` and `git diff --staged` **before** every commit; never commit files you did not intend to touch.
- One writer per file at a time — coordinate via task ownership in `docs/4_ROADMAP.md`.
- Add `CODEOWNERS` for shared/hot files so their owner must approve changes.
- If `stage` was force-updated or work was overwritten: stop, use `git reflog` to recover, and re-apply via a new PR — never reset shared history.

## Code Quality
- Follow the existing project architecture.
- Never commit .env files or secrets.
- Add tests for important changes.
- Update documentation when necessary.
