# Use Indexwell as a starter

This checkout is a private workspace that groups independent components. Its root package is not a library to install. Use a verified repository template if enabled, or download a tagged starter archive when published. No package credentials are required for a local build.

## Start locally

```sh
npm ci --ignore-scripts
npm test
npm run serve
```

Use `npm run build` for the static `dist/` directory. Replace the example records with fabricated or authorized content, and decide explicitly whether your host app fetches document details after selection.

## Make the copy yours

1. Keep copyright and mandatory notices. Change the copy's project metadata, canonical pages and sitemap origins.
2. If you publish a component, configure your own repository, package scope, and registry credentials. Never publish into the upstream scope from a copy.
3. Configure Pages in the new repository and update workflow guards for your own repository. Verify the demo from the deployed revision instead of assuming the local build matches.
4. Use the [architecture](docs/ARCHITECTURE.md), [test matrix](docs/TESTING.md) and [release guide](docs/RELEASE.md). A demonstration or draft archive should never be advertised as an actual versioned package.

## Separate starter and runtime distributions

A starter includes source and examples so you can redesign the gallery. A component package includes its runtime and integration docs. Download the smallest artifact that fits the job, and verify the checksum for a release archive when one is provided.
