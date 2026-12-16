# Contributing to Indexwell UI

Indexwell is for useful, understandable archival navigation. Begin with the interaction a user needs and keep the supporting art, motion, and docs connected to that purpose.

## Contents

- [Preview the project](#preview-the-project)
- [Scope a contribution](#scope-a-contribution)
- [Verify and describe the change](#verify-and-describe-the-change)
- [Keep release work separate](#keep-release-work-separate)

## Preview the project

From a complete local checkout, use Node 22 or newer and run the repository's loopback server:

```sh
npm run serve
```

Open the gallery at `http://127.0.0.1:4177/` and follow the Folder Index Rail demo. This previews checked-in browser sources; it does not build or publish anything. See [Testing](docs/TESTING.md) for offline limitations and additional checks.

## Scope a contribution

For a bug, include the control, expected action, actual result, and the smallest reproduction. For an interaction change, describe what the existing control cannot do and why the replacement is easier to operate. An improved visual treatment should explain which state, affordance, or navigation cue it makes clearer.

| Change | Include |
| --- | --- |
| Runtime or state behavior | Public contract, focused tests, handling of no-ops and cancellation, and an example that uses the actual component. |
| Illustration or palette | Work appropriate for this control, its provenance, useful alt text, and checks at narrow and wide sizes. Prefer a clear light theme; choose as many accents as necessary rather than a fixed count. |
| Interaction or motion | Keyboard alternative, touch or pointer path, visible focus, and a reduced-motion presentation with the same result. |
| Documentation | Exact paths and working commands; clearly distinguish observed facts from planned distribution or checks. |

Keep gallery assets and component code independent as described in [Architecture](docs/ARCHITECTURE.md). Do not add duplicate files just to satisfy a generic checklist. When adding a file, make one meaningful file change per commit so reviewers can trace each update. Preserve existing component behavior and releases unless the change specifically targets them, and avoid unrelated renaming.

## Verify and describe the change

Test the meaningful user action in the standalone demo. Include a real acceptance path, interruption or cancellation where applicable, keyboard access, reduced motion, and a narrow layout. Follow [Accessibility](docs/ACCESSIBILITY.md) before making a support claim. A screenshot helps reviewers understand the layout but does not replace behavioral evidence.

In the contribution description, record what changed, how the result was checked, and what still needs verification. State the browser and version used, distinguish touch emulation from a hardware run, and do not describe an untested channel as supported. Note API or asset changes that could affect existing consumers.

## Keep release work separate

Contributing source does not publish it. Do not add a package command for an unverified package or overwrite a previously published tag. Keep credentials, cached dependencies, temporary exports, and test secrets out of commits. If proposing a release, use [Release verification](docs/RELEASE.md) and record the exact revision and target channels.
