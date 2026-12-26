# Piece 2 landing deploy: keep brand-home.html and methodology/ persistent

## CI/CD rule (Lee Quessenberry, Dec 25, 2026)

**Whenever you update the landing page (`brand-home.html`) or the methodology page
(`methodology/index.html`) on any of the 9 Global Status Fly apps, persist the new
files in the Fly machine config's embedded `files` (or in the image or a volume).
Copying them over SSH is not a deploy on its own.**

### Why

The 9 `gsapp-*` machines run with an ephemeral root filesystem. A machine restart or
relaunch (a config update, a host migration, a stop/start) rebuilds
`/usr/share/nginx/html` from the Docker image and then writes the files embedded in
the machine config (`config.files`). Anything that was only copied in over SSH
(`flyctl ssh sftp`, `deploy_one.sh`) is lost at that point.

This happened on `sdr-mesh.app` on Dec 25, 2026 at 8:50 PM CT. Machine
`e820e34c249248` was relaunched with an updated machine config that embedded its own
`brand-home.html`. The relaunch reset the root filesystem, which reverted the
SSH-synced Piece 2 landing page and removed `/methodology/` entirely. The same
relaunch also reverted `index.html` to the copy in the image, because `index.html`
was not embedded either.

Seven of the other apps embed a `brand-home.html` in `config.files`, and those
embedded copies are older than the Piece 2 pages. None of the other eight embed
`methodology/index.html`. `gsapp-bigfoot` embeds no files at all. So on those apps
the next relaunch will roll the landing page back to the embedded (or image) copy
and drop `/methodology/`.

### Required steps for every landing or methodology deploy

1. Build the pages (`python3 build_pages.py`) and check them locally
   (`python3 verify_local.py`). Commit the rebuilt `landings/` on
   `piece2/landing-revamp`.
2. Persist them in the machine config:

   ```bash
   cd piece2/landing-revamp/deploy
   python3 sync_landing_machine_files.py --app gsapp-sdrmesh --dry-run
   python3 sync_landing_machine_files.py --app gsapp-sdrmesh
   ```

   The script updates both `/usr/share/nginx/html/brand-home.html` and
   `/usr/share/nginx/html/methodology/index.html` in the machine's `config.files`
   with `flyctl machine update --file-local`. That flag replaces only the entries
   with the same guest path. Every other embedded file (nginx config, Drupal proxy
   include, hero and story images) and every other config field (image, env,
   services, checks, mounts, guest, restart) stays as it was.
3. The relaunch resets `/index.html`. `index.html` is not an embedded machine
   file, so the relaunch that applies the machine update rebuilds it from the
   image. On `gsapp-sdrmesh` at 10:09 PM CT on Dec 25, 2026 this reverted
   `/index.html` from the newer `sm20261224p-263` copy (md5
   `02b01f2aeb3e61d6d1d7a41f9ee91f26`, SDR welcome text) to the older image copy
   `sm20261224-248fix` (md5 `12bc94ab36332bc9aaf3641fdaef5e2e`). The script now
   handles this itself:
   - **Before** the update it saves `/usr/share/nginx/html/index.html` from the
     machine (Fly SSH `sftp get`, falling back to the live `/index.html`) to
     `/workspace/piece2-landing/deploy/index-snapshots/<app>-index-<ts>.html`,
     and saves an md5 manifest of the other root-FS files next to it
     (`<app>-rootfs-pre-<ts>.txt`).
   - **After** the relaunch it compares the live `/index.html` md5 with the
     snapshot. If they differ, it uploads the snapshot over Fly SSH, moves it
     into place as `/usr/share/nginx/html/index.html`, and re-verifies that the
     live `/index.html` returns HTTP 200 with the snapshot md5. A failed restore
     is reported as a problem and makes the script exit 1.
   - It also saves a tar.gz of the whole web root (except the `data` volume) to
     `/workspace/piece2-landing/deploy/rootfs-snapshots/<app>-rootfs-pre-<ts>.tgz`
     (chmod 600). After the relaunch it compares md5 manifests of the root-FS
     files (`<app>-rootfs-pre-<ts>.txt` and `<app>-rootfs-post-<ts>.txt`) and
     puts back, from that tar, every other file the relaunch changed or removed.
     This matters: on Dec 25, 2026 the relaunches reverted `welcome.js` and
     `site-domain.css` on the satellite apps (bringing back the Grid Tester row
     that belongs only on globalstatus.app), and on `gsapp-bible` they also
     removed about 60 SSH-synced Bible layer files (Tribe Migrations, Fall of
     Jerusalem, Genesis Context, release 3–5 data, splash media). It then
     re-checks the manifests and reports a problem if any file still differs.
     `brand-home.html` and `methodology/index.html` are excluded, because the
     machine files intentionally replace them.
4. Verify. The script checks that the machine is `started` with its checks passing
   and that the other config fields and embedded files did not change. It then
   runs these post-relaunch health checks:
   - HTTP 200 on `/`, `/methodology/`, `/methodology/index.html`,
     `/index.html`, `/user/login` and `/start`.
   - Byte-for-byte md5 match of `/` with `landings/<domain>/brand-home.html`
     and of `/methodology/` and `/methodology/index.html` with
     `landings/<domain>/methodology/index.html`.
   - `/index.html` md5 equals the pre-relaunch snapshot.
   - On `gsapp-globalstatus`, `gsapp-noglobe` and `gsapp-bigfoot`: a `crond`
     process is running, and every volume in the machine config's `mounts` is
     present in the machine's `/proc/mounts`.
   - On `gsapp-sdrmesh`: the landing and methodology pages contain 0 `OSINT`
     and 0 `NUKEMAP`, and the landing page still mentions PyrateRadio. (The app's
     own `/index.html` has the sentence "It is not NUKEMAP ...", which is Will's
     app copy and is not counted.)

   Any failed check is printed as `PROBLEM:`, written to ROLLBACK.md, and makes
   the script exit 1.
