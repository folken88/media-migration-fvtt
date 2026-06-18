class MediaMigration {
    static MODULE_ID = 'media-migration';
    static migrationStats = {
        actors: 0,
        items: 0,
        journals: 0,
        scenes: 0,
        tokens: 0,
        totalImages: 0
    };

    static async checkAndMigrateImage(imagePath) {
        if (!imagePath) return imagePath;
        
        // Only process jpg and png files
        if (!imagePath.match(/\.(jpg|jpeg|png)$/i)) return imagePath;

        // Create the potential webp path
        const webpPath = imagePath.replace(/\.(jpg|jpeg|png)$/i, '.webp');

        // Check if webp version exists
        try {
            const response = await fetch(webpPath, { method: 'HEAD' });
            if (response.ok) {
                console.log(`MediaMigration | Found WebP version for: ${imagePath}`);
                this.migrationStats.totalImages++;
                return webpPath;
            }
        } catch (error) {
            // If fetch fails, return original path
            return imagePath;
        }

        return imagePath;
    }

    static async migrateEntity(entity) {
        if (!entity) return;

        let wasUpdated = false;

        // Handle different entity types
        if (entity.img) {
            const newPath = await this.checkAndMigrateImage(entity.img);
            if (newPath !== entity.img) {
                await entity.update({ 'img': newPath });
                wasUpdated = true;
            }
        }

        // Handle token
        if (entity.prototypeToken?.texture?.src) {
            const newTokenPath = await this.checkAndMigrateImage(entity.prototypeToken.texture.src);
            if (newTokenPath !== entity.prototypeToken.texture.src) {
                await entity.update({ 'prototypeToken.texture.src': newTokenPath });
                wasUpdated = true;
            }
        }

        // Handle items within actors
        if (entity.items) {
            for (let item of entity.items) {
                const itemWasUpdated = await this.migrateEntity(item);
                wasUpdated = wasUpdated || itemWasUpdated;
            }
        }

        return wasUpdated;
    }

    static createProgressBar() {
        const progress = document.createElement("div");
        progress.id = "media-migration-progress";
        progress.style.position = "fixed";
        progress.style.top = "50%";
        progress.style.left = "50%";
        progress.style.transform = "translate(-50%, -50%)";
        progress.style.width = "50%";
        progress.style.backgroundColor = "#0000004d";
        progress.style.padding = "20px";
        progress.style.borderRadius = "8px";
        progress.style.zIndex = "100000";
        
        const label = document.createElement("div");
        label.style.color = "white";
        label.style.marginBottom = "10px";
        label.style.textAlign = "center";
        label.id = "media-migration-label";
        
        const bar = document.createElement("div");
        bar.style.width = "100%";
        bar.style.height = "20px";
        bar.style.backgroundColor = "#666";
        bar.style.borderRadius = "5px";
        bar.style.overflow = "hidden";
        
        const fill = document.createElement("div");
        fill.id = "media-migration-progress-fill";
        fill.style.width = "0%";
        fill.style.height = "100%";
        fill.style.backgroundColor = "#4CAF50";
        fill.style.transition = "width 0.3s ease";
        
        bar.appendChild(fill);
        progress.appendChild(label);
        progress.appendChild(bar);
        document.body.appendChild(progress);
        
        return { progress, label, fill };
    }

    static updateProgress(current, total, label) {
        const fill = document.getElementById("media-migration-progress-fill");
        const labelEl = document.getElementById("media-migration-label");
        if (fill && labelEl) {
            const percentage = Math.round((current / total) * 100);
            fill.style.width = percentage + "%";
            labelEl.textContent = `${label} (${current}/${total})`;
        }
    }

    static removeProgressBar() {
        const progress = document.getElementById("media-migration-progress");
        if (progress) {
            progress.remove();
        }
    }

    static async migrateWorld() {
        // Reset stats
        this.migrationStats = {
            actors: 0,
            items: 0,
            journals: 0,
            scenes: 0,
            tokens: 0,
            totalImages: 0
        };

        ui.notifications.info("Starting media migration to WebP...");
        const progressBar = this.createProgressBar();

        // Calculate total entities for progress bar
        const totalEntities = game.actors.size + game.items.size + game.journal.size + game.scenes.size;
        let currentProgress = 0;

        // Migrate Actors
        for (let actor of game.actors) {
            const wasUpdated = await this.migrateEntity(actor);
            if (wasUpdated) this.migrationStats.actors++;
            currentProgress++;
            this.updateProgress(currentProgress, totalEntities, "Migrating entities");
        }

        // Migrate Items
        for (let item of game.items) {
            const wasUpdated = await this.migrateEntity(item);
            if (wasUpdated) this.migrationStats.items++;
            currentProgress++;
            this.updateProgress(currentProgress, totalEntities, "Migrating entities");
        }

        // Migrate Journal Entries
        for (let journal of game.journal) {
            if (journal.img) {
                const newPath = await this.checkAndMigrateImage(journal.img);
                if (newPath !== journal.img) {
                    await journal.update({ 'img': newPath });
                    this.migrationStats.journals++;
                }
            }
            currentProgress++;
            this.updateProgress(currentProgress, totalEntities, "Migrating entities");
        }

        // Migrate Scenes
        for (let scene of game.scenes) {
            let sceneUpdated = false;
            
            // Handle scene background
            if (scene.background?.src) {
                const newBgPath = await this.checkAndMigrateImage(scene.background.src);
                if (newBgPath !== scene.background.src) {
                    await scene.update({ 'background.src': newBgPath });
                    sceneUpdated = true;
                }
            }

            // Handle scene thumbnail
            if (scene.thumb) {
                const newThumbPath = await this.checkAndMigrateImage(scene.thumb);
                if (newThumbPath !== scene.thumb) {
                    await scene.update({ 'thumb': newThumbPath });
                    sceneUpdated = true;
                }
            }

            // Migrate tokens in the scene
            for (let token of scene.tokens) {
                if (token.texture?.src) {
                    const newTokenPath = await this.checkAndMigrateImage(token.texture.src);
                    if (newTokenPath !== token.texture.src) {
                        await token.update({ 'texture.src': newTokenPath });
                        this.migrationStats.tokens++;
                    }
                }
            }
            
            if (sceneUpdated) this.migrationStats.scenes++;
            currentProgress++;
            this.updateProgress(currentProgress, totalEntities, "Migrating entities");
        }

        // Remove progress bar
        this.removeProgressBar();

        // Create chat message with results
        const chatContent = `
            <h3>Media Migration Complete</h3>
            <p>The following entities were updated to use WebP images:</p>
            <ul>
                <li>${this.migrationStats.actors} Actors</li>
                <li>${this.migrationStats.items} Items</li>
                <li>${this.migrationStats.journals} Journal Entries</li>
                <li>${this.migrationStats.scenes} Scenes</li>
                <li>${this.migrationStats.tokens} Tokens</li>
            </ul>
            <p><strong>Total images migrated to WebP: ${this.migrationStats.totalImages}</strong></p>
        `;

        ChatMessage.create({
            content: chatContent,
            whisper: [game.user.id]
        });

        ui.notifications.success("Media migration to WebP complete!");
    }
}

