# Privacy and data handling

Indexwell components are interface controls, not a hosted archive. They receive data from the embedding page and present it in that page. The example collection uses fictional records. The distribution does not include an account, telemetry SDK, real document corpus, or backend.

## Contents

- [What the gallery receives](#what-the-gallery-receives)
- [What components do with records](#what-components-do-with-records)
- [Clipboard and handoff](#clipboard-and-handoff)
- [Safely integrate a real collection](#safely-integrate-a-real-collection)
- [Support and security reports](#support-and-security-reports)

## What the gallery receives

| Surface | What happens | What to watch for |
| --- | --- | --- |
| Gallery, documentation, and demos | The browser requests static pages, modules and illustrations from the configured static host. | The host may process ordinary request data under its own policies. Do not put private document IDs or titles in public query strings. |
| Component state | Objects passed by the host become readable, temporary state in the current page. | Client-side data is already visible to a user who can inspect the page. A closed panel or changes-only filter does not protect it. |
| GitHub issues or Discussions | Contents are posted to the repository when you submit them. | Report bugs with fictional values. Use the private vulnerability reporting path for suspected security issues. |
| GitHub Releases or Packages | Your download client contacts the relevant GitHub service. | Registry credentials belong in user-level configuration or deployment secrets, not in a public project. |

The demo page has no need to collect your documents and does not provide a document upload. When embedding an Indexwell component, any analytics, persistence, network request, or account integration you add is your application's responsibility.

## What components do with records

The controls work with metadata such as labels, revision summaries, dates, and stable identifiers. The host decides what to send. Source data remains in browser memory until the host replaces it or the page goes away. A focus change or visual preview is not an instruction to store or transmit data. Reading a snapshot or listening for a DOM event does not grant permission to a document.

The release package's code and the demo are separate. You can inspect which files are shipped using the archive instructions in [Release verification](RELEASE.md). Review imported files and integration examples before serving them in an environment with confidential material.

## Clipboard and handoff

Citation Slip only writes its current formatted reference on an explicit copy action. A successful write places text on the device clipboard; another app you paste into can read it. When permission is denied, the fallback selects text and does not report a completed copy. The gallery's copyable install commands put only the displayed command on the clipboard.

An Archive Selection Basket handoff emits a DOM event with local records and IDs. It does not move or upload any files. If an application uses that event to start a download or send a request, audit the downstream action separately and recheck each selected record's permissions.

## Safely integrate a real collection

1. Filter records server-side by the viewer's access before rendering them. Never use a CSS filter, Shadow DOM, or a closed control to conceal unauthorized information.
2. Pass the minimum documented fields. Prefer neutral IDs to access tokens, full private paths, or confidential descriptions.
3. Decide whether a user event is transient or persistent. If an action commits to a server, validate its IDs and permissions again and handle errors outside the component.
4. Do not log full clipboard texts, sensitive field comparisons, or raw archive snapshots by default. Record the minimum event data appropriate for your environment.
5. Use a fictional reproduction for screenshots, issue attachments, automated tests, and release examples.

## Support and security reports

Use [Support](../SUPPORT.md) for ordinary usage questions. Follow [Security](../SECURITY.md) for private vulnerability reports. Include only the minimum useful reproduction and remove any real identifiers, credentials, or document contents.
