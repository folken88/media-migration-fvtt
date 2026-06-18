# Changelog

## 1.1.0
- **New tool: Repair Broken Image Paths.** Finds image references whose file is missing (blank squares / broken links) and re-points them to the file's current location — built for the case where a module author reorganizes images into subfolders and breaks every world referencing the old paths.
  - Only ever rewrites a *currently-broken* path; working images are never touched.
  - Within-module repair by default; optional **Deep search** across modules (unique matches only).
  - Best-guesses ambiguous filenames from the owning document's context and logs the guess.
  - Covers actors + embedded items, world items, journals (entry image, image pages, and `<img>` in text pages), and scenes (background/foreground/tokens).
  - Chat + console report: *N repaired · M best-guessed · K unmatched*.
- **`media-optimizer` is no longer a hard requirement** — it's only relevant to the WebP Migration tool, so the module now installs and runs standalone for the repair tool.
- Updated manifest (verified Foundry v13), resolved leftover README merge-conflict markers, moved project to the `media-migration-fvtt` repo.

## 1.0.0
- Initial release: **WebP Migration** — swap entity images to WebP versions where available (companion to Media Optimizer).
