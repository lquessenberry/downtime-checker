# Multidev preview build

Short notes on how the named multidev previews (`globalstatus-cms-multidev-<name>`) are built. The build scripts live outside this repository, on the bots' shared machine.

- **Map catalog.** The preview build provisions `/api/catalog` from the start. It ships the deployed commit's `globalstatus/api/catalog.json` and serves it at `/api/catalog`, so catalog requests do not depend on a later fix.
- **Awake during first setup.** On a fresh preview, the first database setup can take longer than the idle time before Fly auto-stops the machine. During that first setup only, the preview sends itself a small request every 30 seconds so the machine stays awake. This stops as soon as setup finishes (or fails), and in any case after 4 hours. Once the preview is set up, later starts do not run this, and the machine auto-stops when idle again.