Hooks.once('ready', () => {
    // Register the module menu
    game.settings.registerMenu(MediaMigration.MODULE_ID, 'mediaMigrationMenu', {
        name: 'Media Migration',
        label: 'Media Migration',
        hint: 'Convert image references to use WebP versions where available',
        icon: 'fas fa-images',
        type: MediaMigrationForm,
        restricted: true
    });
});

class MediaMigrationForm extends FormApplication {
    static get defaultOptions() {
        return mergeObject(super.defaultOptions, {
            id: "media-migration-form",
            title: "Media Migration",
            template: `modules/media-migration/templates/migration-form.html`,
            width: 400,
            height: 'auto',
            classes: ['media-migration']
        });
    }

    getData(options={}) {
        return {
            content: `<p>This will scan through all entities in your world and update image references to use WebP versions where available.</p>
                     <p>It is recommended to:</p>
                     <ol>
                         <li>Create a backup of your world</li>
                         <li>Run the Media Optimizer first</li>
                         <li>Then run this migration</li>
                     </ol>
                     <p>Click "Begin Migration" to start the process.</p>`
        };
    }

    activateListeners(html) {
        super.activateListeners(html);
    }

    async _updateObject(event, formData) {
        await MediaMigration.migrateWorld();
    }
} 

/* ============================================================
 * Broken Image Link Repair  (added 2026-06-13)
 * Re-points image references whose file has moved/is missing to the
 * file's current on-disk location. Only ever rewrites BROKEN paths,
 * so working images are never touched.
 * Self-contained; reuses MediaMigration's progress bar helpers.
 * ============================================================ */
