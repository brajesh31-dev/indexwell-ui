# Release verification

A local demo, a hosted gallery, a downloadable archive, and a registry package are separate deliverables. Report only the channels and versions supported by evidence. A gallery update does not change an already published component version.

## Contents

- [Identify the candidate](#identify-the-candidate)
- [Verify the local artifact](#verify-the-local-artifact)
- [Verify the hosted and package channels](#verify-the-hosted-and-package-channels)
- [Handle a failed check](#handle-a-failed-check)

## Identify the candidate

Record the exact source revision, component identifier, proposed version, and intended channels. Compare the candidate with any existing tags before selecting a new version. Do not replace an existing tag, reuse a published version for different bytes, or imply that a repository-level snapshot is an umbrella runtime package.

Run the tests in [Testing](TESTING.md) against that revision and save the results. Check the source license against the repository's MIT notice for original work and retain any legally required notices for separately licensed material. Keep preview-only art and repository tooling outside the installable component archive unless intentionally documented for consumers.

## Verify the local artifact

Run `npm run build`, then `npm run serve -- dist` and inspect the output from that server. The build writes `dist/revision.txt` (a source SHA when `GITHUB_SHA` is set, otherwise `local`). Inspect the exact contents before assessing an archive or a hosted site. The root manifest is private and controls development tooling; it is not an installable component.

| Check | Evidence |
| --- | --- |
| Static output | From an HTTP server pointed at the output only, open the gallery and the standalone example, then exercise a real selection. Confirm local module, style, and image requests succeed. |
| Component archive | Compare the file list with its manifest: runtime, declarations if provided, usage instructions, and license. Ensure no private files, test evidence, unrelated demos, or unpublished art are present. |
| Consumer verification | Install the candidate archive in a clean temporary project. Import its documented entry point, instantiate the actual control in a minimal page, and complete its keyboard action. |
| Integrity | Record SHA-256 for the final local artifact and the exact revision used. Rebuild only before publication; review and report any reproducibility differences. |

For a npm-style package, inspect `npm pack --dry-run --json` from the component folder before creating the candidate archive. Test the real archive in isolation; do not resolve the import through this checkout or an existing global package.

## Verify the hosted and package channels

1. Require the configured checks for the exact candidate revision. Do not bypass a check because an earlier commit passed.
2. Verify the deployed gallery route and the standalone demo independently, at the exact revision or with equivalent built-artifact evidence. Check a real interaction and the requested artwork from a fresh session.
3. If a release archive is authorized, download the actual published file and compare its checksum and contents with the verified local candidate. Distinguish the automatic source snapshots from an intentional install archive.
4. If registry publishing is authorized, verify the exact package name, version, registry, archive integrity, and a clean consumer installation. A change to one registry does not establish availability in another. Do not publish to npmjs.com as part of this procedure.
5. Add install instructions and version links only for verified targets. A local preview may link to local source; it should not present a placeholder package command as an available release.

Record the results as separate rows: source checks, gallery/demo, archive checksum, and registry install. Mark an unattempted or failed channel plainly rather than calling the entire candidate complete.

## Handle a failed check

A static deploy or package may succeed while another lane fails. Keep the successful evidence, stop work on the failing channel, and identify the exact revision, job, or byte mismatch. Correct the source or release procedure and rerun the checks. If bytes have already been published, investigate and prepare a fresh version rather than altering the old tag or release asset.
