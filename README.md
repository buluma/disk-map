<img src="src-tauri/icons/128x128.png" alt="" align="right" width="96" height="96">

# Disk Map

[![Latest release](https://img.shields.io/github/v/release/buluma/disk-map)](https://github.com/buluma/disk-map/releases/latest)
[![CI](https://github.com/buluma/disk-map/actions/workflows/ci.yml/badge.svg)](https://github.com/buluma/disk-map/actions/workflows/ci.yml)
[![License: GPL-3.0-only](https://img.shields.io/badge/license-GPL--3.0--only-blue)](LICENSE)

Disk Map shows what’s taking up space on your Mac. Scan a folder or mounted volume, explore a circular map and sortable file table, and review cleanup candidates before you move anything to Trash.

**[Download for macOS](https://github.com/buluma/disk-map/releases/latest)** · [Changelog](CHANGELOG.md) · [Report an issue](https://github.com/buluma/disk-map/issues)

## Install on macOS

1. Download the universal DMG from the [latest release](https://github.com/buluma/disk-map/releases/latest). It runs on Apple Silicon and Intel Macs.
2. Open the DMG and drag **Disk Map** into **Applications**.
3. The app is self-signed, not notarized by Apple. If macOS blocks the first launch, open **System Settings → Privacy & Security** and choose **Open Anyway** for Disk Map.

To verify your download, save the DMG and `SHA256SUMS` in the same folder and run `shasum -a 256 -c SHA256SUMS` from that folder.

## Scan, explore, and clean up

1. **Scan a location.** Choose a volume, pick a folder, or enter a path such as `~/Downloads`. Open **Scan options** to adjust the display depth or enter comma-separated exclusions. Exclusions match parts of a name or full path regardless of capitalization.
2. **Find the biggest items.** Explore the disk map and sortable folder table, view the largest files and file-type totals, or select an item to reveal it in Finder or preview it with Quick Look. Folders at the display limit keep their total size. Use **Scan this folder** to explore deeper. Search and file-type filters cover the displayed tree.
3. **Review cleanup.** Use **Add to cleanup** to stage files and folders, then review the selected items and risk flags before confirming. Items in Trash still use disk space until Trash is emptied. Permanent deletion is a separate action with an explicit confirmation and native guards for critical paths.
4. **Check what changed.** Scan the same folder again with the same options to compare its total size and the biggest changes among immediate entries. Comparisons require complete scans of a folder with up to 200 immediate entries. After cleanup, Disk Map reports per-item outcomes, shows observed changes in free space, and refreshes affected scans when possible.

Star often-used folders for quick access. Separate scans have their own progress and results, and the sidebar keeps up to five finished sessions. Use the toggle beside **Disk Map** to give the explorer more room. To work from a folder in the shell, select it and choose **More actions → Open terminal**.

## Understand the numbers

| Metric | What it measures |
| --- | --- |
| Logical size | File lengths added up across the scan. Each hard-link entry counts toward the total. |
| Allocated size | Filesystem blocks reported for scanned items, counting each hard-linked file once on Unix. APFS shared blocks, compression, and snapshots can affect the estimate. |
| Unattributed usage | Used space on a single scanned volume minus the allocated file bytes found on that volume. On macOS with separate System and Data volumes, scan **Data** for its estimate. |
| Purgeable space | Space macOS reports it can reclaim on a volume. Look under **Scan details & volume information**. |

If Disk Map reports unreadable paths, the totals cover the readable items. On macOS, check **Privacy & Security → Files and Folders** or **Full Disk Access** for protected locations, then reopen Disk Map and rescan.

## Build from source

Use stable Rust, the Bun version declared in [`package.json`](package.json), and the [Tauri platform prerequisites](https://v2.tauri.app/start/prerequisites/). CI uses Node.js 22.23.4 and Bun 1.4.4.

```bash
git clone https://github.com/buluma/disk-map.git
cd disk-map
bun install --frozen-lockfile
bun run tauri dev
```

Run `bun run tauri build` to build a desktop bundle, or `./scripts/install-local.sh` to build Disk Map and install it in Applications.

macOS ties permissions such as Full Disk Access to an app's signature. Release DMGs and local installs use the same self-signed identity, so updates keep them. Maintainers create it once with `./scripts/create-signing-identity.sh`. Without it, local installs are ad-hoc signed and lose their permissions with each build.

### Validate changes

```bash
bun run test
bun run build
cargo test --locked --manifest-path src-tauri/Cargo.toml
```

Include the checks you ran when opening a pull request.

GitHub Actions runs the frontend and Rust suites and verifies a signed universal macOS DMG. Builds of `master` use the release identity and produce `disk-map-macos-universal-signed-<commit>`, which is the DMG to release. Signing runs in its own job, away from the build's dependencies. Other builds use a throwaway identity and produce `disk-map-macos-universal-test-<commit>`, for trying a change out. Artifacts are retained for 30 days. [CI workflow](.github/workflows/ci.yml)

### Project layout

- [`src/`](src) contains the React and TypeScript interface.
- [`src-tauri/src/`](src-tauri/src) contains the Rust scanner, filesystem actions, volume accounting, and terminal integration.
- [`src-tauri/tauri.conf.json`](src-tauri/tauri.conf.json) configures the desktop app and bundle.
- The [backend reference](src-tauri/REFERENCE.md) and [architecture decision](specs/adr/0001-tauri-v2-scan-architecture.md) explain scan behavior and the Tauri command contract.

## License

Disk Map is licensed under [GNU GPL version 3 only](LICENSE). The license is included in the app bundle. Disk Map is built with Tauri and inspired by DaisyDisk.
