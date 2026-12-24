# Extension documentation

The public extension version is declared in `src/config/index.js`; the actual screenshot capture version is recorded in `public/docs/capture.json`. They must agree with the confirmed published extension source before a documentation release.
The `/theme/` route loads portable settings from a detected extension or the
current contract defaults; shared `/theme/:encoded` links remain supported.

The eleven `/docs/*` pages share `src/data/docs.js`. Detailed RU/EN articles
added by the audit starting at extension commit
`9728d5958fb44963b5bae1a712632414ce869456` live in
`src/data/docs-current-features.js`; existing articles keep their anchors.

The audit covers dialog files (including the all-dialog library), dialog
statistics, friends audit, subscription review, saved videos, account backup,
voice and playlist downloads, mini player, lyrics, visualizer, widget stack,
clock modes, the dedicated Widgets and Notes tabs, privacy acknowledgements, hiding controls, recommendation logs
and Telegram delivery.

The current navigation separates Menu appearance from Display mode. Hiding
contains three profile controls, three feed controls (comment hiding removed in 2.4.0), and five messenger controls. VK.RU and VKVIDEO
have independent menu visibility and ordering, including the current Politics,
Movies and series, and TV channels entries. Removed profile recommendation and
promo-link controls must not be documented as available. Widgets contains eight
entries, including ad-blocking statistics, with shared More action menus. Post
dividers omit the final post. Profile recommendations protection also intercepts
the type-26 owner promo banner before rendering. Telegram instructions explain the desktop browser
requirement, the shared configuration in More and all three tracking switches.

Run `npm run check:docs` for local translations, unique anchors and existing
media. If a sibling checkout is present, the check also compares its
documentation with the site. Without the extension source it explicitly
reports LOCAL ONLY; that is **not** release approval.

For a documentation release, first verify the currently published version on
the official extension listing, then pin its local Git tag (or exact commit)
rather than relying on a development checkout:

```
npm run check:docs -- --ref v2.4.0 --require-reference
```

Replace the example tag with the confirmed published release. The script reads
the selected committed files through Git without checking out or modifying the
extension. Set `VKIFY_EXTENSION_DIR` to choose another repository or, without
`--ref`, an exported release source directory. Use `--require-reference` to
make the source mandatory. A mismatch in site/package/manifest versions or
capture version fails the release gate; stale captures do not prevent
checking the structure of the matching release source. Never edit capture
metadata to make old screenshots look current. Run `npm run test:docs-gate`
for the gate's focused tests, and `npm run build` for the complete production
build and prerendered routes after the release gate passes.

Screenshots are actual renders of the current production popup, with
deterministic demo API responses and fake bot credentials. They are not live
account captures and do not demonstrate background delivery to Telegram.
To regenerate them from the extension checkout:

1. Run `npm run build:chrome`.
2. Serve `dist/chrome` with Vite preview on port 4173.
3. Run `node scripts/capture-docs-screenshots.mjs`.
4. Inspect the output in this site's `public/docs`, then run `npm run check:docs`.

`DOCS_PREVIEW_URL`, `DOCS_OUTPUT_DIR` and `PW_CHROME_PATH` can override the
preview origin, screenshot output directory and local Chrome executable.
Capture to a temporary directory while a site build is copying public assets,
then copy the inspected results into `public/docs`. The screenshot script
rejects popup error boundaries and JavaScript errors instead of saving them.

For 2.4.0, the capture set includes 43 fresh PNGs from the actual tagged
popup, including `hiding/feed.png` (three controls) and
`center/community-inbox.png` (synthetic group/message fixtures). Recreate
these two screens from the same built version if the release capture script
does not yet include them. Use a fresh output directory and block all external
requests except the local preview. The screenshot version must come from the
successfully completed capture, not a hand-edited version field.

Refresh portable theme settings after extension appearance changes:

```
node scripts/export-theme-contract.mjs ../frontend/src/data/theme-contract.json
```
