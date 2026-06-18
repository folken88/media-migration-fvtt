# Broken Image Link Repair — `media-migration` enhancement

**Date:** 2026-06-13
**Module:** `media-migration` (Tobias's own; live on f1–f5, repo github.com/folken88/media-migration)

## Problem
Module authors (notably **kctg-1e/2e/5e**) reorganized their images from a flat `images/` folder into ~28 category subfolders. Existing world documents stored the OLD flat paths (e.g. `modules/kctg-1e/images/Wooden%20Mannequin.webp`), which now 404 — hundreds of items show blank/placeholder squares. Foundry has no built-in repair.

## Goal
Add a **"Repair Broken Image Paths"** mode to `media-migration`: find image references whose file no longer exists and rewrite them to the file's current on-disk location, world-wide, via the Foundry API (so it's live-safe). **Generic to any module**, not just kctg.

## Core safety invariant
> Only rewrite a path that is **currently broken** (file 404s). Never touch a reference that loads fine.

Worst case = a blank square becomes a best-guess image (recoverable from backup). It can never make a working image worse. This is what makes "apply directly" safe.

## Matching algorithm (tiered)
For each image reference found:
1. **Existence check** — file present at the stored path? (per-module file index, built once & cached). If yes → skip.
2. **Within-module repair** — broken + path is `modules/<mod>/…` → look up the basename in `<mod>`'s index. Exactly one match → rewrite to it. *(Scoping the search to the same module is what avoids false matches — `icon.webp` exists in dozens of modules.)*
3. **Ambiguous** (multiple matches in the module — e.g. the 3 dupes Blackberries/Gooseberries/Menu) → **best-guess by item context**: score each candidate's subfolder name against the owning document's name/type/category, pick the best, and **log the guess** for verification.
4. **Global fallback (default OFF, checkbox)** — if still unmatched, search more broadly; rewrite only if **exactly one** match exists anywhere (unique = safe); otherwise list as unrepairable.

**Path handling:** decode `%20`/URL-encoding for matching; match basename **case-insensitively** (files originated from exfat/Windows); write the new path using the real on-disk casing, re-encoded.

## Document coverage (extend the existing walker)
- World items — `item.img`
- Actors — `actor.img`, `prototypeToken.texture.src`, **every embedded item's `img`**
- Journals — `journal.img`, image-page `src`, and `<img>` srcs inside text-page HTML
- Scenes — `background.src`, `foreground`, `thumb`, and each placed token's `texture.src`

## Output / report
Whispered chat message + console log:
- **N repaired** (before → after)
- **M best-guessed** (listed with the guess, to eyeball)
- **K unrepairable** (filename + where referenced) for manual handling

## UI
New settings-menu button **"Repair Broken Image Paths"** (separate from the existing WebP migration). Small dialog: explanation + a **"Deep/global search" checkbox** (Tier 4, default off) + **"Begin Repair"**. Reuse the existing progress bar.

## Run plan
1. **Back up the world** (manual export, on top of the nightly backups).
2. Deploy the updated module to the instance → **reload the browser (F5)** so the new module code loads (no server restart needed for client-side ESM).
3. GM opens the module menu → **Repair** → review the report.
4. **Test first in Shackles (f1, kctg-1e)** — spot-check several items incl. one dupe filename.

Live-safe: all writes go through `document.update()`.

## Out of scope (v1)
- The module's own compendium **packs** (author's responsibility / fixed in the new version).
- Non-image assets (audio, etc.).
- Auto-creating a backup (user backs up manually).

## Testing / acceptance
- After running in Shackles, kctg item images resolve (blank squares gone).
- Working images are **untouched** (changes count == broken refs only).
- Report correctly lists the best-guessed and unrepairable cases.
