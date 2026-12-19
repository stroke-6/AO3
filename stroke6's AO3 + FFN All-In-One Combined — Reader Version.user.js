// ==UserScript==
// @name         stroke6's AO3 + FFN All-In-One Combined — Reader Version
// @namespace    http://tampermonkey.net/
// @version      1.14.1
// @description  Combined bundle of 12 user scripts: AO3 enhancements + FanFiction.net Enhanced Reader
// @author       stroke6
// @license      MIT
// @run-at       document-start
//
// @match        https://archiveofourown.org/*
//
// @match        https://www.fanfiction.net/s/*
// @match        https://fanfiction.net/s/*
// @match        https://m.fanfiction.net/s/*
// @match        https://www.fanfiction.net/story/story_preview.php*
// @match        https://fanfiction.net/story/story_preview.php*
// @match        https://m.fanfiction.net/story/story_preview.php*
// @match        https://www.fanfiction.net/~stroke6*
// @match        https://fanfiction.net/~stroke6*
// @match        https://m.fanfiction.net/~stroke6*
// @match        https://www.fanfiction.net/u/15463812*
// @match        https://fanfiction.net/u/15463812*
// @match        https://m.fanfiction.net/u/15463812*
//
// @updateURL    https://stroke-6.github.io/AO3/stroke6%27s%20AO3%20%2B%20FFN%20All-In-One%20Combined%20%E2%80%94%20Reader%20Version.user.js
// @downloadURL  https://stroke-6.github.io/AO3/stroke6%27s%20AO3%20%2B%20FFN%20All-In-One%20Combined%20%E2%80%94%20Reader%20Version.user.js

// @grant        GM_xmlhttpRequest
// @connect      translate.googleapis.com
// @connect      api.github.com
// ==/UserScript==

/*
 * Combined Tampermonkey script bundle. Each script lives in its own IIFE and only
 * runs when location.href matches its original target URL(s). To disable a
 * single module, wrap its IIFE in `if (false) { ... }` or comment it out. 
 * Or delete it, who am I to tell you how to live your life...?
 *
 * Bundled modules:
 *   1. AO3 Indra and Extra Kanji & Title Font Picker 
 *   2. AO3 Story Image Display
 *   3. AO3 Add Updated Bookmarks Link
 *   4. AO3 Direct Chapter Index and List Button (Entire Website)
 *   5. Page Style (AO3 + FFN): fonts, size, indent, spacing, single/double page, background
 *   6. FanFiction.net Enhanced Reader
 *   7. FanFiction.net Kanji Title (Indra + Indra: Extra)
 *   8. FanFiction.net Illustrations (Crimson Horizons/FTRWL)
 *   9. AO3 Illustrations from GitHub (replaces lensdump images on AO3 work in case)
 *  10. FanFiction.net Profile Shelf (EPUB + MOBI downloads + "My Links" to stroke-6.github.io)
 *  11. Crimson Horizons Kanji Animations (AO3 + FFN)
 *  12. FanFiction.net Chapter Map (Crimson Horizons kanji images, title colours, brush strokes)
 */

