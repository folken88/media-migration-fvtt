# Media Migration for FoundryVTT

A FoundryVTT module with two GM tools for keeping your world's image references healthy:

1. **WebP Migration** — automatically updates entities to use WebP images where a WebP version exists (companion to [Media Optimizer](https://github.com/ghost-fvtt/media-optimizer)).
2. **Broken Image Link Repair** — finds image references whose file has gone missing (blank squares / broken links) and re-points them to where the file actually lives now. Built for the common case where a module author reorganizes their images into subfolders and breaks every world that referenced the old paths.

## Features

### WebP Migration
- Scans and updates image references in actors (and their items), items, journal entries, and scenes (backgrounds + tokens)
- Only updates an image if a WebP version exists with the same name
- Progress bar + a detailed chat report

### Broken Image Link Repair
- Scans actors (portrait, prototype token, **every embedded item**), world items, journals (entry image, image pages, and `<img>` tags inside text pages), and scenes (background, foreground, placed tokens)
- **Safety invariant:** only rewrites a path that is *currently broken* (the file 404s). It never touches an image that loads fine — so the worst case is a blank square becoming a (best-guess) image, never a working image breaking.
- **Within-module repair:** for a broken `modules/<mod>/…` path, it re-points to the file's current location *within that same module* (avoids cross-module filename collisions like `icon.webp`).
- **Ambiguity handling:** if a filename exists in several subfolders, it best-guesses the right one from the owning document's name/category and logs the guess for you to verify.
- **Optional deep search:** a checkbox to also look across other modules, matching only when a filename is globally unique.
- Chat + console report: *N repaired · M best-guessed · K unmatched*, with the lists.

## Installation

1. In FoundryVTT, open the **Add-on Modules** tab in Configuration and Setup
2. Click **Install Module** and paste the manifest URL
3. Click Install

## Requirements

- FoundryVTT v10+ (tested through v13)
- [Media Optimizer](https://github.com/ghost-fvtt/media-optimizer) — only needed for the WebP Migration tool

## Usage

Both tools live under **Settings → Configure Settings → Media Migration**:

- **WebP Migration:** run Media Optimizer first, then click **Media Migration → Begin Migration**.
- **Repair Broken Image Paths:** **back up your world**, then click **Repair Broken Image Paths**, optionally tick *Deep search*, and click **Begin Repair**. Review the chat report (and the browser console for full lists).

## License

MIT — see the LICENSE file.