5. Audit all 9 apps at any time, read-only:

   ```bash
   python3 sync_landing_machine_files.py --all --dry-run
   ```

   Exit status 0 means every embedded landing and methodology file matches
   `landings/`. Exit status 2 means at least one is stale or missing and would
   revert on the next relaunch.

   Add `--health` to also run the read-only health checks from step 4 on every
   app (routes, md5s, crond and volumes on the three cron apps, sdr-mesh
   guardrails). With `--health`, exit status 1 means a health check failed.

   ```bash
   python3 sync_landing_machine_files.py --all --dry-run --health
   ```

If a page is instead baked into the image or served from a volume, that also
satisfies the rule. Either way, confirm after the deploy that the persisted copy
matches `landings/<domain>/`.

### Script safety

- `--dry-run` only reads. It never takes the lock and never updates a machine.
- A real update takes `/workspace/DEPLOY.lock` and waits while another holder has
  had it for less than 60 minutes. It does not take over a lock held longer than
  that. When it finishes, it moves its own lock aside to
  `/workspace/franken-notes/DEPLOY.lock.released-landing-persist-<timestamp>`
  instead of deleting it.
- Before updating, it saves the full machine JSON (chmod 600) as
  `/workspace/piece2-landing/deploy/<app>-machine-backup-<ts>.json`, saves the
  pre-relaunch `index.html` snapshot under
  `/workspace/piece2-landing/deploy/index-snapshots/`, and appends the pre-update
  machine version, the backup path and the result to
  `/workspace/franken-notes/ROLLBACK.md`. Keep the backups out of git.
- It writes `index.html` only to put back the exact pre-relaunch copy when the
  relaunch changed it, and to put back other root-FS files the relaunch
  changed or removed, always from the pre-relaunch snapshot. It never writes the nginx config, `fly.toml`, crond or
  volumes, and never changes any `config.files` entry other than
  `brand-home.html` and `methodology/index.html`.
- `index.html` is still not embedded in the machine config, so it is protected
  only by this snapshot-and-restore step. If `index.html` must survive relaunches
  that happen outside this script (host migrations, stop/start), it has to be
  baked into the image or embedded as a machine file as well.
- `--all` works only with `--dry-run`. Update one app at a time.
- `--source-dir` points at a different `landings/` directory. The default is
  `../landings` next to this folder.

### Apps

| Fly app | Domain |
| --- | --- |
| gsapp-globalstatus | globalstatus.app |
| gsapp-noglobe | noglobe.app |
| gsapp-quietearth | quietearth.app |
| gsapp-sdrmesh | sdr-mesh.app |
| gsapp-sims | globalsims.app |
| gsapp-history | globalhistory.app |
| gsapp-bible | globalbiblehistory.app |
| gsapp-war | globalwarhistory.app |
| gsapp-bigfoot | globalbigfootsightings.app |

`--app` accepts either the Fly app name or the domain.


## Real App Media, Full-Bleed Hero & Demo Modal Viewer (Dec 26, 2026)

- **Full-bleed app hero**: Each of the 9 landing pages leads with a full-width real app capture behind the headline and compact side-by-side CTAs, with the brand header logo transparent (`.brand` / `.mark` background transparent). Secondary signup/request forms sit in the horizontal access band below the hero alongside a 4-card stats row from `LANDING-CHEAT-SHEET.md` (PR #806, e.g. `globalbiblehistory.app`: 131 layers, 13 Play Timelines, 118 custom illustrations, 1,335 Bible places).
- **Accessible Demo Modal (`#demo-modal`)**: Triggered by the hero **Watch demo clip** button (and the poster launcher / gallery cards under `#app-media`). Includes Video and Slideshow (4 slides) tabs, Prev/Next buttons, clickable thumbnails, keyboard `ArrowLeft`/`ArrowRight`, mobile touch swipe, close button / `Escape` / backdrop close, focus trapping and restoration, and direct **Open live app** links (`/app/`, so the app opens normally with its splash, default base map and Choose your first view; see `../LANDING-ENTRY.md`). Video playback pauses and resets on tab switch or close; zero `<video>` elements exist or autoplay outside the modal.
- **Persistence**:
  - Per-app WebP stills (`hero-app.webp`, `demo-poster.webp`, `gallery-1..3.webp`) are embedded directly in each Fly machine's `config.files` at `/usr/share/nginx/html/landing-media/*.webp` and md5-verified by `sync_landing_machine_files.py` so machine restarts never lose them.
  - All 9 H.264 MP4 demo clips (`960x540`, `yuv420p`, `+faststart`, no audio) are hosted on `gsapp-globalstatus`'s persistent 1 GB encrypted Fly volume `gs_data` (`vol_vw0eyg6z2we7d3m4`) at `/usr/share/nginx/html/data/landing-media/<domain>/demo.mp4` and served at `https://globalstatus.app/data/landing-media/<domain>/demo.mp4` (verified `HTTP/2 206` byte-range responses).
