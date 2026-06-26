# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**TABLET MATCHMAKER** — A pure static web app (zero dependencies, zero backend) that recommends tablets to users based on a short quiz. All recommendation logic runs client-side using subjective review scores embedded directly in a JS data file.

## Running Locally

Because `data/devices.js` is loaded as a `<script>` tag (not fetched), the app works via `file://` — just open `index.html` directly in a browser:

```bash
open index.html
```

If a local server is needed (e.g. for preview tooling), use Ruby's built-in WEBrick:

```bash
ruby serve.rb
# serves on PORT env var (default 8765)
```

No build step, no package manager, no compilation.

## Architecture

### Data Flow
```
data/devices.js  →  loaded as <script>  →  DEVICES_DATA[]  →  app.js scoring  →  DOM
```

### Quiz Flow (3 steps)
1. **Budget** — dual range slider (1–10 juta), sets `answers.budgetMin` / `answers.budgetMax`
2. **Scenario** — multi-select (max 3) from 9 CSV scenarios → stored in `multiSel.scenario[]`
3. **Spec priority** — multi-select (max 3) from 8 spec columns → stored in `multiSel.spec[]`

### Scoring Algorithm (`app.js → scoreDevices()`)
- Hard filter: device price range must overlap user budget (else excluded)
- `finalScore = scenarioScore × 0.60 + specScore × 0.30 + budgetProximity × 0.10`
- Scenario/spec scores are averages of the selected fields from `DEVICES_DATA`
- Top 5 results returned

### Key Mappings in `app.js`
- `SCENARIO_FIELD` — maps quiz scenario keys (`nonton`, `game`, etc.) → `devices.js` field names (`scenario_nonton_score`, etc.)
- `SPEC_FIELD` — maps quiz spec keys (`layar`, `ram`, etc.) → `devices.js` field names (`rating_display`, `rating_ram`, etc.)
- `SCENARIO_TEXT_FIELD` — maps scenario keys → which text field to use for "why this for you" narrative

### `data/devices.js` Schema
Each device object has:
- **Identity**: `name`, `brand`, `type` (`"tablet"`), `os` (`"android"` / `"ipados"`), `price_min`, `price_max`
- **Spec ratings (1–10)**: `rating_display`, `rating_performance`, `rating_ram`, `rating_storage`, `rating_speaker`, `rating_software` (network), `rating_battery`, `rating_build`, `rating_value`
- **Scenario scores (1–10)**: `scenario_nonton_score`, `scenario_game_score`, `scenario_anak_score`, `scenario_gambar_score`, `scenario_office_score`, `scenario_editfoto_score`, `scenario_editvideo_score`, `scenario_nyatet_score`, `scenario_meeting_score`
- **Legacy scenario scores** (kept for backward compat): `scenario_student_score`, `scenario_gaming_score`, `scenario_creator_score`, `scenario_professional_score`, `scenario_everyday_score`
- **Text fields**: `pros`, `cons`, `for_whom`, `not_for_whom`, `personal_opinion`, `notes`
- **Scenario narrative text**: `scenario_student`, `scenario_gaming`, `scenario_creator`, `scenario_professional`, `scenario_everyday`
- **Link**: `link_review` (YouTube URL or `""`)

### Source of Truth for Device Data
The master data lives in:
```
/Users/ryansundiman/Documents/PROMT AI/REKOMENDASI TECH TECH (MASTER) - 📱 Tablet.csv
```
When the CSV is updated, re-run the agent conversion to regenerate `data/devices.js`. The CSV column→field mapping is documented in `SCENARIO_FIELD` and `SPEC_FIELD` in `app.js`.

## Screens & State

Five screens managed by `showScreen(id)`: `landing` → `quiz` → `loading` → `results` (or `noresults`), plus `compare`.

Quiz steps are **not** separate screens — they live inside `#quiz` as `.step[data-step="N"]` divs. `goToStep(n)` handles direction-aware slide transitions between them using inline JS animations (no CSS class tricks needed). Step 1 starts with `.active` in HTML.

Compare feature: user checks up to 2 result cards → `compareSet` (a `Set` of result indices) → `showCompare()` renders a side-by-side `<table>` using the same `SCENARIO_FIELD` / `SPEC_FIELD` maps.

## Design System — "Violet Candy"

**Font**: `Plus Jakarta Sans` (single family, weights 400–900, loaded from Google Fonts)

**CSS variables** (all in `:root` in `style.css`):
- `--primary` / `--primary-dark` / `--primary-light` — Vivid Violet `#6B48FF` family
- `--accent` / `--accent-dark` / `--accent-light` — Hot Pink `#FF5E8A` family
- `--bg` `#F4F1FA` (lavender-white, never pure white), `--bg-dark` `#1E1830` (landing/compare headers)
- `--surface` `rgba(255,255,255,0.72)` + `--blur: blur(18px)` — glass panels
- `--clay-btn` / `--clay-accent` / `--clay-card` — clay shadow tokens
- `--spring` / `--spring-slide` / `--ease-out` — animation easing tokens
- `--radius-xl` 24px (cards), `--radius-lg` 18px (buttons), `--radius-pill` 999px

**Clay effect pattern** (buttons): thick bottom shadow `0 6px 0 var(--primary-dark)` + `:active { transform: translateY(5px); box-shadow: 0 1px 0 ... }` to simulate 3D press.

**Glassmorphism pattern** (cards/panels): `background: var(--surface)` + `backdrop-filter: var(--blur)` + `border: 2px solid var(--border-glass)`.

**Landing blobs**: Three `.blob` divs (`.blob-1/2/3`) inside `#landing` use `filter: blur(80px)` + `@keyframes blob-drift` for animated background orbs. Pure CSS, no images.

## Step Transition Pattern

`goToStep(n)` in `app.js` uses JS-driven animations (not CSS transition classes):
1. Outgoing step: `opacity → 0` + slight translateX slide in departure direction (0.22s)
2. Incoming step: instantly set `opacity:0` + offset translateX, then animate to `0,0` with spring `cubic-bezier(0.34, 1.4, 0.64, 1)` (0.5s)
3. `setTimeout` at 280ms removes `.active` from old step and clears inline styles
4. `setTimeout` at 560ms cleans up inline styles from new step

This approach avoids position:absolute stacking — steps remain `display:none` / `display:flex` via `.active` class.

## Results Card Entrance

In `showResults()`, each `.result-card` gets an inline `animation: cardSpringIn` with staggered `animationDelay` (i × 90ms). The `cardSpringIn` keyframe is defined in `style.css`.

## Style Conventions
- All user-facing labels are **ALL CAPS** (enforced via content strings in HTML/JS, not CSS `text-transform`)
- CSS custom properties in `:root` for all colors and design tokens — never hardcode hex values inline
- Mobile-first; breakpoints at 480px and 360px
- Dark screens: landing + compare header + loading (`var(--bg-dark)`)
- Glass panels always need both `backdrop-filter` and `-webkit-backdrop-filter` for Safari
