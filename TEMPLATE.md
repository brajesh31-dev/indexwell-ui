# Use Indexwell as a starter

Start from the [Indexwell UI repository](https://github.com/brajesh31-dev/indexwell-ui) and choose **Use this template**, or download the [checksummed starter ZIP](https://github.com/brajesh31-dev/indexwell-ui/releases/tag/template-v1.0.0). This is the source of the gallery, tests, examples and deployment configuration. It is not an installable umbrella runtime package. To embed a single control in an existing product, use its standalone module or scoped GitHub package instead.

## Contents

- [Run an unchanged copy first](#run-an-unchanged-copy-first)
- [Make the copy yours](#make-the-copy-yours)
- [Configure your own deployment](#configure-your-own-deployment)
- [Separate starter and runtime distributions](#separate-starter-and-runtime-distributions)

## Run an unchanged copy first

GitHub's template option makes a new repository with the starter files. It is different from forking the original history. See [GitHub's template guide](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-repository-from-a-template) if you need to choose an owner or visibility.

From the root of a checkout or extracted ZIP, use the Node version in `.node-version`:

```sh
npm ci --ignore-scripts
npm test
node scripts/verify-doc-links.mjs
npm run build
npm run serve -- dist
```

No publishing credentials are needed to build or preview the project. Open the loopback URL in your terminal and try both the gallery and the [composed example](examples/compose/index.html). Verify a real action before replacing the fixture data.

## Make the copy yours

| Change | Where to start |
| --- | --- |
| Gallery name, title, summary, and preview art | `index.html`, `art/`, and `README.md` |
| Canonical URLs, crawl links, and the maintainer identity | `index.html`, `sitemap.xml`, `robots.txt`, `MAINTAINERS.md` |
| Component example data | Each `components/<name>/demo.html`; use fictional or authorized records |
| Contact and contribution paths | `SUPPORT.md`, `SECURITY.md`, and the issue forms under `.github/` |
| Package or deployment identity | Your own package manifests and workflow settings, not the upstream namespace |

Keep the copyright and mandatory notices when copying the source. Do not substitute in real document IDs, credentials or private sample archives merely to make a demo realistic. Read [Privacy and data handling](docs/PRIVACY.md) before connecting actual records. Build the new copy and run link verification after changing the name or origins.

## Configure your own deployment

The workflow files are written for Indexwell. Review repository guards, Pages configuration, release notes, package names and credential settings before deploying a copy. Replace repository and scope values deliberately. Keep branch, issue and security gates appropriate to your own release. Never try to publish into the upstream namespace from the copy.

After deploying, compare the generated `revision.txt` with your intended source before treating a public link as verified. Open a real demo on the deployed page and test one keyboard path as well as a narrow layout. See [Architecture](docs/ARCHITECTURE.md), [Testing](docs/TESTING.md), and [Release verification](docs/RELEASE.md) for the repository's test boundaries.

## Separate starter and runtime distributions

The starter includes source and examples so you can redesign the gallery. A component package includes its runtime, TypeScript declarations, usage and license. Download the smallest artifact that fits the job; verify the SHA-256 checksum of a release archive before installing it.