(function bundleRoot() {
    'use strict';

    const here = () => location.href;
    const onUrl = (re) => re.test(location.href);

    function whenReady(fn) {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', fn, { once: true });
        } else {
            fn();
        }
    }

    // URL predicates --------------------------------------------------------
    const isCrimsonWork    = () => onUrl(/^https:\/\/archiveofourown\.org\/works\/(39294225|42794847)(\/|\?|$)/);
    const isStroke6User    = () => onUrl(/^https:\/\/archiveofourown\.org\/users\/stroke6(\/|\?|$)/);
    const isAnyAO3Page     = () => onUrl(/^https:\/\/archiveofourown\.org\//);
    const isAO3WorkPage    = () => onUrl(/^https:\/\/archiveofourown\.org\/works\//);
    const isAO3WorkOrChap  = () => onUrl(/^https:\/\/archiveofourown\.org\/(works|chapters)\//);
    const isAO3WordCountTarget = () => {
        const path = location.pathname;
        return /\/navigate\/?$/.test(path) || /\/chapters\/\d+\/?$/.test(path);
    };
    const isTargetedFFNStory = () => onUrl(/^https?:\/\/(www\.|m\.)?fanfiction\.net\/s\/(14312002|14396658|14163903|14095149|14285217)\//);
    const isFFNKanjiTitleStory = () => onUrl(/^https?:\/\/(www\.|m\.)?fanfiction\.net\/s\/(14095149|14163903)\//);
    const isFFNStroke6Profile = () => onUrl(/^https?:\/\/(www\.|m\.)?fanfiction\.net\/(~stroke6|u\/15463812)(\/|\?|#|$)/i);
    // Live chapters, plus the author's story previews
    // (/story/story_preview.php?storyid=14312002&chapter=85).
    const isFFNIllustrationStory = () =>
        onUrl(/^https?:\/\/(www\.|m\.)?fanfiction\.net\/s\/(14312002|14396658)\//) ||
        onUrl(/^https?:\/\/(www\.|m\.)?fanfiction\.net\/story\/story_preview\.php\?(?:[^#]*&)?storyid=(14312002|14396658)(?!\d)/);

    // Illustration hosting (GitHub Pages) — one folder per story. Used by the
    // i/ buttons (module 6) and the inline illustrations (module 8).
    // Named s/ e/ h/ eh/ images always come from CH-Illustrations.
    const ILLUS_ROOT = 'https://stroke-6.github.io/AO3/images/';
    const ILLUS_FOLDERS = {
        '14312002': 'CH-Illustrations',         // Crimson Horizons
        '14396658': 'FTRWL-Illustrations',      // From the Ring, With Love
        '14095149': 'Indra-Illustrations',      // Indra
        '14163903': 'IndraExtra-Illustrations', // Indra: Extra
        '14285217': 'ITQCOTHO-Illustrations',   // In the Quiet Confines of the Hokage's Office
    };
    const NAMED_ILLUS_FOLDER = 'CH-Illustrations';
    const ILLUS_EXTS = ['png', 'jpg', 'jpeg', 'webp', 'gif'];
    const ILLUS_HAS_EXT = /\.(png|jpe?g|webp|gif)$/i;

    function ffnStoryId() {
        const m = location.href.match(/fanfiction\.net\/s\/(\d+)/) || location.href.match(/[?&]storyid=(\d+)/);
        return m ? m[1] : '';
    }

    // This story's illustration folder URL, or null if it has none.
    function illustrationBase() {
        const folder = ILLUS_FOLDERS[ffnStoryId()];
        return folder ? ILLUS_ROOT + folder + '/' : null;
    }

    // Resolve an image name ("bFH8cc", "bFH8cc.jpg", "87 — Extra — Bruises")
    // to a working URL in `folder` (default: this story's folder). No
    // extension → .png first, then the other formats, tried in order.
    // Resolves to null if none load.
    function findIllustrationUrl(name, folder) {
        const base = folder ? ILLUS_ROOT + folder + '/' : illustrationBase();
        if (!base) return Promise.resolve(null);
        const urls = ILLUS_HAS_EXT.test(name)
            ? [base + encodeURIComponent(name)]
            : ILLUS_EXTS.map((ext) => base + encodeURIComponent(name) + '.' + ext);

        const probe = (url, timeoutMs = 10000) => new Promise((resolve) => {
            const img = new Image();
            const timer = setTimeout(() => { try { img.src = ''; } catch (_) {} resolve(false); }, timeoutMs);
            img.onload = () => { clearTimeout(timer); resolve((img.naturalWidth || 0) > 0); };
            img.onerror = () => { clearTimeout(timer); resolve(false); };
            img.src = url;
        });

        return (async () => {
            for (const u of urls) if (await probe(u)) return u;
            return null;
        })();
    }


    // =====================================================================
    // MODULE 1 — Indra and Extra Kanji & Title Font Picker
    // Original @match: /works/39294225*, /works/42794847*
    // =====================================================================
    if (isCrimsonWork()) (function moduleCrimsonHorizons() {
        // ---- Theme colour -------------------------------------------------------
        const THEME_COLOR = window.location.href.includes('/works/39294225')
            ? 'rgb(106, 85, 124)'
            : 'rgb(137, 70, 87)';
        const THEME_SHADOW = window.location.href.includes('/works/39294225')
            ? 'rgba(106, 85, 124, 0.2)'
            : 'rgba(137, 70, 87, 0.2)';

        // ---- Font catalog -------------------------------------------------------
        const KANJI_FONTS = [
            { label: 'System (default)',              family: 'serif',           googleName: null,             titleIdx: 0 },
            { label: 'Yuji Mai (wet cursive brush)',  family: 'Yuji Mai',        googleName: 'Yuji+Mai',       titleIdx: 1 },
            { label: 'Yuji Syuku (formal brush)',     family: 'Yuji Syuku',      googleName: 'Yuji+Syuku',     titleIdx: 2 },
            { label: 'Yuji Boku (dry brush)',         family: 'Yuji Boku',       googleName: 'Yuji+Boku',      titleIdx: 3 },
            { label: 'Klee One (handwritten)',        family: 'Klee One',        googleName: 'Klee+One',       titleIdx: 4 },
            { label: 'Shippori Mincho (literary)',    family: 'Shippori Mincho', googleName: 'Shippori+Mincho',titleIdx: 5 },
            { label: 'Noto Serif JP (clean mincho)',  family: 'Noto Serif JP',   googleName: 'Noto+Serif+JP',  titleIdx: 6 },
            { label: 'Hina Mincho (delicate)',        family: 'Hina Mincho',     googleName: 'Hina+Mincho',    titleIdx: 7 },
            { label: 'Kaisei Decol (warm serif)',     family: 'Kaisei Decol',    googleName: 'Kaisei+Decol',   titleIdx: 8 },
            { label: 'Zen Kurenaido (handwritten)',   family: 'Zen Kurenaido',   googleName: 'Zen+Kurenaido',  titleIdx: 9 },
        ];

        const TITLE_FONTS = [
            { label: 'System (default)',                  family: null,                  googleName: null },
            { label: 'Cormorant Garamond (calligraphic)', family: 'Cormorant Garamond',  googleName: 'Cormorant+Garamond:ital,wght@0,400;0,600;1,400' },
            { label: 'Cormorant SC (formal small caps)',  family: 'Cormorant SC',        googleName: 'Cormorant+SC:wght@400;600' },
            { label: 'IM Fell English (inky, rough)',     family: 'IM Fell English',     googleName: 'IM+Fell+English:ital@0;1' },
            { label: 'Caveat (handwritten)',              family: 'Caveat',              googleName: 'Caveat:wght@400;600' },
            { label: 'EB Garamond (literary serif)',      family: 'EB Garamond',         googleName: 'EB+Garamond:ital,wght@0,400;0,600;1,400' },
            { label: 'Noto Serif (clean serif)',          family: 'Noto Serif',          googleName: 'Noto+Serif:ital,wght@0,400;0,700;1,400' },
            { label: 'Cormorant (delicate serif)',        family: 'Cormorant',           googleName: 'Cormorant:ital,wght@0,400;0,600;1,400' },
            { label: 'Lora (warm reading serif)',         family: 'Lora',                googleName: 'Lora:ital,wght@0,400;0,600;1,400' },
            { label: 'Indie Flower (casual hand)',        family: 'Indie Flower',        googleName: 'Indie+Flower' },
        ];

        // ---- Preload all Google Fonts ------------------------------------------
        const allGoogleFamilies = [...KANJI_FONTS, ...TITLE_FONTS]
            .filter(f => f.googleName)
            .map(f => `family=${f.googleName}`)
            .join('&');

        const fontLink = document.createElement('link');
        fontLink.rel = 'stylesheet';
        fontLink.href = `https://fonts.googleapis.com/css2?${allGoogleFamilies}&display=swap`;
        document.documentElement.appendChild(fontLink);

        // ---- Style tags --------------------------------------------------------
        const kanjiStyleTag = document.createElement('style');
        kanjiStyleTag.id = 'kanji-font-override';
        document.documentElement.appendChild(kanjiStyleTag);

        const titleStyleTag = document.createElement('style');
        titleStyleTag.id = 'title-font-override';
        document.documentElement.appendChild(titleStyleTag);

        function applyKanjiFont(family) {
            kanjiStyleTag.textContent = `
                #workskin .chapter .preface.group::before {
                    font-family: "${family}", Meiryo, Osaka, sans-serif !important;
                    opacity: 0;
                }
                #workskin .chapter .preface.group.kft-animating::before {
                    position: absolute !important;
                    opacity: 0 !important;
                }
                #workskin .chapter .preface.group.kft-done::before {
                    opacity: 1 !important;
                }
                .kft-kanji-overlay {
                    writing-mode: vertical-rl;
                    text-orientation: upright;
                    color: ${THEME_COLOR};
                    font-size: 2.5em;
                    font-weight: 200;
                    font-family: "${family}", Meiryo, Osaka, sans-serif;
                    letter-spacing: 0.15em;
                    text-shadow: 3px 2px 3px ${THEME_SHADOW};
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    white-space: pre;
                    position: relative;
                    left: 50%;
                    transform: translateX(-50%);
                    width: fit-content;
                }
            `;
        }

        function applyTitleFont(family) {
            if (!family) { titleStyleTag.textContent = ''; return; }
            titleStyleTag.textContent = `
                #workskin .chapter .preface.group h3.title,
                #workskin .chapter .preface.group h3.title a {
                    font-family: "${family}", serif !important;
                }
            `;
        }

        const savedKanjiIdx = parseInt(localStorage.getItem('kft-last-idx') || '0', 10);
        const initialKanjiIdx = isNaN(savedKanjiIdx)
            ? 0
            : Math.max(0, Math.min(savedKanjiIdx, KANJI_FONTS.length - 1));

        const savedTitleRaw = localStorage.getItem('kft-title-idx');
        const savedTitleExplicit = savedTitleRaw !== null;
        let initialTitleIdx;
        if (savedTitleExplicit) {
            const parsed = parseInt(savedTitleRaw, 10);
            initialTitleIdx = isNaN(parsed)
                ? KANJI_FONTS[initialKanjiIdx].titleIdx
                : Math.max(0, Math.min(parsed, TITLE_FONTS.length - 1));
        } else {
            initialTitleIdx = KANJI_FONTS[initialKanjiIdx].titleIdx;
        }

        applyKanjiFont(KANJI_FONTS[initialKanjiIdx].family);
        applyTitleFont(TITLE_FONTS[initialTitleIdx].family);

        function getKanjiContent(prefaceEl) {
            const cs = window.getComputedStyle(prefaceEl, '::before');
            let content = cs.content || '';
            if (content === 'none' || content === 'normal') return '';
            if ((content.startsWith('"') && content.endsWith('"')) ||
                (content.startsWith("'") && content.endsWith("'"))) {
                content = content.slice(1, -1);
            }
            content = content
                .replace(/\\A\s?/g, '\n')
                .replace(/\\([0-9a-fA-F]{1,6})\s?/g, (_, hex) =>
                    String.fromCodePoint(parseInt(hex, 16))
                );
            return content;
        }

        function animateKanji(prefaceEl) {
            if (!prefaceEl) return;
            const kanjiText = getKanjiContent(prefaceEl);
            if (!kanjiText.trim()) return;

            const old = prefaceEl.querySelector('.kft-kanji-overlay');
            if (old) old.remove();
            prefaceEl.classList.remove('kft-done');

            const overlay = document.createElement('span');
            overlay.className = 'kft-kanji-overlay';
            overlay.setAttribute('aria-hidden', 'true');
            overlay.style.pointerEvents = 'none';

            const inner = document.createElement('span');
            inner.style.display = 'inline-block';
            inner.style.writingMode = 'inherit';
            inner.style.textOrientation = 'inherit';
            inner.style.whiteSpace = 'inherit';

            const chars = Array.from(kanjiText);
            const fragment = document.createDocumentFragment();
            for (const ch of chars) {
                if (ch === '\n') {
                    fragment.appendChild(document.createElement('br'));
                } else if (/\s/.test(ch)) {
                    fragment.appendChild(document.createTextNode(ch));
                } else {
                    const s = document.createElement('span');
                    s.className = 'kft-letter';
                    s.style.display = 'inline-block';
                    s.style.opacity = '0';
                    s.textContent = ch;
                    fragment.appendChild(s);
                }
            }
            inner.appendChild(fragment);
            overlay.appendChild(inner);
            prefaceEl.insertBefore(overlay, prefaceEl.firstChild);
            prefaceEl.classList.add('kft-animating');

            const letters = overlay.querySelectorAll('.kft-letter');
            const perCharDelay = 70;
            const charDuration = 950;
            let lastAnimation = null;

            letters.forEach((el, i) => {
                const anim = el.animate(
                    [
                        { transform: 'scale(4)', opacity: 0 },
                        { transform: 'scale(1)', opacity: 1 },
                    ],
                    {
                        duration: charDuration,
                        delay: perCharDelay * i,
                        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
                        fill: 'forwards',
                    }
                );
                if (i === letters.length - 1) lastAnimation = anim;
            });

            const handoff = () => {
                requestAnimationFrame(() => {
                    if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
                    prefaceEl.classList.remove('kft-animating');
                    prefaceEl.classList.add('kft-done');
                });
            };

            if (lastAnimation) {
                lastAnimation.addEventListener('finish', handoff, { once: true });
            } else {
                handoff();
            }
        }

        function triggerAnimationOnAllPrefaces() {
            const prefaces = document.querySelectorAll('#workskin .chapter .preface.group');
            prefaces.forEach(animateKanji);
        }

        function injectPicker() {
            const navList = document.querySelector('ul.work.navigation.actions');
            if (!navList) return false;
            if (document.getElementById('kanji-font-picker-li')) return true;

            let currentKanjiIdx = initialKanjiIdx;
            let currentTitleIdx = initialTitleIdx;
            let titleIsExplicit = savedTitleExplicit;

            const li = document.createElement('li');
            li.className = 'kanji-font';
            li.id = 'kanji-font-picker-li';
            li.innerHTML = `
                <button class="collapsed kft-button">Fonts</button>
                <ul class="expandable secondary hidden kft-menu">
                    <li class="kft-row">
                        <span class="kft-label">Kanji</span>
                        <select class="kft-select kft-kanji-select">
                            ${KANJI_FONTS.map((f, i) => `<option value="${i}"${i === currentKanjiIdx ? ' selected' : ''}>${f.label}</option>`).join('')}
                        </select>
                    </li>
                    <li class="kft-row">
                        <span class="kft-label">Title <span class="kft-hint">(auto-paired)</span></span>
                        <select class="kft-select kft-title-select">
                            ${TITLE_FONTS.map((f, i) => `<option value="${i}"${i === currentTitleIdx ? ' selected' : ''}>${f.label}</option>`).join('')}
                        </select>
                    </li>
                    <li class="kft-divider"></li>
                    <li class="kft-row kft-actions">
                        <a href="#" class="kft-action kft-reset-pairing">↺ Reset title to suggested pairing</a>
                        <a href="#" class="kft-action kft-replay">▶ Replay kanji animation</a>
                    </li>
                </ul>
            `;

            const bookmarkLi = navList.querySelector('li.bookmark');
            if (bookmarkLi) navList.insertBefore(li, bookmarkLi);
            else navList.appendChild(li);

            if (!document.getElementById('kft-styles')) {
                const styleUI = document.createElement('style');
                styleUI.id = 'kft-styles';
                styleUI.textContent = `
                    #kanji-font-picker-li { position: relative; }
                    #kanji-font-picker-li .kft-menu {
                        min-width: 300px;
                        position: absolute;
                        z-index: 1000;
                        right: auto;
                        left: auto;
                    }
                    .kft-row {
                        display: flex;
                        align-items: center;
                        gap: 8px;
                        padding: 5px 8px;
                    }
                    .kft-actions {
                        flex-direction: column;
                        align-items: flex-start;
                        gap: 2px;
                    }
                    .kft-label {
                        font-size: 0.85em;
                        opacity: 0.7;
                        white-space: nowrap;
                        min-width: 36px;
                    }
                    .kft-hint {
                        font-weight: normal;
                        font-size: 0.9em;
                        opacity: 0.7;
                    }
                    .kft-select {
                        flex: 1;
                        font-size: 0.85em;
                        cursor: pointer;
                    }
                    .kft-action {
                        display: block;
                        padding: 2px 0;
                        font-size: 0.85em;
                    }
                    .kft-divider {
                        height: 1px;
                        background: rgba(0,0,0,0.1);
                        margin: 4px 0;
                        pointer-events: none;
                    }
                `;
                document.documentElement.appendChild(styleUI);
            }

            const button = li.querySelector('.kft-button');
            const menu = li.querySelector('.kft-menu');
            const kanjiSelect = li.querySelector('.kft-kanji-select');
            const titleSelect = li.querySelector('.kft-title-select');
            const resetBtn = li.querySelector('.kft-reset-pairing');
            const replayBtn = li.querySelector('.kft-replay');

            button.addEventListener('click', (e) => {
                e.preventDefault();
                const collapsed = button.classList.toggle('collapsed');
                menu.classList.toggle('hidden', collapsed);
            });

            kanjiSelect.addEventListener('change', () => {
                const idx = parseInt(kanjiSelect.value, 10);
                currentKanjiIdx = idx;
                applyKanjiFont(KANJI_FONTS[idx].family);
                localStorage.setItem('kft-last-idx', idx);

                if (!titleIsExplicit) {
                    const newTitleIdx = KANJI_FONTS[idx].titleIdx;
                    currentTitleIdx = newTitleIdx;
                    titleSelect.value = String(newTitleIdx);
                    applyTitleFont(TITLE_FONTS[newTitleIdx].family);
                }

                if (document.fonts && document.fonts.ready) {
                    document.fonts.ready.then(() => triggerAnimationOnAllPrefaces());
                } else {
                    triggerAnimationOnAllPrefaces();
                }
            });

            titleSelect.addEventListener('change', () => {
                const idx = parseInt(titleSelect.value, 10);
                currentTitleIdx = idx;
                titleIsExplicit = true;
                applyTitleFont(TITLE_FONTS[idx].family);
                localStorage.setItem('kft-title-idx', idx);
            });

            resetBtn.addEventListener('click', (e) => {
                e.preventDefault();
                titleIsExplicit = false;
                localStorage.removeItem('kft-title-idx');
                const pairedIdx = KANJI_FONTS[currentKanjiIdx].titleIdx;
                currentTitleIdx = pairedIdx;
                titleSelect.value = String(pairedIdx);
                applyTitleFont(TITLE_FONTS[pairedIdx].family);
            });

            replayBtn.addEventListener('click', (e) => {
                e.preventDefault();
                triggerAnimationOnAllPrefaces();
                button.classList.add('collapsed');
                menu.classList.add('hidden');
            });

            document.addEventListener('click', (e) => {
                if (!li.contains(e.target) && !menu.classList.contains('hidden')) {
                    button.classList.add('collapsed');
                    menu.classList.add('hidden');
                }
            });

            return true;
        }

        function tryBoot() {
            const pickerInjected = injectPicker();
            const prefaces = document.querySelectorAll('#workskin .chapter .preface.group');
            if (pickerInjected && prefaces.length > 0) {
                if (document.fonts && document.fonts.ready) {
                    document.fonts.ready.then(() => triggerAnimationOnAllPrefaces());
                } else {
                    triggerAnimationOnAllPrefaces();
                }
                return true;
            }
            return false;
        }

        if (!tryBoot()) {
            const observer = new MutationObserver(() => {
                if (tryBoot()) observer.disconnect();
            });
            observer.observe(document.documentElement, { childList: true, subtree: true });
            setTimeout(() => observer.disconnect(), 10000);
        }
    })();


    // =====================================================================
    // MODULE 2 — AO3 Story Image Display
    // Original @match: /users/stroke6/*, /users/stroke6
    // =====================================================================
    if (isStroke6User()) whenReady(() => (function moduleStoryImageDisplay() {
        const storyData = {
            "Indra": {
                img: "https://stroke-6.github.io/AO3/images/Indra-Illustrations/D8fgtM.png",
                url: "https://archiveofourown.org/works/39294225/chapters/98328066"
            },
            "Indra: Extra": {
                img: "https://stroke-6.github.io/AO3/images/IndraExtra-Illustrations/D8PicP.png",
                url: "https://archiveofourown.org/works/42794847/chapters/107503575"
            },
            "From the Ring, With Love": {
                img: "https://stroke-6.github.io/AO3/images/FTRWL-Illustrations/D8PWHZ.png",
                url: "https://archiveofourown.org/works/59274742/chapters/151165909"
            },
            "Crimson Horizons": {
                img: "https://stroke-6.github.io/AO3/images/CH-Illustrations/D8P25c.png",
                url: "https://archiveofourown.org/works/52616674/chapters/133092478"
            },
            "In the Quiet Confines of the Hokage's Office": {
                img: "https://stroke-6.github.io/AO3/images/ITQCOTHO-Illustrations/DiQ2uH.png",
                url: "https://archiveofourown.org/works/50560177"
            }
        };

        function getStoryDataForTitle(title) {
            const normalized = title.trim().toLowerCase();
            const key = Object.keys(storyData)
                .find(k => k.trim().toLowerCase() === normalized);
            return key ? storyData[key] : null;
        }

        function addImagesToListings() {
            document.querySelectorAll(".work.blurb").forEach(blurb => {
                if (blurb.querySelector(".story-custom-image")) return;
                const titleEl  = blurb.querySelector('h4.heading a[href*="/works/"]');
                const authorEl = blurb.querySelector('h4.heading a[rel="author"]');
                if (!titleEl || !authorEl) return;

                const data = getStoryDataForTitle(titleEl.textContent);
                if (authorEl.textContent.trim() === "stroke6" && data) {
                    const tagsEl = blurb.querySelector(".required-tags");
                    if (tagsEl) addImageToListing(tagsEl, data);
                }
            });
        }

        function addImageToWorkPage() {
            const titleEl  = document.querySelector("h2.title.heading");
            const authorEl = document.querySelector("h3.byline a[rel=\"author\"]");
            if (!titleEl || !authorEl) return;
            const data = getStoryDataForTitle(titleEl.textContent);
            if (authorEl.textContent.trim() === "stroke6" && data) {
                const tagsContainer = document.querySelector("dl.work.meta.group dd.tags");
                if (tagsContainer) addImage(tagsContainer, data);
            }
        }

        function addImageToListing(targetElement, data) {
            const link = document.createElement("a");
            link.href = data.url;
            link.className = "story-custom-image-link";
            const img = document.createElement("img");
            img.src = data.img;
            img.className = "story-custom-image";
            img.style.cssText = `
                max-width:100%;
                max-height:200px;
                display:block;
                margin:10px auto;
                border-radius:8px;
                cursor:pointer;
            `;
            img.onerror = () => link.style.display = "none";
            link.appendChild(img);
            targetElement.insertAdjacentElement("beforebegin", link);
        }

        function addImage(targetElement, data) {
            if (document.querySelector(".story-custom-image")) return;
            const link = document.createElement("a");
            link.href = data.url;
            link.className = "story-custom-image-link";
            const img = document.createElement("img");
            img.src = data.img;
            img.className = "story-custom-image";
            img.style.cssText = `
                max-width:100%;
                height:auto;
                display:block;
                margin:20px auto;
                border-radius:8px;
                cursor:pointer;
            `;
            img.onerror = () => link.style.display = "none";
            link.appendChild(img);
            targetElement.insertAdjacentElement("beforebegin", link);
        }

        function addImageToStory() {
            if (document.querySelector("h2.title.heading")) {
                addImageToWorkPage();
            } else {
                addImagesToListings();
            }
        }

        addImageToStory();

        const observer = new MutationObserver(mutations => {
            for (let m of mutations) {
                if (m.type === "childList" && m.addedNodes.length) {
                    setTimeout(addImageToStory, 100);
                    break;
                }
            }
        });
        observer.observe(document.body, { childList: true, subtree: true });
    })());


    // =====================================================================
    // MODULE 3 — AO3 Add Updated Bookmarks Link
    // Original @match: /users/stroke6*, /users/stroke6
    // =====================================================================
    if (isStroke6User()) whenReady(() => (function moduleAddUpdatedBookmarks() {
        setTimeout(function() {
            const allNavs = document.querySelectorAll('#dashboard ul.navigation');
            let targetNav = null;
            allNavs.forEach(nav => {
                const bookmarkLink = nav.querySelector('a[href*="/bookmarks"]');
                if (bookmarkLink && bookmarkLink.textContent.includes('Bookmarks (')) {
                    targetNav = nav;
                }
            });

            if (targetNav) {
                const bookmarksLink = targetNav.querySelector('a[href*="/bookmarks"]');
                if (bookmarksLink) {
                    const newListItem = document.createElement('li');
                    const newLink = document.createElement('a');
                    newLink.href = 'https://archiveofourown.org/bookmarks?commit=Sort+and+Filter&bookmark_search%5Bsort_column%5D=bookmarkable_date&bookmark_search%5Bother_tag_names%5D=&bookmark_search%5Bother_bookmark_tag_names%5D=&bookmark_search%5Bexcluded_tag_names%5D=&bookmark_search%5Bexcluded_bookmark_tag_names%5D=&bookmark_search%5Bbookmarkable_query%5D=&bookmark_search%5Bbookmark_query%5D=&bookmark_search%5Blanguage_id%5D=&bookmark_search%5Brec%5D=0&bookmark_search%5Bwith_notes%5D=0&user_id=stroke6';
                    newLink.textContent = '→ Updated';
                    newListItem.appendChild(newLink);
                    const bookmarksListItem = bookmarksLink.parentNode;
                    bookmarksListItem.parentNode.insertBefore(newListItem, bookmarksListItem.nextSibling);
                }
            }
        }, 1000);
    })());


    // =====================================================================
    // MODULE 4 — AO3 Direct Chapter Index and List Button (Entire Website)
    // Original @match: /*
    // =====================================================================
    if (isAnyAO3Page()) (function moduleChapterIndexButton() {
        function addButtonOnWorkPage() {
            const navContainer = document.querySelector("#main > ul.work.navigation.actions");
            const workIdMatch = window.location.href.match(/works\/(\d+)/);

            if (navContainer && workIdMatch && workIdMatch[1]) {
                const newButtonItem = document.createElement("li");
                const button = document.createElement("a");
                button.innerHTML = "Go to Chapter Index";
                button.classList.add("button");
                button.style.cursor = "pointer";
                button.href = `https://archiveofourown.org/works/${workIdMatch[1]}/navigate`;
                newButtonItem.appendChild(button);
                navContainer.appendChild(newButtonItem);
            }
        }

        function addButtonOnDashboard() {
            const workElements = document.querySelectorAll('[id^="work_"] ul.actions');
            workElements.forEach(function(workElement) {
                const workId = workElement.closest('[id^="work_"]').id.replace('work_', '');
                if (workId) {
                    const smallButton = document.createElement("a");
                    smallButton.innerHTML = "Chapter Index";
                    smallButton.classList.add("button");
                    smallButton.style.cursor = "pointer";
                    smallButton.href = `https://archiveofourown.org/works/${workId}/navigate`;
                    workElement.appendChild(smallButton);
                }
            });
        }

        function addChapterListLinkToWorksOrBookmarks() {
            const bookmarkElements = document.querySelectorAll('[id^="bookmark_"] dl');
            const workElements = document.querySelectorAll('[id^="work_"] dl');

            bookmarkElements.forEach(function(bookmarkElement) {
                const workLinkEl = bookmarkElement.querySelector('a[href*="/works/"]');
                if (!workLinkEl) return;
                const workIdMatch = workLinkEl.href.match(/works\/(\d+)/);
                if (!workIdMatch) return;
                const workId = workIdMatch[1];
                if (workId) {
                    const chapterListElement = document.createElement("dd");
                    const chapterListLink = document.createElement("a");
                    chapterListLink.innerHTML = "Chapter Index";
                    chapterListLink.href = `https://archiveofourown.org/works/${workId}/navigate`;
                    chapterListLink.style.cursor = "pointer";
                    chapterListElement.appendChild(chapterListLink);
                    bookmarkElement.appendChild(chapterListElement);
                }
            });

            workElements.forEach(function(workElement) {
                const workId = workElement.closest('[id^="work_"]').id.replace('work_', '');
                if (workId) {
                    const chapterListElement = document.createElement("dd");
                    const chapterListLink = document.createElement("a");
                    chapterListLink.innerHTML = "Chapter Index";
                    chapterListLink.href = `https://archiveofourown.org/works/${workId}/navigate`;
                    chapterListLink.style.cursor = "pointer";
                    chapterListElement.appendChild(chapterListLink);
                    workElement.appendChild(chapterListElement);
                }
            });
        }

        function handlePage() {
            const currentURL = window.location.href;
            if (currentURL.includes("/works/")) {
                addButtonOnWorkPage();
                addChapterListLinkToWorksOrBookmarks();
            } else if (currentURL.includes("/collections/")) {
                addButtonOnWorkPage();
                addButtonOnDashboard();
                addChapterListLinkToWorksOrBookmarks();
            } else if (currentURL.includes("/users/")) {
                addButtonOnDashboard();
                addChapterListLinkToWorksOrBookmarks();
            } else if (currentURL.includes("/bookmarks/")) {
                addChapterListLinkToWorksOrBookmarks();
            } else {
                addChapterListLinkToWorksOrBookmarks();
            }
        }

        window.addEventListener('load', handlePage);
    })();


    // =====================================================================
    // MODULE 5 — Page Style (AO3 + all FFN stories)
    // =====================================================================
    const isFFNPageStylePage = () => onUrl(/^https?:\/\/(www\.|m\.)?fanfiction\.net\/s\/\d+/) ||
        onUrl(/^https?:\/\/(www\.|m\.)?fanfiction\.net\/story\/story_preview\.php/);

    if (isAnyAO3Page() || isFFNPageStylePage()) whenReady(() => (function modulePageStyle() {
        const FFN = !isAnyAO3Page();

        const KEY = 'ao3ReaderStyle';
        const defaults = { on: false, font: 'garamond', size: 100, indent: 2, spacing: 0.6, margin: 0, layout: 'off', bg: '#ffffff', shadow: true };
        let stored = {};
        try { stored = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (_) {}
        const s = Object.assign({}, defaults, stored);
        if (FFN) s.layout = 'off';
        const save = () => localStorage.setItem(KEY, JSON.stringify(s));

        const ACCENT = FFN ? '#333399' : '#750705';
        const GAP = 64;

        let ROOT, BOX_SEL, PAGE_SEL, KEEP;
        if (FFN) {
            const root = document.querySelector('#storytext') || document.querySelector('#storycontent') || (() => {
                // Fallback: the element with the most <p> children.
                let best = null, bestCount = 2;
                document.querySelectorAll('p').forEach((p) => {
                    const parent = p.parentElement;
                    if (!parent || parent === best) return;
                    const count = Array.from(parent.children).filter((c) => c.tagName === 'P').length;
                    if (count > bestCount) { best = parent; bestCount = count; }
                });
                return best;
            })();
            if (!root) return;
            root.classList.add('ps-root');
            ROOT = '.ps-root';
            BOX_SEL = '.ps-root';
            PAGE_SEL = '#content_wrapper_inner, .ps-root';
            KEEP = ['.strongred', '.ck-title', '.ffn-kanji-styled'];
        } else {
            ROOT = '#workskin .userstuff';
            BOX_SEL = '#chapters > .userstuff, #chapters .chapter > .userstuff';
            PAGE_SEL = '#main';
            KEEP = ['.strongred'];
        }
        const NOT_KEPT = KEEP.map(k => `:not(${k}):not(${k} *)`).join('');

        // Installed font first, Google Fonts look-alike as fallback.
        const W = ':ital,wght@0,400;0,700;1,400;1,700';
        const FONTS = {
            garamond: { name: 'Adobe Garamond', web: 'EB+Garamond' + W,
                stack: '"Adobe Garamond Pro", "Adobe Garamond", "AGaramondPro-Regular", "EB Garamond", Garamond, serif' },
            original: { name: 'Original', stack: null },
            athelas:  { name: 'Athelas', web: 'Spectral' + W, stack: 'Athelas, Spectral, serif' },
            charter:  { name: 'Charter', web: 'Literata' + W, stack: 'Charter, "Bitstream Charter", "XCharter", Literata, serif' },
            georgia:  { name: 'Georgia', web: 'Gelasio' + W, stack: 'Georgia, Gelasio, serif' },
            iowan:    { name: 'Iowan Old Style', web: 'Sorts+Mill+Goudy:ital@0;1', stack: '"Iowan Old Style", "Iowan Old Style BT", "Sorts Mill Goudy", serif' },
            newyork:  { name: 'New York', web: 'Source+Serif+4' + W, stack: '"New York", ui-serif, "Source Serif 4", serif' },
            palatino: { name: 'Palatino', web: 'Crimson+Pro' + W, stack: 'Palatino, "Palatino Linotype", "Book Antiqua", "URW Palladio L", "Crimson Pro", serif' },
            sf:       { name: 'San Francisco', web: 'Inter' + W, stack: '-apple-system, "SF Pro Text", system-ui, Inter, sans-serif' },
            seravek:  { name: 'Seravek', web: 'Nunito+Sans' + W, stack: 'Seravek, "Gill Sans Nova", "Nunito Sans", sans-serif' },
            times:    { name: 'Times New Roman', web: 'Tinos' + W, stack: '"Times New Roman", Times, Tinos, serif' },
        };
        const curFont = () => FONTS[s.font] || FONTS.garamond;

        const fontLink = document.createElement('link');
        fontLink.rel = 'stylesheet';
        const style = document.createElement('style');
        style.id = 'page-style-css';
        document.head.appendChild(style);

        function inkFor(hex) {
            const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
            return (0.299 * r + 0.587 * g + 0.114 * b) > 140 ? '#222' : '#e8e6e1';
        }
        const paper = () => `
            background: ${s.bg} !important;
            color: ${inkFor(s.bg)} !important;
            text-align: justify;
            hyphens: auto;
            -webkit-hyphens: auto;
        `;

        // Margins (em per side); in page layouts the text narrows, not the page.
        const M = () => s.margin || 0;
        const narrow = (full) => M() ? `max(12em, calc(${full} - ${2 * M()}em))` : full;
        const grow = (px) => M() ? `calc(${px} + ${M()}em)` : px;

        function layoutCSS() {
            if (s.layout === 'single') return `
                ${BOX_SEL} {
                    ${paper()}
                    box-shadow: ${s.shadow ? '0 2px 14px rgba(0,0,0,.25)' : 'none'};
                    position: relative;
                    z-index: 1;
                    width: ${narrow('min(calc(100vw - 160px), 34em)')};
                    transform: translateX(var(--ao3rs-shift, 0px));
                    margin: 2em 0 !important;
                    padding: 3em ${grow('3.5em')} !important;
                    box-sizing: content-box;
                }
            `;
            if (s.layout === 'double') return `
                ${BOX_SEL} {
                    ${paper()}
                    position: relative;
                    z-index: 1;
                    transform: translateX(var(--ao3rs-shift, 0px));
                    width: ${narrow('min(calc(100vw - 140px), 66em)')};
                    height: 78vh;
                    margin: 60px 0 0 !important;
                    padding: 0 !important;
                    box-sizing: content-box;
                    column-count: 2;
                    column-gap: ${GAP}px;
                    column-fill: auto;
                    column-rule: 1px solid rgba(128,128,128,.3);
                    overflow: hidden !important;
                    box-shadow: 0 0 0 ${grow('40px')} ${s.bg}${s.shadow ? `, 0 0 0 ${grow('41px')} rgba(128,128,128,.35), 0 4px 24px ${grow('40px')} rgba(0,0,0,.25)` : ''};
                }
                ${BOX_SEL.split(',').map(x => x + ' img').join(',')} { max-width: 100%; max-height: 70vh; }
                .ao3rs-nav { text-align: center; margin: 56px 0 2em; font: 14px Georgia, serif; color: #555; }
                .ao3rs-nav button { margin: 0 .8em; padding: 2px 12px; cursor: pointer; font-size: 16px; }
            `;
            return (M() ? `
                ${BOX_SEL} { padding-left: ${M()}em !important; padding-right: ${M()}em !important; box-sizing: border-box !important; }
            ` : '') + (s.bg.toLowerCase() === '#ffffff' ? '' : `
                ${PAGE_SEL} { background: ${s.bg} !important; color: ${inkFor(s.bg)} !important; }
            `);
        }

        // Read text size and title look with our CSS off, then pin titles.
        const KEEP_BLOCK = ['text-indent', 'text-align', 'margin-top', 'margin-bottom', 'hyphens', 'line-height'];
        let pinned = [];

        function unpin() {
            pinned.reverse().forEach(([el, saved]) => Object.entries(saved).forEach(([p, [v, pr]]) =>
                v ? el.style.setProperty(p, v, pr) : el.style.removeProperty(p)));
            pinned = [];
        }

        function measure() {
            unpin();
            style.textContent = '';
            document.querySelectorAll(ROOT).forEach(el => {
                el.style.setProperty('--ao3rs-base', getComputedStyle(el).fontSize);
            });
            const keep = [];
            const keepSel = KEEP.map(k => `${ROOT} ${k}, ${ROOT} ${k} *`).join(', ');
            document.querySelectorAll(keepSel).forEach(el => {
                keep.push([el, { 'font-family': getComputedStyle(el).fontFamily }]);
            });
            const KEEPS = KEEP.join(', ');
            const blocks = new Set();
            document.querySelectorAll(KEEP.map(k => `${ROOT} ${k}`).join(', ')).forEach(sr => {
                const block = sr.closest('p, h1, h2, h3, h4, h5, h6, div, center, blockquote');
                if (!block || blocks.has(block) || block.matches(ROOT)) return;
                if (!block.matches(KEEPS)) {
                    const only = [...block.querySelectorAll(KEEPS)]
                        .filter(x => !block.contains(x.parentElement.closest(KEEPS)))
                        .map(x => x.textContent).join('').trim();
                    if (block.textContent.trim() !== only) return;
                }
                blocks.add(block);
                const cs = getComputedStyle(block), props = {};
                KEEP_BLOCK.forEach(p => { props[p] = cs.getPropertyValue(p); });
                props['break-inside'] = 'avoid';
                props['break-after'] = 'avoid';
                keep.push([block, props]);
            });
            return keep;
        }

        function pin(keep) {
            keep.forEach(([el, props]) => {
                const saved = {};
                Object.entries(props).forEach(([p, v]) => {
                    saved[p] = [el.style.getPropertyValue(p), el.style.getPropertyPriority(p)];
                    el.style.setProperty(p, v, 'important');
                });
                pinned.push([el, saved]);
            });
        }

        function apply() {
            const keep = measure();
            if (!s.on) {
                fontLink.remove();
            } else {
                const f = curFont();
                if (f.web) {
                    fontLink.href = `https://fonts.googleapis.com/css2?family=${f.web}&display=swap`;
                    if (!fontLink.isConnected) document.head.appendChild(fontLink);
                } else fontLink.remove();
                style.textContent = `
                    ${f.stack ? `${ROOT}, ${ROOT} ${NOT_KEPT} {
                        font-family: ${f.stack} !important;
                    }` : ''}
                    ${ROOT} {
                        font-size: calc(var(--ao3rs-base, 1em) * ${s.size / 100}) !important;
                    }
                    ${ROOT} p {
                        text-indent: ${s.indent}em !important;
                        margin-top: 0 !important;
                        margin-bottom: ${s.spacing}em !important;
                    }
                    ${ROOT} p:has(img), ${ROOT} img,
                    ${ROOT} p[align="center"], ${ROOT} p[align="right"],
                    ${ROOT} p.center, ${ROOT} p.text-center,
                    ${ROOT} p[style*="text-align:center"], ${ROOT} p[style*="text-align: center"],
                    ${ROOT} p[style*="text-align:right"], ${ROOT} p[style*="text-align: right"] {
                        text-indent: 0 !important;
                    }
                    ${layoutCSS()}
                `;
                pin(keep);
            }
            updateLabel();
            setupPaging();
            centerBooks();
        }

        // Double-page paging
        const isDouble = () => s.on && s.layout === 'double';
        const boxes = () => [...document.querySelectorAll(BOX_SEL)];
        const step = (box) => box.clientWidth + GAP;
        const pageCount = (box) => Math.max(1, Math.round((box.scrollWidth + GAP) / step(box)));

        function goTo(box, page) {
            const n = pageCount(box);
            page = Math.min(n - 1, Math.max(0, page));
            box.dataset.page = page;
            box.scrollLeft = page * step(box);
            const nav = box.nextElementSibling;
            if (nav && nav.classList.contains('ao3rs-nav')) {
                nav.querySelector('span').textContent = `${page * 2 + 1}–${Math.min(page * 2 + 2, n * 2)} of ${n * 2}`;
            }
        }

        function setupPaging() {
            document.querySelectorAll('.ao3rs-nav').forEach(n => n.remove());
            boxes().forEach(b => { b.scrollLeft = 0; });
            if (!isDouble()) return;
            boxes().forEach(box => {
                const nav = document.createElement('div');
                nav.className = 'ao3rs-nav';
                const prev = document.createElement('button');
                const next = document.createElement('button');
                prev.type = next.type = 'button';
                prev.textContent = '‹'; next.textContent = '›';
                prev.onclick = () => goTo(box, +box.dataset.page - 1);
                next.onclick = () => goTo(box, +box.dataset.page + 1);
                nav.append(prev, document.createElement('span'), next);
                box.after(nav);
                requestAnimationFrame(() => goTo(box, +box.dataset.page || 0));
            });
        }

        document.addEventListener('keydown', (e) => {
            if (!isDouble() || e.altKey || e.ctrlKey || e.metaKey) return;
            if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
            const dir = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key];
            if (!dir) return;
            const box = boxes().find(b => { const r = b.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; });
            if (!box) return;
            e.preventDefault();
            goTo(box, (+box.dataset.page || 0) + dir);
        });

        // Unclip from narrow wrappers and centre on the window.
        let lifted = [];
        function centerBooks() {
            lifted.forEach(el => { el.style.removeProperty('overflow'); el.style.removeProperty('overflow-x'); });
            lifted = [];
            const on = s.on && s.layout !== 'off';
            boxes().forEach(box => {
                box.style.setProperty('--ao3rs-shift', '0px');
                const nav = box.nextElementSibling;
                const hasNav = nav && nav.classList.contains('ao3rs-nav');
                if (!on) { box.style.removeProperty('--ao3rs-shift'); return; }
                for (let el = box.parentElement; el && el !== document.documentElement; el = el.parentElement) {
                    const cs = getComputedStyle(el);
                    if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') {
                        el.style.setProperty('overflow', 'visible', 'important');
                        el.style.setProperty('overflow-x', 'visible', 'important');
                        lifted.push(el);
                    }
                }
                const r = box.getBoundingClientRect();
                const shift = (document.documentElement.clientWidth - r.width) / 2 - r.left;
                box.style.setProperty('--ao3rs-shift', shift + 'px');
                if (hasNav) {
                    nav.style.width = r.width + 'px';
                    nav.style.transform = `translateX(${shift}px)`;
                }
            });
        }

        window.addEventListener('resize', centerBooks);
        window.addEventListener('resize', () => { if (isDouble()) boxes().forEach(b => goTo(b, +b.dataset.page || 0)); });
        if (document.fonts) document.fonts.ready.then(() => { if (isDouble()) boxes().forEach(b => goTo(b, +b.dataset.page || 0)); });

        // UI
        let holder, btn;
        if (FFN) {
            btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'btn pull-right';
            btn.textContent = 'Page Style';
            const follow = document.querySelector('button.icon-heart')
                || Array.from(document.querySelectorAll('button')).find((b) => /follow\s*\/\s*fav/i.test(b.textContent || ''));
            if (follow) {
                follow.insertAdjacentElement('afterend', btn);
                holder = btn;
            } else {
                holder = document.createElement('div');
                holder.style.cssText = 'text-align:right;margin:6px 0;';
                btn.className = 'btn';
                holder.append(btn);
                document.querySelector(ROOT).before(holder);
            }
        } else {
            const bar = document.querySelector('ul.work.navigation.actions');
            if (!bar) return;
            holder = document.createElement('li');
            holder.style.cssText = 'display:inline-block;';
            btn = document.createElement('a');
            btn.href = '#';
            btn.textContent = 'Page Style';
            holder.append(btn);
            const share = bar.querySelector('li.share');
            if (share) bar.insertBefore(holder, share);
            else bar.appendChild(holder);
        }

        const panel = document.createElement('div');
        panel.style.cssText = 'display:none;position:fixed;z-index:9999;width:250px;max-width:calc(100vw - 16px);box-sizing:border-box;text-align:left;font:13px sans-serif;line-height:normal;background:#fff;color:#222;border:1px solid #999;border-radius:4px;padding:0 10px 8px;box-shadow:0 2px 10px rgba(0,0,0,.3);';

        const handle = document.createElement('div');
        handle.style.cssText = `display:flex;justify-content:space-between;align-items:center;margin:0 -10px 6px;padding:5px 10px;background:${ACCENT};color:#fff;font-weight:bold;cursor:move;user-select:none;border-radius:3px 3px 0 0;touch-action:none;`;
        const close = document.createElement('span');
        close.textContent = '×';
        close.style.cssText = 'cursor:pointer;font-size:16px;padding-left:12px;';
        close.onclick = () => { panel.style.display = 'none'; };
        handle.append('⠿ Page Style', close);
        panel.appendChild(handle);

        function place(x, y) {
            const maxX = innerWidth - panel.offsetWidth - 8, maxY = innerHeight - panel.offsetHeight - 8;
            panel.style.left = Math.max(8, Math.min(maxX, x)) + 'px';
            panel.style.top = Math.max(8, Math.min(maxY, y)) + 'px';
        }
        function openPanel() {
            panel.style.display = 'block';
            if (s.pos) place(s.pos.x, s.pos.y);
            else { const r = btn.getBoundingClientRect(); place(r.left, r.bottom + 4); }
        }

        handle.addEventListener('pointerdown', (e) => {
            if (e.target === close) return;
            e.preventDefault();
            const r = panel.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
            handle.setPointerCapture(e.pointerId);
            const move = (ev) => place(ev.clientX - dx, ev.clientY - dy);
            const up = () => {
                handle.removeEventListener('pointermove', move);
                handle.removeEventListener('pointerup', up);
                s.pos = { x: parseFloat(panel.style.left), y: parseFloat(panel.style.top) };
                save();
            };
            handle.addEventListener('pointermove', move);
            handle.addEventListener('pointerup', up);
        });
        window.addEventListener('resize', () => { if (panel.style.display !== 'none') place(parseFloat(panel.style.left), parseFloat(panel.style.top)); });

        const force = (el, decls) => decls.forEach(d => {
            const i = d.indexOf(':');
            el.style.setProperty(d.slice(0, i), d.slice(i + 1), 'important');
        });

        const mk = (text, fn) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.textContent = text;
            force(b, ['margin:0', 'padding:3px 8px', 'cursor:pointer', 'font:13px sans-serif', 'line-height:normal', 'height:auto', 'width:auto']);
            b.onclick = (e) => { e.preventDefault(); fn(); save(); apply(); };
            return b;
        };
        const row = (name, ...els) => {
            const d = document.createElement('div');
            d.style.cssText = 'display:flex;align-items:center;gap:4px;margin:4px 0;min-width:0;';
            if (name) {
                const l = document.createElement('span');
                l.textContent = name;
                l.style.cssText = 'flex:0 0 76px;';
                d.append(l);
            }
            els.forEach(e => d.append(e));
            return d;
        };
        const clamp = (v, lo, hi) => Math.round(Math.min(hi, Math.max(lo, v)) * 10) / 10;

        const toggle = mk('', () => { s.on = !s.on; });
        const LAYOUTS = { off: 'Normal', single: 'Single page', double: 'Double page' };
        const layoutBtn = mk('', () => {
            const order = Object.keys(LAYOUTS);
            s.layout = order[(order.indexOf(s.layout) + 1) % order.length];
        });
        const shadowBtn = mk('', () => { s.shadow = !s.shadow; });

        const fontPick = document.createElement('select');
        force(fontPick, ['flex:1 1 auto', 'min-width:0', 'width:auto', 'max-width:100%', 'margin:0', 'padding:2px', 'font-size:13px', 'height:auto', 'line-height:normal']);
        Object.entries(FONTS).forEach(([key, f]) => {
            const o = document.createElement('option');
            o.value = key; o.textContent = f.name;
            if (f.stack) o.style.fontFamily = f.stack;
            fontPick.append(o);
        });
        fontPick.addEventListener('change', () => { s.font = fontPick.value; save(); apply(); });

        const bgPick = document.createElement('input');
        bgPick.type = 'color';
        force(bgPick, ['width:36px', 'height:24px', 'padding:0', 'margin:0', 'border:1px solid #999', 'cursor:pointer', 'box-sizing:border-box']);
        bgPick.addEventListener('input', () => { s.bg = bgPick.value; save(); apply(); });

        const label = document.createElement('div');
        label.style.cssText = 'margin:6px 0 2px;color:#555;font-size:12px;';

        function updateLabel() {
            toggle.textContent = s.on ? 'Style: ON' : 'Style: OFF';
            layoutBtn.textContent = LAYOUTS[s.layout] || LAYOUTS.off;
            shadowBtn.textContent = s.shadow ? 'On' : 'Off';
            bgPick.value = s.bg;
            fontPick.value = FONTS[s.font] ? s.font : 'garamond';
            label.textContent = `Size ${s.size}% · Indent ${s.indent.toFixed(1)}em · Space ${s.spacing.toFixed(1)}em · Margin ${M()}em`;
        }

        panel.append(
            row(null, toggle, mk('Reset', () => { Object.assign(s, defaults, { on: s.on, pos: s.pos }); })),
            row('Font', fontPick),
            row('Size', mk('−', () => { s.size = Math.max(70, s.size - 5); }), mk('+', () => { s.size = Math.min(200, s.size + 5); })),
            row('Indent', mk('−', () => { s.indent = clamp(s.indent - 0.5, 0, 8); }), mk('+', () => { s.indent = clamp(s.indent + 0.5, 0, 8); })),
            row('Spacing', mk('−', () => { s.spacing = clamp(s.spacing - 0.2, 0, 4); }), mk('+', () => { s.spacing = clamp(s.spacing + 0.2, 0, 4); })),
            row('Margins', mk('−', () => { s.margin = clamp(M() - 1, 0, 20); }), mk('+', () => { s.margin = clamp(M() + 1, 0, 20); })),
            ...(FFN ? [] : [row('Layout', layoutBtn), row('Shadow', shadowBtn)]),
            row('Background', bgPick, mk('White', () => { s.bg = '#ffffff'; })),
            label
        );

        btn.addEventListener('click', (e) => { e.preventDefault(); panel.style.display === 'none' ? openPanel() : (panel.style.display = 'none'); });
        document.addEventListener('click', (e) => { if (!holder.contains(e.target) && !panel.contains(e.target)) panel.style.display = 'none'; });

        const tint = (a) => `rgba(${parseInt(ACCENT.slice(1, 3), 16)}, ${parseInt(ACCENT.slice(3, 5), 16)}, ${parseInt(ACCENT.slice(5, 7), 16)}, ${a})`;
        const tintCSS = document.createElement('style');
        tintCSS.textContent = `
            .ps-tinted, .ps-tinted:link, .ps-tinted:visited {
                background: ${tint(0.12)} !important;
                border-color: ${tint(0.5)} !important;
                color: ${ACCENT} !important;
                text-shadow: none !important;
            }
            .ps-tinted:hover, .ps-tinted:focus {
                background: ${tint(0.22)} !important;
                border-color: ${ACCENT} !important;
            }
        `;
        document.head.appendChild(tintCSS);
        btn.classList.add('ps-tinted');

        document.body.appendChild(panel);
        apply();

        // FFN: later modules restyle titles, so re-apply when the text changes.
        if (FFN) {
            let timer = 0;
            new MutationObserver(() => {
                if (!s.on) return;
                clearTimeout(timer);
                timer = setTimeout(apply, 300);
            }).observe(document.querySelector(ROOT), { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
        }
    })());



    // =====================================================================
    // MODULE 6 — FanFiction.net Enhanced Reader
    // Original @match: specific FFN story IDs (see header)
    // =====================================================================
    if (isTargetedFFNStory()) whenReady(() => (function moduleFFNEnhancedReader() {
        const overlayCSS = `
            .ffn-image-overlay {
                position: fixed; inset: 0;
                background-color: rgba(0,0,0,.8);
                display: flex; justify-content: center; align-items: center;
                z-index: 10000; cursor: pointer;
            }
            .ffn-image-overlay img {
                max-width: 90%; max-height: 90%;
                border-radius: 8px; box-shadow: 0 4px 20px rgba(0,0,0,.5);
            }
            .ffn-image-btn {
                background-color: rgba(117,7,5,.2);
                color: inherit; border: none; padding: .25em; margin: 0 4px;
                border-radius: 4px; border-bottom: 1px solid #891111;
                cursor: pointer; font-size: inherit; text-decoration: none;
                display: inline-block; transition: .2s; position: relative;
            }
            .ffn-image-btn:hover { color:#111; border-bottom:1px solid; box-shadow: 2px 2px 0 #891111; }
            .ffn-image-btn:active { color:#111; background:#ccc; border-color:#fff; box-shadow: inset 1px 1px 3px #333; transform: translateY(4px); }
            .ffn-image-btn::before { content: url('https://stroke-6.github.io/AO3/images/CH-Illustrations/vJpYDq.png'); transform: scale(.05); display:inline-block; width:1em; height:1em; vertical-align:top; margin-right:.5em; position:relative; top:-.1em; }
            .ffn-image-btn::after { content:" ↓"; }
            .ffn-image-title {
                font-size: 140%; font-weight: bold; font-family: PT Serif, Georgia; color: #750705;
                position:absolute; top:20px; left:50%; transform: translateX(-50%);
                z-index:10001; text-align:center; background: rgba(255,255,255,.9);
                padding:10px 20px; border-radius:8px;
            }
            .ffn-image-loading { color:#ddd; font-style: italic; font-family: PT Serif, Georgia; background: rgba(0,0,0,.4); padding:8px 12px; border-radius:6px; }
            .strongred {
                font-size:140% !important;
                font-weight:bold !important;
                font-family: "Noto Serif", PT Serif, Georgia !important;
                color:#750705 !important;
                display: inline-block !important;
                position: relative !important;
                padding: 0.5em 0 !important;
            }
            .strongred::before, .strongred::after {
                content: '';
                position: absolute;
                left: 12.5%;
                width: 75%;
                height: 1px;
                background-color: #750705;
            }
            .strongred::before { top: 0; }
            .strongred::after  { bottom: 0; }
            p .red .strongred { font-size:3em !important; line-height:1 !important; font-weight:bold !important; }
            .ffn-kanji-styled { font-size:3em !important; line-height:1 !important; font-weight:bold !important; font-family: "Yuji Syuku", PT Serif, Georgia !important; color:#750705 !important; }
            .ffn-dropcap {
                font-size: 3em;
                line-height: 1;
                font-family: 'PT Serif', Georgia, serif;
                color: #750705;
            }
            .ffn-leadin {
                color: #750705;
                text-transform: uppercase;
            }
        `;
        const style = document.createElement('style');
        style.textContent = overlayCSS;
        document.head.appendChild(style);

        // Load Google Fonts for chapter title (Noto Serif) and centered kanji (Yuji Syuku)
        const ffnFontLink = document.createElement('link');
        ffnFontLink.rel = 'stylesheet';
        ffnFontLink.href = 'https://fonts.googleapis.com/css2?family=Noto+Serif:ital,wght@0,400;0,700;1,400&family=Yuji+Syuku&display=swap';
        document.head.appendChild(ffnFontLink);

        function createImageOverlay(imageCode) {
            const overlay = document.createElement('div');
            overlay.className = 'ffn-image-overlay';
            const loadingText = document.createElement('div');
            loadingText.textContent = 'Finding image...';
            loadingText.className = 'ffn-image-loading';
            overlay.appendChild(loadingText);
            overlay.addEventListener('click', () => document.body.removeChild(overlay));
            document.body.appendChild(overlay);

            let done = false;
            findIllustrationUrl(imageCode).then((workingUrl) => {
                if (!workingUrl) {
                    if (!done) overlay.innerHTML = '<div style="color:#fff;text-align:center;">Image not found on any server</div>';
                    return;
                }
                if (done) return;

                const img = document.createElement('img');
                img.alt = 'Chapter Image';
                img.onload = () => {
                    if (done) return;
                    done = true;
                    overlay.innerHTML = '';
                    const title = document.createElement('div');
                    title.className = 'ffn-image-title';
                    title.textContent = 'Linked Picture';
                    overlay.appendChild(title);
                    overlay.appendChild(img);
                };
                img.onerror = () => {
                    if (!done) overlay.innerHTML = '<div style="color:#fff;text-align:center;">Failed to load image</div>';
                };
                const sep = workingUrl.includes('?') ? '&' : '?';
                img.src = workingUrl + sep + '_=' + Date.now();
            });
        }

        function enableTextSelection() {
            const styleEl = document.createElement('style');
            styleEl.textContent = `
                * { -webkit-user-select:text !important; -moz-user-select:text !important; -ms-user-select:text !important; user-select:text !important; }
            `;
            document.head.appendChild(styleEl);
            const existingStyles = document.querySelectorAll('style');
            existingStyles.forEach(s => {
                if (s.textContent.includes('user-select: none')) {
                    s.textContent = s.textContent.replace(/user-select:\s*none/g, 'user-select: text');
                }
            });
        }

        function isJapanese(char) {
            const code = char.charCodeAt(0);
            return (code >= 0x3040 && code <= 0x309F) ||
                   (code >= 0x30A0 && code <= 0x30FF) ||
                   (code >= 0x4E00 && code <= 0x9FAF) ||
                   (code >= 0x3400 && code <= 0x4DBF);
        }

        function isSpecificFanfiction() {
            return location.href.includes('fanfiction.net/s/14396658/') ||
                   location.href.includes('m.fanfiction.net/s/14396658/');
        }
        // Indra (14095149) and Indra: Extra (14163903) opt out of the red
        // strong-tag colouring and the kanji / strong reveal animations —
        // the visual styling is not meant for these two works.
        function isStyleExemptStory() {
            return location.href.includes('fanfiction.net/s/14095149/') ||
                   location.href.includes('fanfiction.net/s/14163903/');
        }
        function isYCodeTitle(text) { return /^Y\d+[AB]C:/.test(text.trim()); }
        function isAllUppercase(text) {
            const lettersOnly = text.replace(/[^a-zA-Z]/g, '');
            return lettersOnly.length > 0 && lettersOnly === lettersOnly.toUpperCase();
        }
        function isBetweenHrTags(el) {
            let p = el.previousElementSibling, n = el.nextElementSibling, before=false, after=false;
            while (p) { if (p.tagName === 'HR') { before = true; break; } if (p.textContent.trim().length > 0) break; p = p.previousElementSibling; }
            while (n) { if (n.tagName === 'HR') { after = true; break; } if (n.textContent.trim().length > 0) break; n = n.nextElementSibling; }
            return before && after;
        }

        function styleChapterElements() {
            const centeredParagraphs = document.querySelectorAll('p[style*="text-align:center"], p[style*="text-align: center"], .center, .text-center');

            centeredParagraphs.forEach(p => {
                const textContent = p.textContent.trim();
                const between = isBetweenHrTags(p);
                const strongEls = p.querySelectorAll('strong');

                strongEls.forEach(str => {
                    const t = str.textContent.trim();
                    if (str.classList.contains('strongred')) return;
                    if (isSpecificFanfiction() && isYCodeTitle(t)) { str.classList.add('strongred'); return; }
                    if ((t.match(/^\d+\s*[—–-]\s*.+/) && isAllUppercase(t.replace(/^\d+\s*[—–-]\s*/, ''))) || isAllUppercase(t)) {
                        str.classList.add('strongred');
                    }
                });

                if (strongEls.length === 0) {
                    if (p.querySelector('.strongred')) return;
                    if (isSpecificFanfiction() && isYCodeTitle(textContent)) {
                        const span = document.createElement('span'); span.className = 'strongred'; span.innerHTML = p.innerHTML; p.innerHTML = ''; p.appendChild(span);
                    } else if (isAllUppercase(textContent) && textContent.length > 2) {
                        const span = document.createElement('span'); span.className = 'strongred'; span.innerHTML = p.innerHTML; p.innerHTML = ''; p.appendChild(span);
                    } else if (between && isAllUppercase(textContent) && textContent.length > 2) {
                        const span = document.createElement('span'); span.className = 'strongred'; span.innerHTML = p.innerHTML; p.innerHTML = ''; p.appendChild(span);
                    }
                }
            });

            const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
            const nodes = [];
            let node;
            while (node = walker.nextNode()) {
                if (node.parentNode.tagName === 'SCRIPT' || node.parentNode.tagName === 'STYLE' || node.parentNode.classList.contains('ffn-image-btn')) continue;
                nodes.push(node);
            }
            nodes.forEach(tn => {
                const txt = tn.textContent;
                if (tn.parentNode.classList.contains('ffn-kanji-styled') || tn.parentNode.classList.contains('strongred') || tn.parentNode.classList.contains('ffn-image-btn')) return;
                let hasJP = false;
                for (let ch of txt) { if (isJapanese(ch)) { hasJP = true; break; } }
                if (!hasJP) return;

                let p = tn.parentNode;
                while (p && p !== document.body) {
                    if (p.tagName === 'P' && (p.style.textAlign === 'center' || p.getAttribute('style')?.includes('text-align:center') || p.getAttribute('style')?.includes('text-align: center') || p.classList.contains('center') || p.classList.contains('text-center'))) {
                        const span = document.createElement('span'); span.className = 'ffn-kanji-styled'; span.textContent = txt; tn.parentNode.replaceChild(span, tn);
                        animateKanjiAppear(span);
                        break;
                    }
                    p = p.parentNode;
                }
            });
        }

        // Per-character reveal
        function animateKanjiAppear(spanEl) {
            const text = spanEl.textContent;
            spanEl.textContent = '';

            const letters = [];
            for (const ch of Array.from(text)) {
                if (/\s/.test(ch)) {
                    spanEl.appendChild(document.createTextNode(ch));
                } else {
                    const s = document.createElement('span');
                    s.style.display = 'inline-block';
                    s.style.opacity = '0';
                    s.textContent = ch;
                    spanEl.appendChild(s);
                    letters.push(s);
                }
            }

            const perCharDelay = 70;
            const charDuration = 950;

            letters.forEach((el, i) => {
                el.animate(
                    [
                        { transform: 'scale(4)', opacity: 0 },
                        { transform: 'scale(1)', opacity: 1 },
                    ],
                    {
                        duration: charDuration,
                        delay: perCharDelay * i,
                        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
                        fill: 'forwards',
                    }
                );
            });
        }

        function processImageCodes() {
            const chapterContent = document.querySelector('#storytext, .storytext, .userstuff, #content, .chapter-content, div[style*="font-family"], .mobile-chapter, .chapter-text');
            if (!chapterContent) {
                const bodyDivs = document.querySelectorAll('body div');
                bodyDivs.forEach(div => {
                    if ((div.textContent.includes('i/') || div.textContent.includes('i /')) && div.textContent.length > 100) {
                        processTextInElement(div);
                    }
                });
                return;
            }
            processTextInElement(chapterContent);
        }

        function processTextInElement(element) {
            // "i/CODE" (optionally "i/CODE.jpg"), or the older spaced form
            // "i CODE" (Indra: Extra) — that one only for a 6-character code
            // with at least one capital or digit, so prose like "i imgur" is skipped.
            const imageRegex = /(?:^|\s)(i(?:\s*\/\s*([A-Za-z0-9]+(?:\.(?:png|jpe?g|webp|gif))?)|\s+((?=[A-Za-z0-9]{0,5}[A-Z0-9])[A-Za-z0-9]{6})(?![A-Za-z0-9])))/g;
            const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, null, false);
            const textNodes = [];
            let node;
            while (node = walker.nextNode()) textNodes.push(node);

            textNodes.forEach(textNode => {
                const text = textNode.textContent;
                let m; const matches = [];
                imageRegex.lastIndex = 0;
                while ((m = imageRegex.exec(text)) !== null) {
                    matches.push({ fullMatch: m[1], code: m[2] || m[3], index: m.index + (m[0].length - m[1].length) });
                }
                if (!matches.length) return;

                const parent = textNode.parentNode;
                const frag = document.createDocumentFragment();
                let last = 0;
                matches.forEach(mm => {
                    if (mm.index > last) frag.appendChild(document.createTextNode(text.slice(last, mm.index)));
                    const btn = document.createElement('button');
                    btn.className = 'ffn-image-btn';
                    btn.textContent = mm.code;
                    btn.title = `Click to view image: ${mm.code}`;
                    btn.addEventListener('click', ev => { ev.preventDefault(); createImageOverlay(mm.code); });
                    frag.appendChild(btn);
                    last = mm.index + mm.fullMatch.length;
                });
                if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
                parent.replaceChild(frag, textNode);
            });
        }

        // ---- Drop-cap + per-character red-color animation on <strong> tags ----
        
        function applyChapterStyling() {
            const chapterContent = document.querySelector('#storytext, .storytext, .userstuff, #content, .chapter-content, .mobile-chapter, .chapter-text');
            if (!chapterContent) return;
            const firstTitle = chapterContent.querySelector('.strongred');
            if (!firstTitle) return;
            applyDropCap(chapterContent, firstTitle);
            animateStrongsAfterTitle(chapterContent, firstTitle);
        }

        function applyDropCap(root, title) {
            if (root.querySelector('.ffn-dropcap')) return;

            // True if the text node sits inside italic markup — e.g. an
            // italicised location line we do NOT want the drop cap on.
            function isItalic(node) {
                let el = node.parentElement;
                while (el) {
                    if (el.tagName === 'EM' || el.tagName === 'I') return true;
                    const fs = window.getComputedStyle(el).fontStyle;
                    if (fs && fs.indexOf('italic') !== -1) return true;
                    if (el === root) break;
                    el = el.parentElement;
                }
                return false;
            }

            // Index in `after` (the text following the drop-cap letter) at which
            // the first `wordsWanted` words of the paragraph end. The drop-cap
            // letter itself counts as the first word.
            function leadInSplit(after, wordsWanted) {
                const isSpace = c => /\s/.test(c);
                const n = after.length;
                let i = 0;
                while (i < n && !isSpace(after[i])) i++; // finish word 1
                let words = 1;
                while (words < wordsWanted && i < n) {
                    while (i < n && isSpace(after[i])) i++;
                    let started = false;
                    while (i < n && !isSpace(after[i])) { i++; started = true; }
                    if (!started) break;
                    words++;
                }
                return i;
            }

            const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
            let pastTitle = false;
            let node;
            while ((node = walker.nextNode())) {
                if (!pastTitle) {
                    const cmp = title.compareDocumentPosition(node);
                    if (cmp & Node.DOCUMENT_POSITION_FOLLOWING) pastTitle = true;
                    else continue;
                }
                if (title.contains(node)) continue;

                const text = node.textContent;
                const idx = text.search(/\p{L}/u);
                if (idx === -1) continue;

                // Skip italicised text (e.g. a location line); the drop cap
                // belongs on the first plain, upright paragraph text.
                if (isItalic(node)) continue;

                const before = text.slice(0, idx);
                const ch = text[idx];
                const after = text.slice(idx + 1);

                const dropCap = document.createElement('span');
                dropCap.className = 'ffn-dropcap';
                dropCap.textContent = ch;

                // First few words after the drop cap: same colour, uppercase.
                const splitAt = leadInSplit(after, 4);
                const leadInText = after.slice(0, splitAt);
                const restText = after.slice(splitAt);

                const parent = node.parentNode;
                if (before) parent.insertBefore(document.createTextNode(before), node);
                parent.insertBefore(dropCap, node);
                if (leadInText) {
                    const leadIn = document.createElement('span');
                    leadIn.className = 'ffn-leadin';
                    leadIn.textContent = leadInText;
                    parent.insertBefore(leadIn, node);
                }
                if (restText) parent.insertBefore(document.createTextNode(restText), node);
                parent.removeChild(node);

                // Make sure the paragraph carrying the drop cap reads left-aligned.
                const block = dropCap.closest('p, div, li, blockquote');
                if (block) block.style.textAlign = 'left';
                return;
            }
        }

        function animateStrongsAfterTitle(root, title) {
            // Stop scanning once we hit author's-note marker or an image link.
            const stopPattern = /\bAN\s*:|A\s*\/\s*N\s*:|A\.\s*N\./i;
            // Skip individual strongs that mention these — keep them black —
            // but continue scanning past them.
            const skipPattern = /lensdump/i;
            const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, null, false);
            let pastTitle = false;
            const toAnimate = [];
            let node;
            while ((node = walker.nextNode())) {
                if (!pastTitle) {
                    const cmp = title.compareDocumentPosition(node);
                    if (cmp & Node.DOCUMENT_POSITION_FOLLOWING) pastTitle = true;
                    else continue;
                }
                if (title.contains(node)) continue;

                if (node.nodeType === Node.TEXT_NODE) {
                    if (stopPattern.test(node.textContent)) break;
                    continue;
                }
                if (node.nodeType === Node.ELEMENT_NODE) {
                    if (node.classList && node.classList.contains('ffn-image-btn')) break;
                    if (node.tagName === 'STRONG') {
                        const txt = node.textContent;
                        if (stopPattern.test(txt)) break;      // strong is the AN: marker → stop
                        if (skipPattern.test(txt)) continue;   // "lensdump" → leave black, keep scanning
                        if (node.classList.contains('strongred')) continue;
                        if (node.classList.contains('ffn-strong-animated')) continue;
                        toAnimate.push(node);
                    }
                }
            }
            toAnimate.forEach(animateStrongColor);
        }

        function animateStrongColor(strong) {
            if (strong.classList.contains('ffn-strong-animated')) return;
            strong.classList.add('ffn-strong-animated');

            const endColor = 'rgb(117, 7, 5)';
            const letters = [];

            // Wrap each visible character in a span tagged with its parent's
            // current colour, so the drop cap (already red) animates red→red
            // (no visible change) while surrounding strong text animates from
            // its computed colour (typically black) → red.
            function processNode(n) {
                if (n.nodeType === Node.TEXT_NODE) {
                    const parentColor = window.getComputedStyle(n.parentElement).color;
                    const frag = document.createDocumentFragment();
                    for (const ch of n.textContent) {
                        if (/\s/.test(ch)) {
                            frag.appendChild(document.createTextNode(ch));
                        } else {
                            const s = document.createElement('span');
                            s.textContent = ch;
                            s.style.color = parentColor;
                            s.dataset.startColor = parentColor;
                            frag.appendChild(s);
                            letters.push(s);
                        }
                    }
                    n.parentNode.replaceChild(frag, n);
                } else if (n.nodeType === Node.ELEMENT_NODE) {
                    Array.from(n.childNodes).forEach(processNode);
                }
            }
            Array.from(strong.childNodes).forEach(processNode);

            const perCharDelay = 40;
            const charDuration = 700;
            letters.forEach((el, i) => {
                el.animate(
                    [{ color: el.dataset.startColor }, { color: endColor }],
                    {
                        duration: charDuration,
                        delay: perCharDelay * i,
                        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
                        fill: 'forwards',
                    }
                );
            });
        }

        function runAllEnhancements() {
            enableTextSelection();
            // styleChapterElements (strong-tag colouring + kanji animation) and
            // applyChapterStyling (drop cap + strong colour animation) are skipped
            // for the style-exempt stories. Image-code buttons stay enabled.
            if (!isStyleExemptStory()) styleChapterElements();
            processImageCodes();
            if (!isStyleExemptStory()) applyChapterStyling();
        }

        runAllEnhancements();

        let lastUrl = location.href;
        new MutationObserver(() => {
            const url = location.href;
            if (url !== lastUrl) { lastUrl = url; setTimeout(runAllEnhancements, 500); }
        }).observe(document, { subtree:true, childList:true });

        document.addEventListener('keydown', e => {
            if (e.ctrlKey && e.shiftKey && e.key === 'I') runAllEnhancements();
        });
    })());


    // =====================================================================
    // MODULE 7 — FanFiction.net Kanji Title
    // Original @match: FFN stories 14095149 (Indra), 14163903 (Indra: Extra)
    // =====================================================================
    if (isFFNKanjiTitleStory()) whenReady(() => (function moduleFFNKanjiTitle() {
        const CHAPTERS_14095149 = [
            { t: "Anatomy of a Disaster", k: "災厄解剖" },
            { t: "Sarutobi Naruto", k: "猿飛ナルト" },
            { t: "Burning of the Midnight Flame", k: "焼夜灯" },
            { t: "Training for the Job", k: "修行ノ業" },
            { t: "Training for the Job II", k: "修行ノ業・弐" },
            { t: "Monsoon", k: "雨季" },
            { t: "Her Last Stand", k: "最後ノ抗イ" },
            { t: "Life after Death", k: "死後生" },
            { t: "Hatake Kakashi's Cruel Tutelage", k: "畑鹿驚ノ酷導" },
            { t: "Into the Forest...!", k: "森ヘ…!" },
            { t: "Team Eight", k: "第八班" },
            { t: "The Boy from Suna...!", k: "砂ノ少年…!" },
            { t: "Pest Control", k: "害虫駆除" },
            { t: "Interlude", k: "幕間" },
            { t: "Leaves, Dancing", k: "葉舞" },
            { t: "Spellbound", k: "呪縛" },
            { t: "Their Eyes", k: "彼ラノ瞳" },
            { t: "Chuunin Exams Conclude", k: "中忍試験終幕" },
            { t: "The Forlorn Oasis", k: "寂寞ノ緑洲" },
            { t: "Kaleidoscope", k: "万華鏡" },
            { t: "The Boy who Leapt Through Space and Time", k: "時空跳ビ少年" },
            { t: "No Place To Call Home", k: "帰ル処無シ" },
            { t: "Snake's Bargain", k: "蛇ノ取引" },
            { t: "Under the Moon's Glare", k: "月光ノ下" },
            { t: "Of Ancient Gods", k: "古キ神々" },
            { t: "The Blade Itself", k: "刃ソノモノ" },
            { t: "The Songbird", k: "鳴鳥" },
            { t: "Ghost Hand", k: "幽手" },
            { t: "The Elder Son", k: "長子" },
            { t: "The Snake Sage", k: "蛇仙人" },
            { t: "The Thunder Gates", k: "雷門" },
            { t: "Long Way North", k: "北ヘノ長路" },
            { t: "Sea Change", k: "潮変" },
            { t: "Close Quarters", k: "接近戦" },
            { t: "The Place Under the Sun", k: "日向ノ地" },
            { t: "The Village Hidden in the Sea", k: "海隠レノ里" },
            { t: "The Relay", k: "継走" },
            { t: "Lucky Seven", k: "幸運ノ七" },
            { t: "Realizations", k: "悟リ" },
            { t: "The Village Hidden in the Leaf", k: "木ノ葉隠レノ里" },
            { t: "A Conversation With an Old Friend", k: "旧友トノ会話" },
            { t: "A Really Good Friend", k: "真ノ友" },
            { t: "The Divide", k: "隔タリ" },
            { t: "The Gray Zone", k: "灰色地帯" },
            { t: "To Kill a Shadow", k: "影殺シ" },
            { t: "The Underbelly", k: "暗部" },
            { t: "The Spider's Nest", k: "蜘蛛ノ巣" },
            { t: "Jailbreak", k: "脱獄" },
            { t: "The Latest Missing Ninja", k: "最新ノ抜ケ忍" },
            { t: "Remnants of the Bloody Mist", k: "血霧ノ残党" },
            { t: "Slaves", k: "奴隷" },
            { t: "No Way Back", k: "帰路無シ" },
            { t: "Far From Her Home", k: "故郷ヲ遠ク離レテ" },
            { t: "The Calm Before the Storm", k: "嵐ノ前ノ静寂" },
            { t: "Long Live Konoha", k: "木ノ葉万歳" },
            { t: "Down the Rift", k: "裂ケ目ヘ" },
            { t: "The Living Flame", k: "生キル炎" },
            { t: "Tales From the Front", k: "戦場便リ" },
            { t: "River Escape Plan", k: "河逃走計画" },
            { t: "The Frozen Land", k: "凍土" },
            { t: "Winter Springs", k: "冬泉" },
            { t: "Midnight Cat Eyes", k: "真夜中ノ猫眼" },
            { t: "Jinchuuriki", k: "人柱力" },
            { t: "Snowstorm", k: "吹雪" },
            { t: "Snowstorm II", k: "吹雪・弐" },
            { t: "Snowstorm III", k: "吹雪・参" },
            { t: "Snowstorm IV", k: "吹雪・四" },
            { t: "Beneath the Clouds", k: "雲ノ下" },
            { t: "Above the Clouds", k: "雲ノ上" },
            { t: "That Look", k: "アノ眼差シ" },
            { t: "Two of These Days", k: "アノ二日" },
            { t: "Firepit", k: "焚火" },
            { t: "Dawnbreaker", k: "暁砕キ" },
            { t: "Morningstar", k: "明星" },
            { t: "Twisted Horizon", k: "歪ンダ地平" },
            { t: "His Lives and Times", k: "彼ノ生涯" },
            { t: "Purple Noon", k: "紫ノ正午" },
            { t: "Leaves, Falling", k: "葉落" },
            { t: "Snake's Disciples", k: "蛇ノ弟子" },
            { t: "Changes", k: "変化" },
            { t: "Bonds", k: "絆" },
            { t: "Baptism by Fire", k: "炎ノ洗礼" },
            { t: "Unveilings", k: "露見" },
            { t: "Moonlighter", k: "月夜稼ギ" },
            { t: "Liminal Space", k: "境界" },
            { t: "Bad Omens", k: "凶兆" },
            { t: "Cascades", k: "滝雪崩" },
            { t: "The Great Fire", k: "大火" },
            { t: "Crucible", k: "坩堝" },
            { t: "Flight of Fancy", k: "気紛レノ飛翔" },
            { t: "Paper Idols", k: "紙ノ偶像" },
            { t: "Just This Once", k: "今度限リ" },
            { t: "An Island Unto Himself", k: "孤島ノ男" },
            { t: "Bonds II", k: "絆・弐" },
            { t: "The Unfortunate Consequences of Letting Others Handle Your Reputation", k: "他人任セノ評判" },
            { t: "Best Intentions", k: "最善ノ意図" },
            { t: "Lay Your Hearts", k: "心ヲ捧ゲヨ" },
            { t: "Training for the Job III", k: "修行ノ業・参" },
            { t: "A Terrible Mistake", k: "痛恨ノ過チ" },
            { t: "Leaves, Crumbling", k: "葉枯" },
            { t: "Anatomy of a Disaster II", k: "災厄解剖・弐" },
            { t: "Ashes/The Gathering Storm", k: "灰燼/嵐ノ予兆" },
            { t: "Ashes/Chasing the Wind", k: "灰燼/風ヲ追ウ者" },
            { t: "Ashes/An Ideal", k: "灰燼/一ツノ理想" },
            { t: "Fire, Wind, Lightning", k: "火・風・雷" },
            { t: "The Shadow of Konoha", k: "木ノ葉ノ影" },
            { t: "Night of the Long Knives", k: "長刀ノ夜" },
            { t: "The Furthest Place From Understanding", k: "理解ヨリ最モ遠キ所" },
            { t: "Faded Lightning", k: "褪セタ雷光" },
            { t: "To Kill a Shadow II", k: "影殺シ・弐" },
            { t: "Everything but the Rain", k: "雨以外全テ" },
            { t: "The Tale of the Four Ninja", k: "四忍ノ譚" },
            { t: "The Ever-Moving Dawn", k: "不断ノ曙" },
            { t: "Of Ghosts and Sharks", k: "幽霊ト鮫" },
            { t: "Family Matters", k: "家族ノ事" },
            { t: "The World's Problem", k: "世界ノ問題" },
            { t: "A Cold Alliance", k: "冷タキ同盟" },
            { t: "The Shape of Water", k: "水ノ形" },
            { t: "A Bargain", k: "取引" },
            { t: "Moon Under Water", k: "水面ノ月" },
            { t: "Thirty Days", k: "三十日" },
            { t: "Rending Thunder", k: "裂雷" },
            { t: "Knife in the Dark", k: "闇ノ刃" },
            { t: "Spellbound II", k: "呪縛・弐" },
            { t: "Mind/A Stronger Man", k: "心/強キ者" },
            { t: "Body/Indra", k: "体/インドラ" },
            { t: "Soul/Uzumaki Naruto", k: "魂/うずまきナルト" },
            { t: "Out of the Shadows", k: "影ヨリ出デテ" },
            { t: "Through the Shadows", k: "影ヲ抜ケテ" },
            { t: "Above the Shadows", k: "影ノ上ヘ" },
            { t: "A Lesser Godly Feat", k: "小神業" },
            { t: "Training for the Job IV", k: "修行ノ業・四" },
            { t: "A Fiery Truce", k: "火炎ノ休戦" },
            { t: "Spellbound III", k: "呪縛・参" },
            { t: "The Realm Outside of Time", k: "時ノ外ノ世界" },
            { t: "Flight/Nine Swords", k: "飛翔/九刀" },
            { t: "Moonlit Nights", k: "月夜" },
            { t: "Fire, Smoke, Water", k: "火・煙・水" },
            { t: "Castle in the Sky", k: "天空ノ城" },
            { t: "Caged Tiger", k: "檻ノ虎" },
            { t: "Puppets on Chains", k: "鎖ノ傀儡" },
            { t: "Tangled", k: "縺レ" },
            { t: "Heirs to the Sharingan", k: "写輪眼ノ継嗣" },
            { t: "The Cost of Peace", k: "平和ノ代価" },
            { t: "Soul Harvest", k: "魂狩リ" },
            { t: "An Explosion in the Sky", k: "空ノ爆発" },
            { t: "Storm Chasers", k: "嵐追ウ者" },
            { t: "Bonds III", k: "絆・参" },
            { t: "Uzumaki", k: "うずまき" },
            { t: "Those Who Remain", k: "残ル者" },
            { t: "Phantom Pains/The Pyre", k: "幻肢痛/火葬" },
            { t: "Phantom Pains/Time", k: "幻肢痛/時" },
            { t: "Phantom Pains/The Tenth", k: "幻肢痛/第十" },
            { t: "Morning and Noon of Existence", k: "生ノ朝ト昼" },
            { t: "Uzumaki II", k: "うずまき・弐" },
            { t: "Bonds IV", k: "絆・四" },
            { t: "A Journey's End", k: "旅路ノ果テ" },
            { t: "Shōgun", k: "将軍" },
            { t: "The Ever-Changing World", k: "移リ行ク世" },
            { t: "The Wind's Call", k: "風ノ呼ビ声" },
        ];

        const CHAPTERS_14163903 = [
            { t: "Through the Ninja Glass Darkly", k: "忍ノ闇鏡越シ" },
            { t: "Through the Mirror's Cracks", k: "鏡ノ罅越シ" },
            { t: "Through a Decent Night", k: "マシナ夜越シ" },
            { t: "Domestic Scenes", k: "家庭ノ情景" },
            { t: "Hold Your Hand Out", k: "手ヲ差シ伸ベヨ" },
            { t: "\"We're All Worried About -\"", k: "「皆案ジテイル―」" },
            { t: "Helping Hands", k: "助ケノ手" },
            { t: "All for a Good Cause!", k: "大義ノタメ!" },
            { t: "World Eaters' Den", k: "食世者ノ巣" },
            { t: "The Paths We Choose", k: "選ビシ道" },
            { t: "Rivals, Masters and Students", k: "好敵手・師・弟子" },
            { t: "To Sing a Song About...", k: "唄ニ謳ウハ…" },
            { t: "Signs", k: "兆シ" },
            { t: "Journeys", k: "旅路" },
            { t: "To and From The Beyond", k: "彼岸ト此岸" },
            { t: "A Really Good Bribe", k: "真ノ賄賂" },
            { t: "The Frog and the Snake (Are Lost in Space-Time)", k: "蛙ト蛇(時空ニ迷ウ)" },
            { t: "Child(ren) in Time", k: "時ノ中ノ子等" },
            { t: "The (Brave) New World", k: "(勇敢ナ)新世界" },
            { t: "Crossing Back I", k: "渡リ戻リ・壱" },
			{ t: "Crossing Back II", k: "渡リ戻リ・弐" },
            { t: "Keeping it in the Family", k: "家族内ノ事" },
            { t: "Interdimensional Matters", k: "異次元ノ事情" },
            { t: "From Outer Space", k: "宇宙ノ彼方" },
            { t: "Do Ōtsutsuki Dream of Hospitable Seed Worlds?", k: "大筒木ハ恵ミノ種界ヲ夢ミルカ?" },
            { t: "The One (Jutsu) They Feared", k: "畏レラレシ一術" },
            { t: "The Devil You Know", k: "知ル悪魔" },
            { t: "Relics", k: "遺物" },
            { t: "The Emperor's New Heir", k: "帝ノ新キ世継" },
            { t: "A Bad Case of Whisky", k: "酒ニ酔ウ災イ" },
            { t: "Gama's Bad Fur Day", k: "ガマノ厄日" },
            { t: "To Become a Chūnin, I Must", k: "中忍ヘ、我" },
            { t: "The Not-So-Legendary Trio", k: "半端ナ三忍" },
            { t: "The Emperor's Watchful Eyes", k: "帝ノ眼差シ" },
            { t: "The Broken Circle", k: "壊レタ環" },
            { t: "A Civilian Sort of Mind", k: "民間人ノ心" },
            { t: "The Illusion of Control", k: "統制ノ幻" },
            { t: "The Ever-Rising Sun", k: "昇リ続クル日" },
            { t: "The Lesser Clan Days", k: "小氏族ノ日々" },
            { t: "Ōmagatoki / Crow 9", k: "逢魔時/鴉九" },
            { t: "The Road to Solitude", k: "孤独ヘノ道" },
            { t: "The Waterlogged Maze", k: "水浸シノ迷宮" },
            { t: "The Invitation", k: "招待状" },
            { t: "Seashore Serenade", k: "浜辺ノ小夜曲" },
            { t: "Fireproof", k: "防火" },
            { t: "Home", k: "故郷" },
            { t: "Akimichi Chōji and the Terrible Three", k: "秋道チョウジト恐ロシキ三人組" },
            { t: "A Cozy Night in the Land of Fire", k: "火ノ国ノ安ラカナ夜" },
            { t: "Stained by Moonlight", k: "月光ニ染マリテ" },
            { t: "Close Enough to Touch", k: "触レルホド近ク" },
            { t: "Embracing the Unknown", k: "未知ヲ抱イテ" },
            { t: "Bound by Ink, Delivered by Thought", k: "墨ニ縛ラレ、念ニ運バレ" },
            { t: "The Journey Beyond", k: "彼方ヘノ旅" },
            { t: "Uchiha Sarada and the Goblet of Fire", k: "うちはサラダト炎ノ盃" },
            { t: "Between Heaven and Earth", k: "天地ノ間ニ" },
            { t: "The Redhead Who Killed a God", k: "神ヲ殺メシ赤髪" },
            { t: "Beneath a Scarlet Sky", k: "緋色ノ空ノ下" },
            { t: "Cat's Eye", k: "猫眼" },
            { t: "Kagutsuchi", k: "火之迦具土" },
            { t: "Nacchan's Year of Darkness", k: "ナッチャンノ暗黒年代" },
            { t: "Uchiha Shisui and the Twin Tyrants", k: "うちはシスイト双暴君" },
            { t: "Amenonuhoko", k: "天沼矛" },
            { t: "Highstorm", k: "大嵐" },
            { t: "Of Dreams and Stardust", k: "夢ト星屑" },
            { t: "The Lost Boys", k: "失ワレシ少年達" },
            { t: "In the Wake of Butterflies", k: "蝶ノ航跡" },
            { t: "Sunder", k: "裂断" },
            { t: "When Words Fail", k: "言葉尽キル時" },
            { t: "The Lightning Tree", k: "雷ノ樹" },
            { t: "Storms and Change", k: "嵐ト変革" },
            { t: "Stargazer", k: "観星者" },
            { t: "Above the Silent Heavens", k: "静寂ノ天ノ上" },
            { t: "Mitsuki and the Tournament Within the Tournament", k: "ミツキト大会内ノ大会" },
            { t: "The Journey Beyond II", k: "彼方ヘノ旅・弐" },
            { t: "Lord of the Morning", k: "朝ノ君主" },
            { t: "Ark", k: "方舟" },
            { t: "A Glimpse of Heaven", k: "天ノ一瞥" },
            { t: "The Comforting Caress of Home", k: "安ラギノ抱擁、故郷ノ" },
            { t: "For Your Eyes Only", k: "汝ノ眼ニノミ" },
            { t: "Bright Open Skies", k: "開ケタ青空" },
            { t: "The Wizard Great and Terrible", k: "偉大ニシテ恐ロシキ魔導士" },
            { t: "Blue Elegy", k: "蒼キ哀歌" },
            { t: "The Way", k: "道" },
            { t: "Echoes and Whispers to Reach the Very Heavens", k: "天ニ届ク反響ト囁キ" },
            { t: "Why the Woodwide Web Was a Mistake", k: "樹網ハ過チナリ" },
            { t: "Stars of Different Kinds", k: "異ナル星々" },
            { t: "Parts/Tempered Hearts", k: "部分/鍛エラレシ心" },
            { t: "Parts/One Month", k: "部分/一月" },
            { t: "Parts/Good Morning", k: "部分/良キ朝" },
            { t: "Kings of Heaven", k: "天ノ王者" },
            { t: "Kings of Hell", k: "地獄ノ王者" },
            { t: "Fear of the Sage", k: "仙人ヘノ畏レ" },
            { t: "A Certain Sweetness", k: "或ル甘味" },
            { t: "Celestials/A Place to Belong", k: "天人/居場所" },
            { t: "Celestials/Crossing Stars", k: "天人/星渡リ" },
            { t: "Celestials/Halfway to Heaven", k: "天人/天ノ半バ" },
            { t: "Before the Dawn", k: "夜明ケ前" },
            { t: "Takamagahara", k: "高天原" },
            { t: "The Ocean", k: "大海" },
            { t: "Wind and Flame", k: "風ト炎" },
            { t: "Blades of the Celestials", k: "天人ノ刃" },
            { t: "That Which Shatters Waves", k: "波ヲ砕ク者" },
            { t: "Into the Storm", k: "嵐ノ中ヘ" },
            { t: "Kin/Those Who Fight", k: "同胞/戦ウ者" },
            { t: "Kin/Light and Shadow", k: "同胞/光ト影" },
            { t: "Kin/A Field of Silvergrass", k: "同胞/芒野" },
            { t: "The Sword That Cuts Dreams", k: "夢ヲ断ツ剣" },
            { t: "Home/Sole Survivor", k: "故郷/唯一ノ生存者" },
            { t: "Home/Legacy", k: "故郷/遺産" },
            { t: "Home/Ring", k: "故郷/環" },
            { t: "Home/Bridges", k: "故郷/架ケ橋" },
            { t: "A Spire to the Stars", k: "星ヘノ尖塔" },
            { t: "Home II", k: "故郷・弐" },
            { t: "For Whom the Sun Shines", k: "日ノ照ラス者ヘ" },
            { t: "Hand in Hand, Heart to Heart", k: "手ニ手ヲ、心ニ心ヲ" },
            { t: "Pleasant Days", k: "穏ヤカナ日々" },
            { t: "The Great and Terrible Flame-Bearer", k: "偉大ニシテ恐ロシキ炎ノ担イ手" },
            { t: "These Invisible Moments", k: "見エザル刹那" },
            { t: "Uzumaki Naruto vs. Peace", k: "うずまきナルト対平和" },
            { t: "All the Lights in the Sky", k: "空ノ全テノ光" },
            { t: "From the Ring, with Love — Ch.1", k: "環ヨリ、愛ヲ込メテ・壱" },
        ];

        const STORIES = {
            '14095149': CHAPTERS_14095149,
            '14163903': CHAPTERS_14163903,
        };

        const THEMES = {
            '14095149': { color: 'rgb(106, 85, 124)', shadow: 'rgba(106, 85, 124, 0.2)' },
            '14163903': { color: 'rgb(137, 70, 87)',  shadow: 'rgba(137, 70, 87, 0.2)' },
        };
        const DEFAULT_THEME = { color: 'rgb(106, 85, 124)', shadow: 'rgba(106, 85, 124, 0.2)' };

        function injectStyles(theme) {
            if (document.getElementById('ffn-kt-styles')) return;
            const css = `
                .ffn-kt-wrap {
                    display: block;
                    width: 100%;
                    margin: 1.5em 0 0.75em;
                    text-align: left;
                }
                .ffn-kt-kanji {
                    writing-mode: vertical-rl;
                    text-orientation: upright;
                    color: ${theme.color};
                    font-size: 2.5em;
                    font-weight: 200;
                    font-family: "Yuji Syuku", Meiryo, Osaka, sans-serif;
                    letter-spacing: 0.15em;
                    text-shadow: 3px 2px 3px ${theme.shadow};
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    white-space: pre;
                    position: relative;
                    left: 50%;
                    transform: translateX(-50%);
                    width: fit-content;
                }
                .ffn-kt-title {
                    font-size: 140%;
                    font-weight: 600;
                    font-family: "Noto Serif", Georgia, serif;
                    color: ${theme.color};
                    text-transform: uppercase;
                    position: relative;
                    text-align: center;
                    display: inline-block;
                    margin: 1em auto;
                    padding: 15px 20px;
                    left: 50%;
                    transform: translateX(-50%);
                    background-color: rgba(247, 243, 239, 0.1);
                }
                .ffn-kt-title::before {
                    content: '';
                    position: absolute;
                    top: 0; left: 0; right: 0; bottom: 0;
                    border: 1px solid ${theme.color};
                }
                .ffn-kt-title::after {
                    content: '';
                    position: absolute;
                    top: 3px; left: 3px; right: 3px; bottom: 3px;
                    border: 1px solid ${theme.color};
                }
            `;
            const style = document.createElement('style');
            style.id = 'ffn-kt-styles';
            style.textContent = css;
            (document.head || document.documentElement).appendChild(style);

            const fontLink = document.createElement('link');
            fontLink.rel = 'stylesheet';
            fontLink.href = 'https://fonts.googleapis.com/css2?family=Noto+Serif:wght@300;400;700&family=Yuji+Syuku&display=swap';
            (document.head || document.documentElement).appendChild(fontLink);
        }

        function currentStoryId() {
            const m = location.pathname.match(/^\/s\/(\d+)\//);
            return m ? m[1] : null;
        }

        function currentChapterNumber() {
            const m = location.pathname.match(/^\/s\/\d+\/(\d+)/);
            if (m) return parseInt(m[1], 10);
            const sel = document.querySelector('#chap_select');
            if (sel && sel.value) {
                const n = parseInt(sel.value, 10);
                if (!isNaN(n)) return n;
            }
            return null;
        }

        function animateKanjiAppear(spanEl) {
            const text = spanEl.textContent;
            spanEl.textContent = '';

            const letters = [];
            for (const ch of Array.from(text)) {
                if (/\s/.test(ch)) {
                    spanEl.appendChild(document.createTextNode(ch));
                } else {
                    const s = document.createElement('span');
                    s.style.display = 'inline-block';
                    s.style.opacity = '0';
                    s.textContent = ch;
                    spanEl.appendChild(s);
                    letters.push(s);
                }
            }

            const perCharDelay = 70;
            const charDuration = 950;

            letters.forEach((el, i) => {
                el.animate(
                    [
                        { transform: 'scale(4)', opacity: 0 },
                        { transform: 'scale(1)', opacity: 1 },
                    ],
                    {
                        duration: charDuration,
                        delay: perCharDelay * i,
                        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
                        fill: 'forwards',
                    }
                );
            });
        }

        function run() {
            if (document.getElementById('ffn-kt-wrap')) return true;

            const storyId = currentStoryId();
            const table = storyId && STORIES[storyId];
            if (!table || !table.length) return false;

            const n = currentChapterNumber();
            if (!n) return false;
            const data = table[n - 1];
            if (!data) {
                console.warn('[FFnet kanji title] no entry for chapter', n, 'of story', storyId);
                return false;
            }

            const story = document.querySelector('#storytext, .storytext, #storycontent');
            const firstSel = document.querySelector('[id="chap_select"]');
            if (!story && !firstSel) return false;

            injectStyles(THEMES[storyId] || DEFAULT_THEME);

            const wrap = document.createElement('div');
            wrap.className = 'ffn-kt-wrap';
            wrap.id = 'ffn-kt-wrap';

            const kanji = document.createElement('div');
            kanji.className = 'ffn-kt-kanji';
            kanji.setAttribute('aria-hidden', 'true');
            kanji.textContent = data.k;

            const title = document.createElement('div');
            title.className = 'ffn-kt-title';
            title.textContent = `${n} — ${data.t}`;

            wrap.appendChild(kanji);
            wrap.appendChild(title);

            if (story) {
                story.insertAdjacentElement('beforebegin', wrap);
            } else {
                firstSel.insertAdjacentElement('afterend', wrap);
            }

            if (document.fonts && document.fonts.ready) {
                document.fonts.ready.then(() => animateKanjiAppear(kanji));
            } else {
                animateKanjiAppear(kanji);
            }
            return true;
        }

        run();
    })());


    // =====================================================================
    // MODULE 8 — FanFiction.net Illustrations
    // Original @match: FFN stories 14312002 (Crimson Horizons), 14396658 (From the Ring, With Love)
    // + their story_preview.php pages
    // =====================================================================
    if (isFFNIllustrationStory()) whenReady(() => (function moduleFFNIllustrations() {
        const INLINE_LABEL = 'i';
        const EXTRA_WORD   = /\bextra\b/i;
        const TOKEN_RE = new RegExp(`(?:^|\\s)((${INLINE_LABEL})\\s*\\/\\s*([A-Za-z0-9]+(?:\\.(?:png|jpe?g|webp|gif))?))`, 'gi');
        const AN_PATTERN = /\bAN\s*:|A\s*\/\s*N\s*:|A\.\s*N\.|author'?s?\s+note/i;

        // i/CODE — a short image name ("i/bFH8cc", or "i/bFH8cc.jpg").
        // s/FILENAME — a named illustration (a full filename).
        // i/ looks in this story's folder; s/ (and e/ h/ eh/ below) always in CH-Illustrations.
        // The name runs to the end of the line, so it may hold spaces, dashes,
        // em-dashes, etc. ("s/87 — Extra — Bruises"). No extension → try
        // .png first, then the other formats. "s/he", "s/him" etc. are prose.
        // e/FILENAME — same lookup, but goes in a collapsible "Extra" box at
        // the very end of the chapter. s/ always goes in the normal gallery,
        // whatever its name says; only i/ codes still use the "Extra" keyword.
        // h/FILENAME — same lookup, but becomes a hover layer laid over the
        // nearest s/ image before it (same width, fades in over 1s).
        // eh/FILENAME — the same, but laid over the nearest e/ image instead.
        // A name stops early if another s/, e/, h/ or eh/ follows on the line.
        const SITE_TOKEN_RE = /(?:^|\s)((eh|[seh])\s*\/\s*(?!(?:he|him|his|her|hers|they|them)\b)((?:(?!\s+(?:eh|[seh])\s*\/)[^\n\r])+))/gi;
        const CAPTION_MAX = 80;

        function resolveRef(ref) {
            return findIllustrationUrl(ref.code, ref.site ? NAMED_ILLUS_FOLDER : undefined);
        }

        // Fallback (e.g. a story-preview page laid out differently): the
        // element holding the most direct <p> children.
        function storyRoot() {
            const known = document.querySelector('#storytext, .storytext, #storycontent');
            if (known) return known;
            let best = null, bestCount = 2;
            document.querySelectorAll('p').forEach((p) => {
                const parent = p.parentElement;
                if (!parent || parent === best) return;
                const count = Array.from(parent.children).filter((c) => c.tagName === 'P').length;
                if (count > bestCount) { best = parent; bestCount = count; }
            });
            return best;
        }

        function isExtraContext(block) {
            if (!block) return false;
            let text = block.textContent || '';
            const prev = block.previousElementSibling;
            if (prev) text += ' ' + (prev.textContent || '');
            return EXTRA_WORD.test(text);
        }

        function anInsertionPoint(root) {
            for (const el of Array.from(root.children)) {
                const txt = (el.textContent || '').trim();
                if (txt && AN_PATTERN.test(txt) && txt.length < 400) {
                    const prev = el.previousElementSibling;
                    if (prev && prev.tagName === 'HR') return prev;
                    return el;
                }
            }
            return null;
        }

        function injectStyles() {
            if (document.getElementById('cho-styles')) return;
            const css = `
                .cho-gallery { display: block; margin: 2em auto 1em; }
                .cho-illus { display: block; text-align: center; margin: 1.75em auto; }
                .cho-illus img {
                    max-width: 100%; height: auto; border-radius: 6px; cursor: zoom-in;
                }
                .cho-illus .cho-loading {
                    color: #999; font-style: italic;
                    font-family: "Noto Serif", "PT Serif", Georgia, serif; padding: .5em 0;
                }
                .cho-caption {
                    margin-top: .5em;
                    font-style: italic; font-size: .85em; color: #666;
                    font-family: "Noto Serif", "PT Serif", Georgia, serif;
                    text-align: center;
                }
                .cho-extra {
                    border: 1px solid rgba(117,7,5,.35);
                    border-radius: 12px;
                    padding: 1em 1.25em 1.25em;
                    margin: 2.5em auto 1em;
                    max-width: 65%;
                }
                .cho-extra > summary.cho-extra-label {
                    font-weight: 700; color: #750705;
                    font-family: "Noto Serif", "PT Serif", Georgia, serif;
                    text-transform: uppercase; letter-spacing: .08em; font-size: .9em;
                    text-align: center; margin-bottom: .75em;
                    cursor: pointer; list-style: none;
                }
                .cho-extra:not([open]) > summary.cho-extra-label { margin-bottom: 0; }
                .cho-extra > summary.cho-extra-label::-webkit-details-marker { display: none; }
                .cho-extra > summary.cho-extra-label::after { content: " ▸"; opacity: .7; }
                .cho-extra[open] > summary.cho-extra-label::after { content: " ▾"; }
                .cho-overlay {
                    position: fixed; inset: 0; z-index: 100000;
                    background: rgba(0,0,0,.85);
                    display: flex; align-items: center; justify-content: center; cursor: zoom-out;
                }
                .cho-overlay img { max-width: 92%; max-height: 92%; border-radius: 8px; box-shadow: 0 6px 30px rgba(0,0,0,.6); }
                .cho-hover-wrap {
                    position: relative; display: inline-block; max-width: 100%;
                    line-height: 0; vertical-align: top;
                }
                .cho-hover-wrap > img { display: block; }
                .cho-hover-wrap > img.cho-hover-img {
                    position: absolute; top: 0; left: 0; width: 100%; height: auto;
                    opacity: 0; transition: opacity 1s;
                }
                .cho-hover-wrap:hover > img.cho-hover-img,
                .cho-hover-wrap.cho-hover-on > img.cho-hover-img { opacity: 1; }
            `;
            const style = document.createElement('style');
            style.id = 'cho-styles';
            style.textContent = css;
            (document.head || document.documentElement).appendChild(style);

            const fontLink = document.createElement('link');
            fontLink.rel = 'stylesheet';
            fontLink.href = 'https://fonts.googleapis.com/css2?family=Noto+Serif:ital,wght@0,400;0,700;1,400&display=swap';
            (document.head || document.documentElement).appendChild(fontLink);
        }

        function openImageOverlay(src) {
            const overlay = document.createElement('div');
            overlay.className = 'cho-overlay';
            const img = document.createElement('img');
            img.src = src;
            overlay.appendChild(img);
            overlay.addEventListener('click', () => overlay.remove());
            document.body.appendChild(overlay);
        }

        // Lay the h/ image over the s/ one. On mouse devices it fades in on
        // hover and a click zooms it; on touch screens (no hover) a tap
        // toggles it instead.
        function addHoverLayer(wrap, name, caption) {
            findIllustrationUrl(name, NAMED_ILLUS_FOLDER).then((url) => {
                if (!url) return;
                const himg = document.createElement('img');
                himg.className = 'cho-hover-img';
                himg.alt = caption || name;
                himg.addEventListener('click', () => {
                    if (window.matchMedia && window.matchMedia('(hover: none)').matches) {
                        wrap.classList.toggle('cho-hover-on');
                    } else {
                        openImageOverlay(url);
                    }
                });
                himg.src = url;
                wrap.appendChild(himg);
            });
        }

        function buildIllustration(ref, opts = {}) {
            const code = ref.code;
            const extra = !!opts.extra;
            const caption = opts.caption || '';

            const fig = document.createElement('figure');
            fig.className = 'cho-illus';

            const loading = document.createElement('div');
            loading.className = 'cho-loading';
            loading.textContent = 'Loading image…';
            fig.appendChild(loading);

            resolveRef(ref).then((url) => {
                loading.remove();
                if (!url) return;
                const img = document.createElement('img');
                img.alt = caption || code;
                img.addEventListener('click', () => openImageOverlay(url));
                img.src = url;
                if (ref.hoverCode) {
                    const wrap = document.createElement('div');
                    wrap.className = 'cho-hover-wrap';
                    wrap.appendChild(img);
                    fig.appendChild(wrap);
                    addHoverLayer(wrap, ref.hoverCode, caption);
                } else {
                    fig.appendChild(img);
                }
                if (caption) {
                    const cap = document.createElement('figcaption');
                    cap.className = 'cho-caption';
                    cap.textContent = caption;
                    fig.appendChild(cap);
                }
            });

            if (!extra) return fig;

            const details = document.createElement('details');
            details.className = 'cho-extra';
            const summary = document.createElement('summary');
            summary.className = 'cho-extra-label';
            summary.textContent = 'Extra';
            details.appendChild(summary);
            details.appendChild(fig);
            return details;
        }

        function cleanResidual(block, codes) {
            let t = block.textContent || '';
            (codes || []).forEach((c) => { t = t.split(c).join(' '); });
            return t.replace(EXTRA_WORD, ' ')
                    .replace(/[\s:()\[\]|.–—\-]+/g, ' ')
                    .trim();
        }

        function collectCodes(root) {
            const refs = [];
            const touched = new Set();
            const codesByBlock = new Map();

            // kind: 'i' (short code), or 's' / 'e' / 'h' / 'eh' (full filename).
            function register(code, block, kind = 'i') {
                const extra = kind === 'i' ? isExtraContext(block) : (kind === 'e' || kind === 'eh');
                refs.push({ code, kind, site: kind !== 'i', hover: kind === 'h' || kind === 'eh', extra, block });
                if (block) {
                    touched.add(block);
                    if (!codesByBlock.has(block)) codesByBlock.set(block, []);
                    codesByBlock.get(block).push(code);
                }
            }

            root.querySelectorAll('.ffn-image-btn').forEach((btn) => {
                const code = (btn.textContent || '').trim();
                if (!code) return;
                register(code, btn.closest('p, div, li, blockquote'));
                btn.remove();
            });

            const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
            const textNodes = [];
            let node;
            while ((node = walker.nextNode())) {
                const p = node.parentNode;
                if (!p) continue;
                if (p.closest && p.closest('script, style, .cho-illus, .cho-gallery')) continue;
                textNodes.push(node);
            }
            textNodes.forEach((tn) => {
                const text = tn.textContent;
                const found = [];
                let m;
                TOKEN_RE.lastIndex = 0;
                while ((m = TOKEN_RE.exec(text)) !== null) {
                    const start = m.index + (m[0].length - m[1].length);
                    found.push({ code: m[3], start, end: start + m[1].length });
                }
                SITE_TOKEN_RE.lastIndex = 0;
                while ((m = SITE_TOKEN_RE.exec(text)) !== null) {
                    const name = m[3].replace(/\s+/g, ' ').trim(); // \s also folds NBSP into a space
                    if (!name) continue;
                    const start = m.index + (m[0].length - m[1].length);
                    found.push({ code: name, kind: m[2].toLowerCase(), start, end: start + m[1].length });
                }
                if (!found.length) return;

                // In document order; drop any token swallowed by an earlier s/ name.
                found.sort((a, b) => a.start - b.start);
                const hits = [];
                found.forEach((h) => {
                    if (!hits.length || h.start >= hits[hits.length - 1].end) hits.push(h);
                });

                const block = tn.parentNode.closest ? tn.parentNode.closest('p, div, li, blockquote') : null;
                let out = '';
                let last = 0;
                hits.forEach((h) => {
                    out += text.slice(last, h.start);
                    register(h.code, block, h.kind);
                    last = h.end;
                });
                out += text.slice(last);
                tn.textContent = out;
            });

            const residualFor = new Map();
            touched.forEach((b) => residualFor.set(b, cleanResidual(b, codesByBlock.get(b))));
            refs.forEach((r) => {
                const res = r.block ? (residualFor.get(r.block) || '') : '';
                r.caption = res.length <= CAPTION_MAX ? res : '';
            });
            touched.forEach((b) => {
                if (!b.isConnected) return;
                if (b.querySelector('img, .cho-illus, .ffn-image-btn')) return;
                if ((residualFor.get(b) || '').length <= CAPTION_MAX) b.remove();
            });

            // Fold each h/ into the nearest s/ before it, and each eh/ into the
            // nearest e/. One with no free base to sit on (none yet, or that
            // one already has a hover) just shows as an ordinary image, in the
            // gallery (h/) or an Extra box (eh/).
            const shown = [];
            const lastBase = { s: null, e: null };
            refs.forEach((r) => {
                const baseKind = r.kind === 'h' ? 's' : r.kind === 'eh' ? 'e' : null;
                const base = baseKind && lastBase[baseKind];
                if (base && !base.hoverCode) {
                    base.hoverCode = r.code;
                    return;
                }
                shown.push(r);
                if (r.kind === 's' || r.kind === 'e') lastBase[r.kind] = r;
            });

            return {
                normals: shown.filter((r) => !r.extra),
                extras: shown.filter((r) => r.extra),
            };
        }

        const PREF_KEY = 'cho-illustrations-enabled';
        function illustrationsEnabled() {
            return localStorage.getItem(PREF_KEY) !== 'off'; // default ON
        }

        // Reader toggle, placed just left of the Follow/Fav button. Flipping it
        // saves the preference locally and reloads so it takes effect cleanly. Hopefully.
        function addToggleButton() {
            if (document.getElementById('cho-toggle')) return;
            const follow = document.querySelector('button.icon-heart')
                || Array.from(document.querySelectorAll('button')).find((b) => /follow\s*\/\s*fav/i.test(b.textContent || ''));
            if (!follow) return;
            const on = illustrationsEnabled();
            const btn = document.createElement('button');
            btn.id = 'cho-toggle';
            btn.type = 'button';
            btn.className = 'btn pull-right icon-picture';
            btn.textContent = on ? ' Illustrations: On' : ' Illustrations: Off';
            btn.title = 'Show story illustrations inline (your choice is remembered on this device)';
            btn.style.opacity = on ? '' : '0.55';
            btn.addEventListener('click', () => {
                localStorage.setItem(PREF_KEY, illustrationsEnabled() ? 'off' : 'on');
                location.reload();
            });
            follow.insertAdjacentElement('afterend', btn);
        }

        function run() {
            addToggleButton();
            if (!illustrationsEnabled()) return;

            const root = storyRoot();
            if (!root || root.dataset.choDone) return;
            root.dataset.choDone = '1';

            injectStyles();
            const { normals, extras } = collectCodes(root);
            if (!normals.length && !extras.length) return;

            if (normals.length) {
                const gallery = document.createElement('div');
                gallery.className = 'cho-gallery';
                normals.forEach((r) => gallery.appendChild(buildIllustration(r, { caption: r.caption })));
                const an = anInsertionPoint(root);
                if (an) root.insertBefore(gallery, an);
                else root.appendChild(gallery);
            }

            extras.forEach((r) => root.appendChild(buildIllustration(r, { extra: true, caption: r.caption })));
        }

        run();
    })());


    // =====================================================================
    // MODULE 9 — AO3 Illustrations from GitHub
    // On previous AO3 works, images (and links to images) hosted on
    // lensdump / l3n.co are switched to the same file in that story's
    // GitHub folder. A file that isn't on GitHub yet keeps its original
    // address, so nothing breaks while the folders fill up.
    // =====================================================================
    const AO3_ILLUS_FOLDERS = {
        '39294225': 'Indra-Illustrations',      // Indra
        '42794847': 'IndraExtra-Illustrations', // Indra: Extra
        '52616674': 'CH-Illustrations',         // Crimson Horizons
        '59274742': 'FTRWL-Illustrations',      // From the Ring, With Love
        '50560177': 'ITQCOTHO-Illustrations',   // In the Quiet Confines of the Hokage's Office
    };
    const ao3WorkId = () => (location.pathname.match(/^\/works\/(\d+)/) || [])[1] || '';

    if (isAO3WorkOrChap() && AO3_ILLUS_FOLDERS[ao3WorkId()]) whenReady(() => (function moduleAO3IllustrationsFromGitHub() {
        const folder = AO3_ILLUS_FOLDERS[ao3WorkId()];
        const LENSDUMP_RE = /^https?:\/\/(?:[a-z0-9]+\.)*(?:lensdump\.com|l3n\.co)\/(?:i\/)?([A-Za-z0-9]+)(\.(?:png|jpe?g|webp|gif))?(?:[?#].*)?$/i;

        // Same filename first; if that isn't on GitHub, any other extension.
        function githubUrlFor(code, ext) {
            return (ext ? findIllustrationUrl(code + ext, folder) : Promise.resolve(null))
                .then((url) => url || findIllustrationUrl(code, folder));
        }

        function swapImage(img) {
            const original = img.getAttribute('src') || '';
            const m = original.match(LENSDUMP_RE);
            if (!m || img.dataset.ghSwapped) return;
            img.dataset.ghSwapped = '1';
            const [, code, ext] = m;

            // Fast path: point straight at the same filename on GitHub.
            img.addEventListener('error', function fallback() {
                img.removeEventListener('error', fallback);
                githubUrlFor(code, '').then((url) => {
                    img.src = (url && url !== img.src) ? url : original;
                });
            });
            img.src = ILLUS_ROOT + folder + '/' + code + (ext || '.png').toLowerCase();
        }

        function swapLink(a) {
            const original = a.getAttribute('href') || '';
            const m = original.match(LENSDUMP_RE);
            if (!m || a.dataset.ghSwapped) return;
            a.dataset.ghSwapped = '1';
            githubUrlFor(m[1], m[2] && m[2].toLowerCase()).then((url) => { if (url) a.href = url; });
        }

        const root = document.getElementById('main') || document.body;
        root.querySelectorAll('img[src]').forEach(swapImage);
        root.querySelectorAll('a[href]').forEach(swapLink);
    })());


    // =====================================================================
    // MODULE 10 — FanFiction.net Profile Shelf
    // Original @match: FFN profile ~stroke6 / u/15463812 (desktop + mobile)
    // Replaces "stroke-6 (dot) github (dot) io" with the EPUB/MOBI download cards
    // from stroke-6.github.io, plus a matching "My Links" card to the site.
    // =====================================================================
    if (isFFNStroke6Profile()) whenReady(() => (function moduleFFNProfileShelf() {
        const SITE_URL = 'https://stroke-6.github.io/';
        const SITE_RE = /stroke-6\s*\(\s*dot\s*\)\s*github\s*\(\s*dot\s*\)\s*io/i;
        const EPUB_BASE = 'https://github.com/stroke-6/AO3/releases/download/epubs/';
        const COVER_BASE = 'https://stroke-6.github.io/AO3/images/epub-covers/';
        const RELEASE_API = 'https://api.github.com/repos/stroke-6/AO3/releases/tags/epubs';

        // Same order and colours as the Stories shelf on stroke-6.github.io.
        const BOOKS = [
            { title: 'Crimson Horizons',         file: 'Crimson_Horizons.epub',        cover: 'CH.jpg',    color: '#901f21' },
            { title: 'Indra',                    file: 'Indra.epub',                   cover: 'Indra.jpg', color: '#6d3b6a' },
            { title: 'Indra: Extra',             file: 'Indra_Extra.epub',             cover: 'IE.jpg',    color: '#9b5566' },
            { title: 'From the Ring, With Love', file: 'From_the_Ring_With_Love.epub', cover: 'FTRWL.jpg', color: '#b45309' },
        ];
        // Formats offered for each book, all in the "epubs" release (MOBIs come from mobi.yml).
        const FORMATS = ['epub', 'mobi'];
        const LINKS_COLOR = '#1a1a1a';
        // Cards as a share of the picture-height they could fill (1 = full height).
        const CARD_SCALE = 0.85;

        const style = document.createElement('style');
        style.textContent = `
            /* Desktop: one row of five beside the profile picture (the grid steps around the
               float on its own). --s6-w is set by alignToPicture() so the cards end level
               with the picture; 154px is the picture's own width. */
            .s6-shelf {
                display: grid; grid-template-columns: repeat(5, minmax(0, var(--s6-w, 154px)));
                gap: 14px; margin: 12px 4em 16px 0; padding: 0 6px 6px 0;
                font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
                text-align: left; line-height: 1.2;
            }
            /* Phones: no picture, no side margins, let the cards wrap. */
            @media (max-width: 700px) {
                .s6-shelf { grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); margin-left: 0; margin-right: 0; }
            }
            /* Profile picture dressed like the site's quiet tiles, with room around it. */
            #bio > img.cimage {
                padding: 0 !important; border: 2px solid #e2e2dc !important; border-radius: 10px !important;
                box-shadow: 6px 6px 0 #e2e2dc; margin: 6px 16px 16px 6px !important;
                object-fit: cover; background: #fff;
            }
            /* Drop the 300×250 ad floated beside the bio so the shelf gets that width. */
            td:has(> #bio) > div:has(> ins.adsbygoogle) { display: none !important; }
            /* Keep the floated picture inside the bio instead of spilling onto "My Stories". */
            #bio::after { content: ""; display: block; clear: both; }
            .s6-card {
                display: flex; flex-direction: column; min-width: 0; background: #fff;
                border: 2px solid var(--c); border-radius: 10px; overflow: hidden;
                box-shadow: 6px 6px 0 var(--c); text-decoration: none !important;
                transition: transform .12s ease, box-shadow .12s ease;
            }
            .s6-card:hover, .s6-card:focus-visible, .s6-card:focus-within { transform: translate(3px, 3px); box-shadow: 3px 3px 0 var(--c); }
            .s6-card:active { transform: translate(6px, 6px); box-shadow: 0 0 0 var(--c); }
            .s6-card img { display: block; width: 100%; aspect-ratio: 1; object-fit: cover; margin: 0; border: 0; }
            .s6-cover { display: block; }
            .s6-face { display: block; width: 100%; aspect-ratio: 1; color: var(--c); background: #fff; }
            .s6-meta {
                flex: 1; padding: .45rem .65rem; border-top: 2px solid var(--c);
                font-size: .72rem; font-weight: 700; color: var(--c);
                white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
            }
            /* Book cards: "EPUB 58 MB" over "MOBI 57 MB", one link each (the cards are ~85px wide,
               too narrow for the site's single "EPUB · N MB | MOBI · N MB" line). */
            .s6-meta.s6-formats { display: flex; flex-direction: column; padding-left: .4rem; padding-right: .4rem; font-size: .68rem; }
            .s6-formats a { color: var(--c) !important; text-decoration: none !important; overflow: hidden; text-overflow: ellipsis; }
            .s6-formats a:hover, .s6-formats a:focus-visible { text-decoration: underline !important; text-underline-offset: 2px; }
            .s6-formats .s6-sep { display: none; }
        `;
        document.head.appendChild(style);

        function card(href, color, faceEl, metaText, title) {
            const a = document.createElement('a');
            a.className = 's6-card';
            a.href = href;
            a.title = title;
            a.style.setProperty('--c', color);
            a.appendChild(faceEl);
            const meta = document.createElement('div');
            meta.className = 's6-meta';
            meta.textContent = metaText;
            a.appendChild(meta);
            return { a, meta };
        }

        // A book: the cover downloads the EPUB, the strip under it has one link per format.
        // `labels` collects each format link by its release file name, for fillSizes().
        function bookCard(b, labels) {
            const box = document.createElement('div');
            box.className = 's6-card';
            box.style.setProperty('--c', b.color);

            const cover = document.createElement('a');
            cover.className = 's6-cover';
            cover.href = EPUB_BASE + b.file;
            cover.title = `Download ${b.title} (EPUB)`;
            const img = document.createElement('img');
            img.src = COVER_BASE + b.cover;
            img.alt = b.title;
            img.loading = 'lazy';
            cover.appendChild(img);
            box.appendChild(cover);

            const meta = document.createElement('div');
            meta.className = 's6-meta s6-formats';
            FORMATS.forEach((fmt, i) => {
                if (i) {
                    const sep = document.createElement('span');
                    sep.className = 's6-sep';
                    sep.setAttribute('aria-hidden', 'true');
                    sep.textContent = '|';
                    meta.appendChild(sep);
                }
                const file = b.file.replace(/\.epub$/, '.' + fmt);
                const link = document.createElement('a');
                link.href = EPUB_BASE + file;
                link.title = `Download ${b.title} (${fmt.toUpperCase()})`;
                link.textContent = fmt.toUpperCase();
                labels[file] = link;
                meta.appendChild(link);
            });
            box.appendChild(meta);
            return box;
        }

        function buildShelf() {
            const shelf = document.createElement('div');
            shelf.className = 's6-shelf';
            const labels = {};

            BOOKS.forEach((b) => shelf.appendChild(bookCard(b, labels)));

            // Drawn to sit with the covers: emblem and serif title.
            const face = document.createElement('div');
            face.className = 's6-face';
            face.innerHTML = `
                <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
                    <circle cx="50" cy="40" r="19" fill="#fff" stroke="currentColor" stroke-width="2.5"/>
                    <circle cx="50" cy="40" r="14" fill="none" stroke="currentColor" stroke-width="1" opacity=".5"/>
                    <path d="M43 47l14-14M46 33h11v11" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
                    <text x="50" y="80" text-anchor="middle" fill="currentColor"
                          font-family="Merriweather, Georgia, serif" font-weight="700" font-size="14" letter-spacing=".5">MY LINKS</text>
                </svg>`;
            const links = card(SITE_URL, LINKS_COLOR, face, 'stroke-6.github.io', 'stroke-6.github.io');
            links.a.target = '_blank';
            links.a.rel = 'noopener';
            shelf.appendChild(links.a);

            fillSizes(labels);
            return shelf;
        }

        // Like the site, sizes come from the release ("EPUB 58 MB", without the site's "·" to
        // fit the narrow cards); labels stay "EPUB" / "MOBI" on failure or before a MOBI exists.
        function fillSizes(labels) {
            if (typeof GM_xmlhttpRequest !== 'function') return;
            GM_xmlhttpRequest({
                method: 'GET',
                url: RELEASE_API,
                onload(res) {
                    try {
                        JSON.parse(res.responseText).assets.forEach((asset) => {
                            const label = labels[asset.name];
                            if (label) label.textContent = asset.name.split('.').pop().toUpperCase() + ' ' + Math.max(1, Math.round(asset.size / 1e6)) + ' MB';
                        });
                    } catch (e) { /* keep "EPUB" / "MOBI" */ }
                }
            });
        }

        function processTextNodes() {
            const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
                acceptNode(node) {
                    const parent = node.parentNode;
                    if (!parent || /^(SCRIPT|STYLE|TEXTAREA)$/.test(parent.tagName)) return NodeFilter.FILTER_REJECT;
                    if (parent.closest('.s6-shelf')) return NodeFilter.FILTER_REJECT;
                    return SITE_RE.test(node.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
                }
            });
            const nodes = [];
            while (walker.nextNode()) nodes.push(walker.currentNode);

            nodes.forEach((node) => {
                const m = node.nodeValue.match(SITE_RE);
                if (!m) return;
                const after = node.splitText(m.index);
                after.nodeValue = after.nodeValue.slice(m[0].length);
                node.parentNode.insertBefore(buildShelf(), after);
            });
            document.querySelectorAll('.s6-shelf').forEach(alignToPicture);
        }

        // Sizes the cards so their bottoms line up with the profile picture's; when the
        // row is too narrow for that, the smaller cards are nudged down to the same line.
        function alignToPicture(shelf) {
            const pic = document.querySelector('#bio > img.cimage');
            shelf.style.removeProperty('--s6-w');
            shelf.style.removeProperty('padding-top');
            if (!pic || window.innerWidth <= 700) return;

            const first = shelf.querySelector('.s6-card');
            // Sized from a one-line strip ("My Links"), so the second format line on the book
            // cards hangs just below the picture instead of shrinking the covers.
            const meta = (shelf.querySelector('a.s6-card .s6-meta') || first.querySelector('.s6-meta')).offsetHeight;
            const room = pic.getBoundingClientRect().bottom - first.getBoundingClientRect().top;
            shelf.style.setProperty('--s6-w', Math.max(80, (room - meta) * CARD_SCALE) + 'px');

            const short = pic.getBoundingClientRect().bottom - first.getBoundingClientRect().bottom;
            // Padding, not margin: the shelf's top margin collapses into the bio <p>'s.
            if (short > 0) shelf.style.paddingTop = short + 'px';
        }

        let alignFrame = 0;
        window.addEventListener('resize', () => {
            cancelAnimationFrame(alignFrame);
            alignFrame = requestAnimationFrame(() => document.querySelectorAll('.s6-shelf').forEach(alignToPicture));
        });

        processTextNodes();
        window.addEventListener('load', processTextNodes, { once: true });
    })());

    // =====================================================================
    // MODULE 11 — Crimson Horizons Kanji Animations (AO3 + FFN)
    // =====================================================================
    const isCHAO3 = () => onUrl(/^https:\/\/archiveofourown\.org\/works\/52616674(\/|\?|#|$)/);
    const isCHFFN = () =>
        onUrl(/^https?:\/\/(www\.|m\.)?fanfiction\.net\/s\/14312002\//) ||
        onUrl(/^https?:\/\/(www\.|m\.)?fanfiction\.net\/story\/story_preview\.php\?(?:[^#]*&)?storyid=14312002(?!\d)/);

    if (isCHAO3() || isCHFFN()) (function moduleCHKanjiAnimations() {
        const DEFAULT_EFFECT = 'Chromatic Tremor';

        const CHAPTER_EFFECTS = {
            '1':  'Snowveil',
            '2':  'Snowveil',
            '7':  'Snowveil',
            '24': 'Snowveil',
            '25': 'Snowveil',
            '65': 'Snowveil',
        };

        const INK = { on: true, scale: 60, duration: 2300, margin: 22 };

        const SEL = '> img.kanji';
        const reduceMotion = false;

        const EFFECTS = [
            { id: 'none', label: 'Off', css: '' },

            { id: 'tremor', label: 'Chromatic Tremor', css: `
                .ck-tremor ${SEL}{animation:ck-tremor 5.5s steps(1,end) infinite}
                @keyframes ck-tremor{
                    0%,86%,100%{transform:translate(0,0);filter:none}
                    88%{transform:translate(-1.5px,.5px);
                        filter:drop-shadow(2px 0 0 rgba(200,20,20,.7)) drop-shadow(-2px 0 0 rgba(30,80,160,.5))}
                    90%{transform:translate(1.5px,-.5px);
                        filter:drop-shadow(-3px 0 0 rgba(200,20,20,.8)) drop-shadow(3px 0 0 rgba(30,80,160,.6))}
                    92%{transform:translate(-1px,0);
                        filter:drop-shadow(2px 0 0 rgba(200,20,20,.6)) drop-shadow(-2px 0 0 rgba(30,80,160,.4))}
                    94%{transform:translate(0,0);filter:none}}` },

            { id: 'snowveil', label: 'Snowveil', css: `
                .ck-snowveil{position:relative}
                .ck-snowveil canvas{position:absolute;inset:0;pointer-events:none;z-index:3}
                .ck-snowveil ${SEL}{filter:saturate(.9) brightness(1.03)}`,
                attach(stage, img) {
                    const cv = document.createElement('canvas');
                    stage.appendChild(cv);
                    const ctx = cv.getContext('2d');
                    let W, H, raf, parts = [];
                    const size = () => { const r = img.getBoundingClientRect(); W = cv.width = r.width || 250; H = cv.height = r.height || 250; };
                    const spawn = () => ({ x: Math.random() * W, y: -5, r: Math.random() * 1.8 + .5,
                        vy: Math.random() * .5 + .25, drift: Math.random() * 2 * Math.PI,
                        sway: Math.random() * .5 + .2, a: Math.random() * .5 + .35 });
                    size(); addEventListener('resize', size);
                    for (let i = 0; i < 40; i++) { const p = spawn(); p.y = Math.random() * H; parts.push(p); }
                    const tick = () => {
                        ctx.clearRect(0, 0, W, H);
                        for (const p of parts) {
                            p.drift += 0.02; p.y += p.vy; p.x += Math.sin(p.drift) * p.sway;
                            if (p.y > H + 6) Object.assign(p, spawn());
                            ctx.beginPath();
                            ctx.fillStyle = `rgba(235,245,255,${p.a})`;
                            ctx.shadowColor = 'rgba(220,238,255,.8)'; ctx.shadowBlur = 4;
                            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
                        }
                        raf = requestAnimationFrame(tick);
                    };
                    raf = requestAnimationFrame(tick);
                    return () => { cancelAnimationFrame(raf); removeEventListener('resize', size); cv.remove(); };
                } },
        ];

        function resolveEffect(name) {
            if (!name) return null;
            const n = String(name).trim().toLowerCase();
            return EFFECTS.find(e =>
                e.id === n ||
                e.label.toLowerCase() === n ||
                e.label.replace(/^\s*\d+\s*·\s*/, '').trim().toLowerCase() === n
            ) || null;
        }
        const defaultEffect = () => resolveEffect(DEFAULT_EFFECT) || EFFECTS[1];

        function chapterTitleFor(stage) {
            const p = stage.closest('p') || stage.parentElement;
            let el = p ? p.nextElementSibling : null;
            for (let i = 0; el && i < 4; i++, el = el.nextElementSibling) {
                const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
                if (/[—–-]/.test(txt) && txt.length <= 80) return txt;
            }
            return '';
        }

        function effectForChapter(rawTitle) {
            const m = rawTitle.match(/^\s*(\S+)\s*[—–-]\s*(.+?)\s*$/);
            const num = m ? m[1].trim() : '';
            const title = m ? m[2].trim() : rawTitle.trim();
            const candidates = [rawTitle.trim(), num, title].filter(Boolean).map(s => s.toLowerCase());
            for (const key of Object.keys(CHAPTER_EFFECTS)) {
                if (candidates.includes(key.trim().toLowerCase()))
                    return resolveEffect(CHAPTER_EFFECTS[key]) || defaultEffect();
            }
            return defaultEffect();
        }

        const style = document.createElement('style');
        style.id = 'ck-styles';
        style.textContent = EFFECTS.map(e => e.css).join('\n');
        (document.head || document.documentElement).appendChild(style);

        const inkArmed = INK.on && !reduceMotion && ('IntersectionObserver' in window);
        if (inkArmed) {
            const hide = document.createElement('style');
            hide.id = 'ck-ink-hide';
            hide.textContent = `
                img.kanji{visibility:hidden}
                @property --ck-a{syntax:'<percentage>';inherits:false;initial-value:100%}
                p:has(img.kanji) + p :is(strong.strongred,strong.ck-title):not(.ck-ready){opacity:0}
                .ck-ch{display:inline-block;white-space:pre}
                .ck-armed .ck-ch,.ck-armed::before,.ck-armed::after{opacity:0}
                .ck-go .ck-ch{-webkit-mask:linear-gradient(90deg,#000 var(--ck-a),transparent calc(var(--ck-a) + 5px));
                    mask:linear-gradient(90deg,#000 var(--ck-a),transparent calc(var(--ck-a) + 5px));
                    animation:ck-lw .17s cubic-bezier(.35,0,.45,1) calc(var(--d) * 1ms) both,
                        ck-dry .6s ease-out calc(var(--d) * 1ms) backwards}
                .ck-done .ck-ch{-webkit-mask:none;mask:none}
                @keyframes ck-lw{from{--ck-a:-20%}to{--ck-a:100%}}
                @keyframes ck-dry{from{text-shadow:0 0 5px currentColor,0 0 1px currentColor;filter:blur(.5px)}to{text-shadow:0 0 0 transparent;filter:none}}
                .ck-go::before{animation:ck-sweep .55s cubic-bezier(.5,.1,.3,1) calc(var(--ck-td) * 1ms - 150ms) both}
                .ck-go::after{animation:ck-sweep .55s cubic-bezier(.5,.1,.3,1) calc(var(--ck-td) * 1ms + 30ms) both}
                @keyframes ck-sweep{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}`;
            (document.head || document.documentElement).appendChild(hide);
        }

        function stages() {
            const out = [];
            document.querySelectorAll('img.kanji').forEach(img => {
                let stage = img.closest('.ck-fx-stage');
                if (!stage) {
                    stage = document.createElement('span');
                    stage.className = 'ck-fx-stage';
                    stage.style.display = 'inline-block';
                    img.parentNode.insertBefore(stage, img);
                    stage.appendChild(img);
                }
                out.push({ stage, img });
            });
            return out;
        }

        function applyOne(stage, img, effect) {
            if (stage._ckCleanup) { stage._ckCleanup(); stage._ckCleanup = null; }
            EFFECTS.forEach(e => stage.classList.remove('ck-' + e.id));
            img.style.transform = ''; img.style.filter = '';
            if (effect.id === 'none') return;
            stage.classList.add('ck-' + effect.id);
            if (!reduceMotion && effect.attach) stage._ckCleanup = effect.attach(stage, img);
        }

        function applyAll() {
            for (const { stage, img } of stages())
                applyOne(stage, img, effectForChapter(chapterTitleFor(stage)));
        }

        const SVGNS = 'http://www.w3.org/2000/svg';
        let warpSeq = 0, warpDefs;
        function makeWarpFilter(baseFrequency = 0.015, numOctaves = 3) {
            if (!warpDefs) {
                warpDefs = document.createElementNS(SVGNS, 'svg');
                warpDefs.setAttribute('aria-hidden', 'true');
                warpDefs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
                document.body.appendChild(warpDefs);
            }
            const id = 'ck-warp-' + (++warpSeq);
            const filter = document.createElementNS(SVGNS, 'filter');
            filter.setAttribute('id', id);
            filter.setAttribute('x', '-50%'); filter.setAttribute('y', '-50%');
            filter.setAttribute('width', '200%'); filter.setAttribute('height', '200%');
            filter.setAttribute('color-interpolation-filters', 'sRGB');
            const turb = document.createElementNS(SVGNS, 'feTurbulence');
            turb.setAttribute('type', 'fractalNoise');
            turb.setAttribute('baseFrequency', baseFrequency);
            turb.setAttribute('numOctaves', numOctaves);
            turb.setAttribute('seed', Math.floor(Math.random() * 100));
            turb.setAttribute('result', 'warp');
            const disp = document.createElementNS(SVGNS, 'feDisplacementMap');
            disp.setAttribute('in', 'SourceGraphic'); disp.setAttribute('in2', 'warp');
            disp.setAttribute('xChannelSelector', 'R'); disp.setAttribute('yChannelSelector', 'B');
            filter.append(turb, disp); warpDefs.append(filter);
            return { id, disp, filter };
        }

        const revealed = new WeakSet();
        const easeOut = t => 1 - Math.pow(1 - t, 4);
        function inkReveal(stage) {
            const img = stage.querySelector('img.kanji');
            if (img) img.style.visibility = 'visible';
            if (reduceMotion || !INK.on) return;
            const { id, disp, filter } = makeWarpFilter();
            disp.setAttribute('scale', INK.scale);
            // filter the stage, not the img, so it composes with the effect
            stage.style.filter = `url(#${id})`;
            stage.style.opacity = '0';
            const t0 = performance.now();
            (function step(now) {
                const t = Math.min(1, (now - t0) / INK.duration);
                disp.setAttribute('scale', (INK.scale * (1 - easeOut(t))).toFixed(2));
                stage.style.opacity = easeOut(t).toFixed(3);
                if (t < 1) requestAnimationFrame(step);
                else { stage.style.filter = ''; stage.style.opacity = ''; filter.remove(); }
            })(t0);
        }

        const inkIO = inkArmed ? new IntersectionObserver(entries => {
            for (const e of entries) if (e.isIntersecting) {
                inkIO.unobserve(e.target);
                if (!revealed.has(e.target)) { revealed.add(e.target); inkReveal(e.target); }
            }
        }, { threshold: 0, rootMargin: `0px 0px -${INK.margin}% 0px` }) : null;

        // title written in, brush follows, then the kanji — once the whole head is on screen
        const TITLE = { step: 30, space: 2.6, dash: 0.7, tail: 230, inkAfter: 520 };

        function titleAfter(stage) {
            const p = stage.closest('p');
            let el = p && p.nextElementSibling;
            for (let i = 0; el && i < 3; i++, el = el.nextElementSibling) {
                const s = el.querySelector('strong.strongred, strong.ck-title');
                if (s && !s.querySelector('img') && s.textContent.trim()) return s;
            }
            return null;
        }

        function armTitle(t) {
            if (t.classList.contains('ck-ready')) return;
            const texts = [];
            const w = document.createTreeWalker(t, NodeFilter.SHOW_TEXT);
            while (w.nextNode()) texts.push(w.currentNode);
            let d = 0;
            for (const n of texts) {
                const frag = document.createDocumentFragment();
                for (const c of n.textContent.replace(/\s+/g, ' ')) {
                    if (c === ' ') { frag.append(' '); d += TITLE.step * TITLE.space; continue; }
                    const s = document.createElement('span');
                    s.className = 'ck-ch';
                    s.textContent = c;
                    s.style.setProperty('--d', Math.round(d));
                    frag.append(s);
                    d += TITLE.step * (c === '—' ? TITLE.dash : 1);
                }
                n.replaceWith(frag);
            }
            t._ckTd = Math.round(d + TITLE.tail);
            t.style.setProperty('--ck-td', t._ckTd);
            t.classList.add('ck-armed', 'ck-ready');
        }

        function fullyVisible(stage, t) {
            const a = (stage.closest('p') || stage).getBoundingClientRect(), b = t.getBoundingClientRect();
            const top = Math.min(a.top, b.top), bottom = Math.max(a.bottom, b.bottom), vh = innerHeight;
            if (bottom - top <= vh) return top >= 0 && bottom <= vh;
            return Math.min(bottom, vh) - Math.max(top, 0) >= vh * 0.9;
        }

        function playHead(stage, t) {
            revealed.add(stage);
            t.classList.remove('ck-armed');
            t.classList.add('ck-go');
            setTimeout(() => t.classList.add('ck-done'), t._ckTd + 800);
            setTimeout(() => inkReveal(stage), t._ckTd + TITLE.inkAfter);
        }

        let pending = [], queued = false;
        function check() {
            queued = false;
            const parsed = document.readyState !== 'loading';
            pending = pending.filter(stage => {
                if (revealed.has(stage)) return false;
                const t = stage._ckTitle || (stage._ckTitle = titleAfter(stage));
                if (!t) {
                    if (parsed && inkIO) { inkIO.observe(stage); return false; }
                    return true;
                }
                armTitle(t);
                if (!fullyVisible(stage, t)) return true;
                playHead(stage, t);
                return false;
            });
        }
        const schedule = () => { if (!queued && pending.length) { queued = true; requestAnimationFrame(check); } };
        if (inkArmed) {
            addEventListener('scroll', schedule, { passive: true });
            addEventListener('resize', schedule);
            document.addEventListener('DOMContentLoaded', schedule);
            addEventListener('load', schedule);
        }

        function observeInk() {
            if (!inkIO) return;
            for (const { stage } of stages()) if (!revealed.has(stage) && !pending.includes(stage)) pending.push(stage);
            schedule();
        }

        function boot() {
            if (!document.querySelector('img.kanji')) return;
            applyAll();
            observeInk();
        }
        boot();
        new MutationObserver(() => {
            if ([...document.querySelectorAll('img.kanji')].some(i => !i.closest('.ck-fx-stage'))) boot();
        }).observe(document.documentElement, { childList: true, subtree: true });
    })();

    // =====================================================================
    // MODULE 12 — FanFiction.net Chapter Map (Crimson Horizons)
    // Kanji images, title colours + brush strokes, and every coloured
    // element, from json/ch-chapters.json (rebuilt daily from AO3).
    // =====================================================================
    if (isCHFFN()) whenReady(() => (function moduleFFNChapterMap() {
        const MAP_URL = 'https://stroke-6.github.io/AO3/json/ch-chapters.json';
        const IMG_BASE = 'https://stroke-6.github.io/AO3/images/CH-Illustrations/';
        const MAP_TTL = 6 * 3600e3;

        const POV = {
            default:   '#750705',
            shiori:    '#bd1212',
            entropy:   '#454b51',
            crane:     '#AD452D',
            rope:      '#64816a',
            persimmon: '#ab6e94',
            wire:      '#aea580',
        };

        function loadMap() {
            let cached = null;
            try { cached = JSON.parse(localStorage.getItem('ck-map')); } catch (_) {}
            if (cached && Date.now() - cached.t < MAP_TTL) return Promise.resolve(cached.d);
            return fetch(MAP_URL, { cache: 'no-cache' })
                .then(r => r.ok ? r.json() : Promise.reject(r.status))
                .then(d => { localStorage.setItem('ck-map', JSON.stringify({ t: Date.now(), d })); return d; })
                .catch(() => cached && cached.d);
        }

        function chapterNum() {
            const m = location.href.match(/\/s\/\d+\/(\d+)/) || location.href.match(/[?&]chapter=(\d+)/);
            return m ? m[1] : '1';
        }

        const quotes = s => s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"');
        const norm = s => quotes(s).replace(/[—–-]/g, '-').replace(/\s+/g, ' ').trim().toUpperCase();
        const isCentered = p => p.align === 'center' || /text-align:\s*center/i.test(p.getAttribute('style') || '') ||
            p.classList.contains('center') || p.classList.contains('text-center');
        const JP = /[぀-ヿ㐀-鿿]/;

        function titleCSS() {
            const set = (kind, pov, alt) => ['cap-l', 'cap-r', 'stroke']
                .map(p => `url('${IMG_BASE}ch-rule-${kind}-${alt ? 'alt-' : ''}${p}-${pov}.png')`).join(',');
            const T = '#storytext p strong.ck-title';
            let css = `
                ${T}{display:inline-block!important;position:relative!important;max-width:90%;padding:.65em 1.1em!important;
                    font-family:'PT Serif',Georgia,serif!important;font-size:1.25em!important;font-weight:700!important;
                    letter-spacing:.05em;line-height:1.4!important;text-transform:uppercase;font-variant-numeric:lining-nums;
                    text-shadow:0 0 0 transparent;transition:text-shadow 1s ease-out}
                ${T}:hover{text-shadow:0 0 6px,0 0 1px}
                ${T}::before,${T}::after{content:'';position:absolute;left:1.4em;right:1.4em;width:auto;height:7px;
                    background-color:transparent;border-left:23px solid transparent;border-right:23px solid transparent;
                    background-repeat:no-repeat;background-size:25px 7px,25px 7px,100% 7px;
                    background-position:-23px 0,right -23px top 0,0 0;transition:left 1s ease-out,right 1s ease-out}
                ${T}::before{top:0;bottom:auto;transform:scaleY(.7)}
                ${T}::after{bottom:0;top:auto;transform:rotate(180deg) scaleY(.7)}
                ${T}:hover::before,${T}:hover::after{left:1em;right:1em}
                #storytext p.ck-kanji img.kanji{width:250px;max-width:100%;height:auto}
                #storytext .ck-c,#storytext .ck-c .ffn-dropcap,#storytext .ck-c .ffn-leadin{color:var(--ck-c)!important}`;
            for (const [pov, color] of Object.entries(POV)) {
                const c = pov === 'default' ? '' : '.' + pov;
                css += `
                ${T}${c}{color:${color}!important}
                ${T}${c}::before{background-image:${set('nib', pov)}}
                ${T}${c}::after{background-image:${set('nib', pov, true)}}
                ${T}${c}.thick::before{background-image:${set('calli', pov)}}
                ${T}${c}.thick::after{background-image:${set('calli', pov, true)}}`;
            }
            return css;
        }

        function placeKanji(root, srcs, firstTitle) {
            const ps = [...root.querySelectorAll('p')].filter(p => isCentered(p) && JP.test(p.textContent) &&
                !/[A-Za-z0-9]/.test(p.textContent) &&
                !(firstTitle && (firstTitle.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING)));
            if (!ps.length || !srcs.length) return;
            const strong = document.createElement('strong');
            for (const src of srcs) {
                const img = document.createElement('img');
                img.className = 'kanji';
                img.alt = ps.map(p => p.textContent.trim()).join('');
                img.width = img.height = 250;
                const gh = IMG_BASE + src.split('/').pop();
                if (gh !== src) img.onerror = () => { img.onerror = null; img.src = src; };
                img.src = gh;
                strong.appendChild(img);
            }
            ps[0].replaceChildren(strong);
            ps[0].classList.add('ck-kanji');
            ps.slice(1).forEach(p => p.remove());
        }

        function styleTitles(root, titles) {
            const centered = [...root.querySelectorAll('p')].filter(isCentered);
            let first = null;
            for (const t of titles) {
                const p = centered.find(p => norm(p.textContent) === norm(t.text));
                if (!p) continue;
                let strong = [...p.querySelectorAll('strong')].find(s => norm(s.textContent) === norm(t.text));
                if (!strong) { strong = document.createElement('strong'); strong.append(...p.childNodes); p.appendChild(strong); }
                strong.classList.add('ck-title', ...t.cls);
                first = first || p;
            }
            return first;
        }

        function run(map) {
            const root = document.querySelector('#storytext');
            const ch = map && map.chapters && map.chapters[chapterNum()];
            if (!root || !ch || root.dataset.ck) return;
            root.dataset.ck = '1';

            const css = document.createElement('style');
            css.id = 'ck-ffn-styles';
            css.textContent = titleCSS();
            document.head.appendChild(css);
            const font = document.createElement('link');
            font.rel = 'stylesheet';
            font.href = 'https://fonts.googleapis.com/css2?family=PT+Serif:wght@400;700&display=swap';
            document.head.appendChild(font);

            const firstTitle = styleTitles(root, ch.titles || []);
            placeKanji(root, ch.kanji || [], firstTitle);

            colourMarks(root, ch.marks || []);
        }

        const INLINE = new Set(['STRONG', 'B', 'EM', 'I', 'U', 'SUP', 'SPAN']);

        function colourOf(cls) {
            return POV[cls.find(c => POV[c]) || 'default'];
        }

        // AO3 marks matched to FFN in order: an element with the same text, else the text itself wrapped
        function colourMarks(root, marks) {
            const nodes = [];
            const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
            while (w.nextNode()) nodes.push(w.currentNode);
            const done = new Set();
            const loose = s => norm(s).replace(/[\s:;,.]+$/, '');
            let at = 0;
            for (const m of marks) {
                const want = loose(m.text);
                const raw = quotes(m.text.trim());
                let hit = -1, el = null;
                for (let i = at; i < nodes.length; i++) {
                    const n = nodes[i];
                    if (n.nodeType === 1 && INLINE.has(n.tagName) && !n.closest('.ck-title, .ck-c') && loose(n.textContent) === want) {
                        hit = i; el = n; break;
                    }
                    if (n.nodeType === 3 && !n.parentElement.closest('.ck-title, .ck-c') && quotes(n.textContent).includes(raw)) {
                        const start = quotes(n.textContent).indexOf(raw);
                        const mid = n.splitText(start);
                        const rest = mid.splitText(raw.length);
                        el = document.createElement('span');
                        mid.replaceWith(el);
                        el.appendChild(mid);
                        nodes.splice(i, 1, n, el, mid, rest);
                        hit = i + 1; break;
                    }
                }
                if (hit < 0) continue;
                at = hit + 1;
                paint(el, colourOf(m.cls));
                done.add(el);
            }
            // bold text the Combined script reddened but AO3 leaves uncoloured
            root.querySelectorAll('.ffn-strong-animated').forEach(s => {
                if ([...done].some(d => d === s || d.contains(s) || s.contains(d))) return;
                s.querySelectorAll('span').forEach(l => { l.getAnimations().forEach(a => a.cancel()); l.style.color = ''; });
            });
        }

        function paint(el, color) {
            el.classList.add('ck-c');
            el.style.setProperty('--ck-c', color);
            // redo the Combined script's per-letter fade towards this colour
            const letters = [...el.querySelectorAll('span')].filter(l => l.dataset.startColor);
            letters.forEach((l, i) => {
                l.getAnimations().forEach(a => a.cancel());
                l.animate([{ color: l.dataset.startColor }, { color }],
                    { duration: 700, delay: 40 * i, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' });
            });
        }

        loadMap().then(run);
    })());

})();
