# Security

## Report privately

Use GitHub's private vulnerability reporting when enabled for the repository. Include the component name and version, the smallest safe reproduction, where untrusted content enters, and what could be exposed or changed. Use fabricated file labels instead of sharing users' archives. Do not paste credentials, identifying metadata or working exploit payloads into public Issues or Discussions.

## What Indexwell handles

The components read display records supplied by the host page. They render labels as text and do not open a local files picker, read a real document, send data to a server, or store data across visits. The host application decides which documents a user can view and what to load when a record is selected. A component's closed state is not access control.

## Maintenance

Treat a confirmed security issue as a release blocker. Verify the affected version, fix the underlying code or dependency, run the relevant tests and hosted scans, and publish a new version without changing old artifacts. The scope is maintained for the current release line; no blanket guarantee is made about old copies.
