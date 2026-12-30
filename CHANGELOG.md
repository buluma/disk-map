# Changelog

## 0.7.1 — 2026-12-30

- Sign Disk Map with one stable certificate, so macOS keeps Full Disk Access and other permissions across updates. Moving from an earlier version changes the signature, so grant them again once.
- Add a script that builds, signs and installs Disk Map from source.
- Revamp the README with installation, scanning and cleanup guidance.

## 0.7.0 — 2026-12-05

- Widen the sidebar and add a keyboard-accessible collapse control for more space in the explorer.
- Refresh scans after failed cleanup attempts and explain when an operation may have partially completed.
- Calculate unattributed usage from allocations on the scanned volume and expose the APFS Data volume separately on macOS.
- Explain the display-depth limit in search and file-type filters, match the scanner’s extension rules, and open deeper folders as separate scans.
- Keep up to five finished scans while preserving the selected result and all active scans.
- Update the `cookie` dependency to 0.18.3 and run Rust tests in macOS CI.

## 0.6.0 — 2026-10-25

- Accept home-folder shortcuts such as ~/Library/Caches and normalize folder paths consistently.
- Explain incomplete scans with permission guidance, aggregate error counts and affected path samples.
- Reorder and remove favorites, show their last scan size/time, and reuse active favorite scans.
- Compare consecutive compatible scans with total size changes and the largest immediate-item changes.
- Report cleanup outcomes and observed volume free-space changes, distinguish Trash from reclaimed space, and refresh affected folders using their original scan options.

## 0.5.0 — 2026-10-25

- Add custom favorite names with inline rename controls and full-path tooltips.
- Preserve existing favorites across startup and keep folders with the same name distinguishable.
- Disable Scan and show Scanning… for an active target while allowing concurrent scans of different folders.
- Prevent duplicate scan calls before the interface updates and re-enable scanning after completion, cancellation, or failure.

## 0.4.0 — 2026-10-25

- Redesign the storage explorer with a locations, favorites, and scan-history sidebar.
- Place the storage map beside one sortable, expandable files-and-folders table, including at the default window size.
- Centralize selected-item actions in an inspector; folder terminal and root-terminal actions are under More actions.
- Connect map segments and table entries with stable branch colors, related descendant shades, and linked hover highlighting.
- Add a persistent cleanup tray with selected size, item review, and existing dry-run confirmations.
- Compact scan setup and secondary analytics, format scan times clearly, and hide unavailable volume estimate rows.
- Keep filter controls available when results are empty and provide a Clear filters action.

## 0.3.0 — 2026-10-25

- Add an in-app terminal with an optional root shell.
- Upgrade frontend dependencies, TypeScript 7, and Tauri packages; pin Bun 1.4.4.

- Adopt GPL-3.0-only licensing and include the license text in app bundles.

## 0.2.0 — 2026-10-03

- Independent scan sessions keep results, progress, and errors attached to their own scans. Selecting a session controls which result is displayed.
- Native cleanup guards reject critical directories, home and its ancestors, filesystem and mounted-volume roots, and invalid targets. The Collector rechecks items, prevents repeated submission, and handles overlapping selections once.
- Successful cleanup refreshes volume capacity and marks old or overlapping scan results as needing a rescan.
- Logical and allocated sizes are shown separately. Unix allocated accounting deduplicates hard links; unattributed-space estimates are limited to whole-volume scans.
- Deep scans retain only the configured display depth while continuing to aggregate totals and file analytics.
- Keyboard access, chart geometry, parent percentages, skipped-path explanations, and free-space labels are improved.
- Purgeable reclaim targets the selected volume. macOS parsers are omitted from other production builds to avoid unused-function warnings.
- CI tests the frontend and Rust backend, builds an ad-hoc signed universal macOS DMG, verifies its contents and architectures, and uploads a downloadable artifact.
- Rust filesystem, scanner, and volume responsibilities are split into modules; development and build commands consistently use Bun.

The macOS installer is not notarized or signed with an Apple Developer certificate. First launch may require **System Settings → Privacy & Security → Open Anyway**. Shared filesystem blocks, compression, and snapshots can affect allocated-space estimates.
