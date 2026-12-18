# Repository instructions

Use the current production application as the baseline. Keep existing functional APIs, account protocols, editing, file round trips and privacy boundaries intact. The active frontend is `ui-rebuild/`; do not restore retired interfaces or historical experiments.

Follow [PROJECT_PROMPT.md](PROJECT_PROMPT.md). Describe implemented compatibility subsets accurately. Catalogued menus, disabled settings, test fixtures and static examples are not working features or evidence of full WPS parity. AI work and additional standalone Tools development remain paused unless the owner explicitly resumes them.

## Working rules

- Audit source and affected tests before changing behavior. Keep changes focused and reviewable.
- Preserve empty fresh workspaces, account isolation, encrypted persistence, fail-closed access and stale-action guards. Never auto-import Guest or legacy records into a member account.
- Keep secrets server-side. Do not add public test hooks or production sample seeding. Feature tests opt into synthetic fixtures; privacy tests start empty.
- Run relevant checks and the required release gates. Never skip checks, forge statuses or claim unperformed verification.
- Coordinate builds and browser tests to avoid competing processes. The primary integrator owns shared integration and publication; delegated work uses isolated branches.
- Use GitHub Free only. Do not add paid services/runners, payment methods, spending increases or charges. The owner's explicit repository privacy request supersedes older visibility-preservation instructions; do not expose private material.
- Do not publish individual contact links, personal document labels, credentials or private author email addresses. Use public Codex commit identity when acting as Codex.
- Do not create backup/archive copies of removed material. Update references when removing obsolete documentation.

See [development](docs/DEVELOPMENT.md), [deployment](docs/DEPLOYMENT.md) and the generated [inventory](docs/REPOSITORY_INVENTORY.json). Documentation changes do not authorize unrelated feature work or deployment.

## Product-local cinematic entrance

Keep the approved SPs structure: official identity and five functional brand links at the top, top-right Studio entry, centered product name and entry arrow, compact bottom icon dock, slim company/social footer. Detailed copy, resources, search and native learning stay on demand. Preserve all original scenes/features/defaults; additional films must suit the real product purpose (this is an office/document suite classified under Trading, not a stock-exchange app). All code/media/assets/licences must be local; corporate navigation is optional new-tab navigation, never a runtime dependency.

The learning dialog must use this repository's actual Docs engine and serializers. Start blank, remain ephemeral, never seed or mutate member/Guest Recent files, never bypass StudioAccountGate or PrivateWorkspaceGate. Preserve all existing editors, encrypted persistence, ownership epochs, local open/save, unavailable operations and truthful format limits. Four written languages and real responsive/keyboard/media/native checks precede release. The canonical13gate record remains truthful; a private preview is not proof of live account/backend/privacy isolation.