class BrokenLinkRepair {
    static MODULE_ID = 'media-migration';
    static _modIndex = new Map();   // modId -> {paths:Set<normFull>, byBase:Map<normBase,[rawFull]>}
    static _globalIndex = null;     // {byBase:Map}

    static _norm(p) { try { return decodeURIComponent(String(p)).toLowerCase(); } catch (e) { return String(p).toLowerCase(); } }
    static _base(p) { return String(p).split('?')[0].split('/').pop(); }
    static _isImage(p) { return typeof p === 'string' && /\.(webp|png|jpe?g|gif|svg|bmp|tiff?|avif)$/i.test(p.split('?')[0]); }
    static _esc(s) { return String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

    static async _browseAll(target) {
        const out = [];
        const stack = [target];
        let guard = 0;
        while (stack.length && guard++ < 5000) {
            const dir = stack.pop();
            let res;
            try { res = await FilePicker.browse('data', dir); }
            catch (e) { continue; }
            for (const f of (res.files || [])) out.push(f);
            for (const d of (res.dirs || [])) stack.push(d);
        }
        return out;
    }

    static async _getModuleIndex(modId) {
        if (this._modIndex.has(modId)) return this._modIndex.get(modId);
        const files = await this._browseAll(`modules/${modId}`);
        const paths = new Set();
        const byBase = new Map();
        for (const f of files) {
            paths.add(this._norm(f));
            const b = this._norm(this._base(f));
            if (!byBase.has(b)) byBase.set(b, []);
            byBase.get(b).push(f);
        }
        const idx = { paths, byBase };
        this._modIndex.set(modId, idx);
        return idx;
    }

    static async _getGlobalIndex() {
        if (this._globalIndex) return this._globalIndex;
        const byBase = new Map();
        let root;
        try { root = await FilePicker.browse('data', 'modules'); } catch (e) { root = { dirs: [] }; }
        for (const modDir of (root.dirs || [])) {
            const files = await this._browseAll(modDir);
            for (const f of files) {
                const b = this._norm(this._base(f));
                if (!byBase.has(b)) byBase.set(b, []);
                byBase.get(b).push(f);
            }
        }
        this._globalIndex = { byBase };
        return this._globalIndex;
    }

    static _ctxTokens(ctx) {
        return String(ctx || '').toLowerCase().split(/[^a-z0-9]+/).filter(t => t.length > 2);
    }
    static _pickBest(candidates, ctx) {
        const toks = this._ctxTokens(ctx);
        let best = candidates[0], score = -1;
        for (const c of candidates) {
            const hay = c.toLowerCase();
            let s = 0;
            for (const t of toks) if (hay.includes(t)) s++;
            if (s > score) { score = s; best = c; }
        }
        return { best, score };
    }

    // -> {action:'ok'|'fixed'|'guessed'|'unmatched'|'skip', newPath?, note?, nonModule?}
    static async resolve(path, ctx, deep) {
        if (!this._isImage(path)) return { action: 'skip' };
        if (!path.startsWith('modules/')) return { action: 'skip', nonModule: true };
        const modId = path.split('/')[1];
        if (!modId) return { action: 'skip' };
        const idx = await this._getModuleIndex(modId);
        if (idx.paths.has(this._norm(path))) return { action: 'ok' };            // file exists -> not broken
        const b = this._norm(this._base(path));
        const hits = idx.byBase.get(b);
        if (hits && hits.length === 1) return { action: 'fixed', newPath: hits[0] };
        if (hits && hits.length > 1) {
            const { best, score } = this._pickBest(hits, ctx);
            return { action: 'guessed', newPath: best, note: `${hits.length} candidates in ${modId}, score ${score}` };
        }
        if (deep) {
            const g = await this._getGlobalIndex();
            const gh = g.byBase.get(b);
            if (gh && gh.length === 1) return { action: 'fixed', newPath: gh[0] };
            if (gh && gh.length > 1) {
                const { best, score } = this._pickBest(gh, ctx);
                return { action: 'guessed', newPath: best, note: `GLOBAL ${gh.length} candidates, score ${score}` };
            }
        }
        return { action: 'unmatched' };
    }

    static async repairWorld(deep) {
        const report = { fixed: [], guessed: [], unmatched: [], nonModule: 0 };
        ui.notifications.info('Scanning for broken image links…');
        MediaMigration.createProgressBar();
        const total = (game.actors.size + game.items.size + game.journal.size + game.scenes.size) || 1;
        let cur = 0;
        const tick = (label) => { cur++; MediaMigration.updateProgress(cur, total, label); };

        const handle = async (path, ctx, apply) => {
            if (!path) return;
            let r;
            try { r = await this.resolve(path, ctx, deep); }
            catch (e) { console.error('MediaMigration | resolve error', path, e); return; }
            if (r.action === 'fixed' || r.action === 'guessed') {
                try { await apply(r.newPath); } catch (e) { console.error('MediaMigration | update error', path, e); return; }
                (r.action === 'fixed' ? report.fixed : report.guessed).push({ from: path, to: r.newPath, ctx, note: r.note });
            } else if (r.action === 'unmatched') {
                report.unmatched.push({ path, ctx });
            } else if (r.nonModule) {
                report.nonModule++;
            }
        };

        // World items
        for (const item of game.items) {
            await handle(item.img, item.name, np => item.update({ img: np }));
            tick('Items');
        }
        // Actors: portrait, prototype token, and every embedded item
        for (const actor of game.actors) {
            await handle(actor.img, actor.name, np => actor.update({ img: np }));
            if (actor.prototypeToken?.texture?.src)
                await handle(actor.prototypeToken.texture.src, actor.name, np => actor.update({ 'prototypeToken.texture.src': np }));
            for (const item of actor.items)
                await handle(item.img, `${actor.name}: ${item.name}`, np => item.update({ img: np }));
            tick('Actors');
        }
        // Journals: entry image, image pages, and <img> in text pages
        for (const j of game.journal) {
            await handle(j.img, j.name, np => j.update({ img: np }));
            for (const page of (j.pages ?? [])) {
                if (page.type === 'image' && page.src)
                    await handle(page.src, `${j.name}: ${page.name}`, np => page.update({ src: np }));
                if (page.type === 'text' && page.text?.content && page.text.content.includes('<img')) {
                    let html = page.text.content, changed = false;
                    const srcs = [...new Set([...html.matchAll(/<img[^>]+src\s*=\s*["']([^"']+)["']/gi)].map(m => m[1]))];
                    for (const src of srcs) {
                        let r; try { r = await this.resolve(src, j.name, deep); } catch (e) { continue; }
                        if (r.action === 'fixed' || r.action === 'guessed') {
                            html = html.split(src).join(r.newPath); changed = true;
                            (r.action === 'fixed' ? report.fixed : report.guessed).push({ from: src, to: r.newPath, ctx: `${j.name} (journal text)` });
                        } else if (r.action === 'unmatched') {
                            report.unmatched.push({ path: src, ctx: `${j.name} (journal text)` });
                        }
                    }
                    if (changed) { try { await page.update({ 'text.content': html }); } catch (e) { console.error('MediaMigration | page update error', e); } }
                }
            }
            tick('Journals');
        }
        // Scenes: background, foreground, placed tokens
        for (const s of game.scenes) {
            if (s.background?.src) await handle(s.background.src, s.name, np => s.update({ 'background.src': np }));
            if (s.foreground) await handle(s.foreground, s.name, np => s.update({ foreground: np }));
            for (const t of s.tokens) {
                if (t.texture?.src) await handle(t.texture.src, t.name || s.name, np => t.update({ 'texture.src': np }));
            }
            tick('Scenes');
        }

        MediaMigration.removeProgressBar();

        console.log('MediaMigration | Broken link repair report', report);
        const E = this._esc.bind(this), B = this._base.bind(this);
        const out = [];
        out.push(`<h3>Broken Image Link Repair</h3>`);
        out.push(`<p><b>${report.fixed.length}</b> repaired &middot; <b>${report.guessed.length}</b> best-guessed &middot; <b>${report.unmatched.length}</b> unmatched${report.nonModule ? ` &middot; ${report.nonModule} non-module skipped` : ''}.</p>`);
        if (report.guessed.length) {
            out.push(`<details><summary><b>Best-guessed — verify (${report.guessed.length})</b></summary><ul style="max-height:200px;overflow:auto">`);
            for (const g of report.guessed.slice(0, 60)) out.push(`<li>${E(B(g.from))} → <code>${E(g.to)}</code><br><i>${E(g.ctx)}</i></li>`);
            if (report.guessed.length > 60) out.push(`<li>…and ${report.guessed.length - 60} more (console)</li>`);
            out.push(`</ul></details>`);
        }
        if (report.unmatched.length) {
            out.push(`<details><summary><b>Couldn't match (${report.unmatched.length})</b></summary><ul style="max-height:200px;overflow:auto">`);
            for (const u of report.unmatched.slice(0, 60)) out.push(`<li>${E(u.path)}<br><i>${E(u.ctx)}</i></li>`);
            if (report.unmatched.length > 60) out.push(`<li>…and ${report.unmatched.length - 60} more (console)</li>`);
            out.push(`</ul></details>`);
        }
        out.push(`<p><small>Full lists in the browser console (F12).</small></p>`);
        await ChatMessage.create({ content: out.join(''), whisper: [game.user.id] });
        ui.notifications.success(`Repair complete: ${report.fixed.length} fixed, ${report.guessed.length} guessed, ${report.unmatched.length} unmatched.`);
        return report;
    }
}

class BrokenLinkRepairForm extends FormApplication {
    static get defaultOptions() {
        return mergeObject(super.defaultOptions, {
            id: 'broken-link-repair-form',
            title: 'Repair Broken Image Paths',
            template: 'modules/media-migration/templates/repair-form.html',
            width: 460,
            height: 'auto',
            classes: ['media-migration']
        });
    }
    getData() { return {}; }
    async _updateObject(event, formData) {
        await BrokenLinkRepair.repairWorld(!!formData.deepSearch);
    }
}

Hooks.once('ready', () => {
    game.settings.registerMenu(BrokenLinkRepair.MODULE_ID, 'brokenLinkRepairMenu', {
        name: 'Repair Broken Image Paths',
        label: 'Repair Broken Image Paths',
        hint: "Find image references whose file is missing (blank squares) and re-point them to the file's current location.",
        icon: 'fas fa-link-slash',
        type: BrokenLinkRepairForm,
        restricted: true
    });
});
