# Release verification

A local demo, a hosted gallery, a downloadable archive, and a registry package are separate deliverables. Report only the channels and versions supported by evidence. A gallery update does not change an already published component version.

## Contents

- [Identify the candidate](#identify-the-candidate)
- [Verify the local artifact](#verify-the-local-artifact)
- [Verify the hosted and package channels](#verify-the-hosted-and-package-channels)
- [Verify the published archive yourself](#verify-the-published-archive-yourself)
- [Run a component release](#run-a-component-release)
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

## Verify the published archive yourself

Use the tarball and `SHA256SUMS.txt` from the same release. GitHub's automatically generated source zip is not the component tarball. The example uses Reference Ledger 1.0.0; change the release and file name together for another component. The commands assume a terminal with Node, npm, `curl`, `tar`, and GNU `sha256sum`.

```sh
dir="$(mktemp -d)"
cd "$dir" || exit
release=https://github.com/brajesh31-dev/indexwell-ui/releases/download/reference-ledger-v1.0.0
archive=brajesh31-dev-reference-ledger-1.0.0.tgz
curl -fL "$release/$archive" -o "$archive" &&
curl -fL "$release/SHA256SUMS.txt" -o SHA256SUMS.txt &&
sha256sum -c SHA256SUMS.txt
```

Stop if a download or checksum fails. After a match, inspect the archive before installing it. Run the install in that temporary directory, not in a product checkout where an existing dependency might hide an error.

```sh
tar -tzf "$archive"
npm init -y
npm install --offline --ignore-scripts --no-audit --no-fund "./$archive"
node --input-type=module -e "console.log(import.meta.resolve('@brajesh31-dev/reference-ledger'))"
```

Entry-point resolution verifies the archive layout, not interactive behavior. Import the resolved package in a fresh browser fixture and test the control as described in [the testing guide](TESTING.md). Do not confuse a successful archive install with an unauthenticated GitHub Packages install; GitHub Packages can require registry credentials.

## Run a component release

1. On GitHub, open the Actions workflow named for the component. Confirm that the intended version in its manifest is not already bound to different published bytes.
2. Check that Quality, CodeQL, Secrets and malware, and Indexwell Pages all succeeded for that exact main commit. Confirm the live [revision marker](https://brajesh31-dev.github.io/indexwell-ui/revision.txt) matches. A successful check on an earlier head does not qualify.
3. Dispatch on `main` with the full commit SHA in the workflow input. The workflow rechecks main, hosted gates, the public revision, branch count, and open issues and pull requests before publishing.
4. Read the workflow result, download the release assets, and verify the tarball. The publishing job also compares the GitHub Packages registry integrity value with the freshly verified archive's SHA-512.
5. After both channels are verified, add the version-pinned install command and release link to the gallery and README, and record the release in the changelog. Those documentation commits do not move the tag.

If an archive release exists but the package publish failed, the workflow only resumes the missing step when the existing tag is identical to or an ancestor of the tested main candidate and a fresh pack is byte-for-byte identical to the released archive. If those checks fail, do not replace the old asset; investigate or select a new version.

## Handle a failed check

A static deploy or package may succeed while another lane fails. Keep the successful evidence, stop work on the failing channel, and identify the exact revision, job, or byte mismatch. Correct the source or release procedure and rerun the checks. If bytes have already been published, investigate and prepare a fresh version rather than altering the old tag or release asset.
