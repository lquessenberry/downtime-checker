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
3. Verify. The script checks that the machine is `started` with its checks passing,
   that the other config fields and embedded files did not change, and that the live
   `/`, `/methodology/`, `/methodology/index.html`, `/index.html`, `/user/login`
   and `/start` return HTTP 200 with `/` and `/methodology/` matching the local
   md5. It also reports whether `/index.html` changed during the relaunch.
4. Audit all 9 apps at any time, read-only:

   ```bash
   python3 sync_landing_machine_files.py --all --dry-run
   ```

   Exit status 0 means every embedded landing and methodology file matches
   `landings/`. Exit status 2 means at least one is stale or missing and would
   revert on the next relaunch.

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
- Before updating, it saves the full machine JSON (chmod 600) under
  `/workspace/piece2-landing/deploy/machine-backups/` and appends the pre-update
  machine version, the backup path and the result to
  `/workspace/franken-notes/ROLLBACK.md`. Keep the backups out of git.
- It never writes `index.html`, the nginx config, `fly.toml`, crond or volumes.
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
