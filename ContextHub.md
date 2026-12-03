# Project Context: BlackoutBuilder

> **For AI assistants and new contributors:** read this file first. It is the source of truth for what this project is, what's been decided, and what's next.
> **Keep it current:** update "Current status" and add a line to the "Change log" at the end of every working session. If a decision changes, update it in place and log why.

_Last updated: 2026-12-03_

---

## 1. What this is

A free, PCPartPicker-style website for planning custom rifle builds. Users pick parts slot by slot, and the site tells them what fits, what doesn't, and **why**.

- **v1 scope:** AR-15 **upper** parts only: upper receiver, barrel, gas block, gas tube, handguard, muzzle device, bolt carrier group (BCG), charging handle.
- **Audience:** DIY builders, especially first-timers.
- **Business model:** none in v1 (free, no ads, no retailers). Affiliate links may come in Phase 4.
- **Owner's setup:** solo developer, about 8 to 10 hours a week, works on a Mac with VS Code and the Claude extension.

## 2. Why it exists (the gap)

Existing sites (Rifle Configurator, AR15.Build, AR-15 Part Picker, retailer builders like Faxon or AT3) fall short on **compatibility depth**. Common problems: missing specs silently count as compatible; checks are coarse (caliber, rail type) instead of the details that actually break builds (gas journal diameter, gas block clearance under the handguard, thread pitch, proprietary barrel nuts). Our edge is **accurate, transparent, sourced compatibility data**.

## 3. Core principles (do not violate)

1. **Never fake a pass.** A missing spec returns `unknown` ("Verify"), never `ok`.
2. **Explain every result.** Each rule result names the parts involved and the reason.
3. **Facts only, with sources.** Every real part cites at least one source URL. Never copy product photos or marketing descriptions.
4. **Accuracy over size.** 200 verified parts beat 2,000 guessed ones.
5. **Part `id`s are permanent** once published, because share links depend on them.
6. **Stay free to run** until there's a reason to pay.
7. **Legal warnings are guidance, not advice.** Phrase them as "check federal and state law", never "this is legal".
8. **No AI attribution in commits.** Commits and pull requests made by Claude or any subagent never include a `Co-Authored-By` line, a "Generated with Claude Code" line, or any other mention of Claude or an agent. Claude and agents are never listed as contributors anywhere (commits, README, package.json, contributor lists). The owner is the only author.

## 4. Tech stack and why

| Piece | Choice | Reason |
| --- | --- | --- |
| Language | TypeScript | Catches data and rule mistakes early |
| UI | React 19 + Vite 8 | Simple, fast, well documented |
| Validation | Zod 4 | One schema validates all part data |
| Tests | Vitest | Each rule has ok / fail / unknown tests |
| Data | CSV files in the repo, one per category, parsed with papaparse | Editable in any spreadsheet app, version-controlled, reviewable |
| Saved builds | localStorage + share links (build encoded in the URL hash) | No accounts needed in v1 |
| Hosting | Cloudflare Pages (free), `*.pages.dev` address | Unlimited static bandwidth; commercial use allowed |
| CI | GitHub Actions: test + build on push, plus a Docker image build | Free |
| Containers | Docker (Dockerfile + compose.yaml): dev server and an nginx image of the built site | Same setup on any machine; ready if hosting ever moves off Pages. Local dev and portability only, never production hosting in Phase 1 |

**Rejected:** Vercel Hobby (non-commercial only, which would block affiliate links later); scraping retailers (terms-of-service and legal risk, brittle); paid domain for now (not needed; buy one before applying to affiliate programs).

## 5. Repository map

```
src/types/parts.ts        Part data model: Zod schemas, allowed values, category labels. START HERE.
src/data/parts/*.csv      Catalog, one CSV per category (real, sourced parts from 18 brands; `verified` per section 15). Edit in a spreadsheet.
src/data/prebuilts.csv    Factory complete uppers: one row each, slot columns hold part ids (empty = unknown)
src/data/csv.ts           CSV columns + cell rules, derived from the Zod schemas
src/data/index.ts         The ONLY code that loads part data. Validates and exposes ALL_PARTS, getPart, partsIn
scripts/tracker.mjs       `npm run tracker`: refreshes the count columns in tracker/*.csv from the catalog
tracker/                  Parts data tracker (replaced the spreadsheet): brands.csv, progress.csv, README.md (allowed values)
src/test/                 Test-only fixture parts (frozen copy of the sample CSVs) + getFixturePart()
src/compat/reference.ts   Shared facts: bore diameters, bolt face per caliber, approximate gas port distances
src/compat/rules.ts       The compatibility rules (10 in v1)
src/compat/engine.ts      checkBuild(), previewPart(), slotStatus(), worstStatus()
src/compat/types.ts       Status = ok | unknown | warn | error; Rule and CheckResult types
src/builds/storage.ts     Share links (URL hash) and browser-saved builds
src/components/           BuildTable, PartPicker, IssuesPanel, SavedBuilds, StatusBadge
docs/                     compatibility-rules.md, adding-parts.md (CSV rules + spreadsheet gotchas), deploy.md, manufacturer-emails.md (outreach plan)
docs/csv-templates/       Header-only CSV per category (a test keeps them in sync with the schema)
.github/                  CI workflow; "Report a data error" issue form
CLAUDE.md                 Tiny file that auto-loads ContextHub.md into Claude Code (@ import)
.claude/agents/           Subagent definitions (see the Subagents section)
Dockerfile, compose.yaml  Containers: `dev` (Vite, port 5173) and `web` (nginx serving dist/, port 8080)
.nvmrc                    Node version (22) for version managers and CI
```

**Architecture rule:** storage can change (JSON → CSV → Postgres) by editing only `src/data/index.ts`. The rules, engine and UI just receive a list of `Part` objects.

## 6. Data model (summary)

- Shared fields: `id`, `brand`, `name`, `mpn`, `upc`, `platform` (always `ar15` for now), `weightOz`, `sources[]`, `verified`, `sample`, `factoryOnly`, `notes`, `category`, `specs`.
- `factoryOnly` parts are only sold inside a complete upper: kept in the catalog so rules can check them, hidden from the part picker.
- Complete uppers (`Prebuilt`): a preset list of part ids per slot. Choosing one fills the build; every swap is checked by the normal engine.
- All `specs` fields are **optional** on purpose (missing = unknown).
- Key spec fields: barrel `caliber`, `lengthIn`, `gasSystem`, `gasJournalIn`, `muzzleThread`, `extension`; gas block `boreIn`, `profile`, `outerDiameterIn`; handguard `lengthIn`, `upperInterface`, `innerDiameterIn`; muzzle device `thread`, `maxBoreIn`; BCG `boltFamily`; upper `interface`, `handguardSystem`, `m4FeedRamps`.
- Always store MPN and UPC: they're how prices and images get matched later.

## 7. Compatibility rules in v1

Bolt face vs caliber · muzzle thread · muzzle device bore vs caliber · gas journal vs gas block bore · gas tube vs gas system · upper vs handguard interface (proprietary systems) · gas block clearance under the handguard · handguard vs barrel length · M4 feed ramps · barrel under 16" (NFA warning).
Full table and known simplifications: `docs/compatibility-rules.md`.
**Adding a rule:** new optional spec fields in `parts.ts` → rule in `rules.ts` (return `unknown` if a spec is missing) → ok / fail / unknown tests in `rules.test.ts` → document it in `docs/compatibility-rules.md`.

## 8. Commands

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # all tests
npm run validate   # part data only
npm run build      # type-check + production build to dist/
npm run tracker    # refresh tracker/ counts after adding or deleting parts

docker compose up dev            # dev server in a container, http://localhost:5173
docker compose up dev --build -V # same, after changing dependencies (refreshes container node_modules)
docker compose up web            # built site via nginx, http://localhost:8080
```
Requires Node 22.12+ (Vitest 5), pinned in `.nvmrc` and `engines`. Or skip local Node and use Docker Desktop (installed on the owner's Mac).
Mac note: if npm can't find a native module like `@rolldown/binding-darwin-arm64`, run `rm -rf node_modules package-lock.json && npm install` and commit the new lock file.

## 9. Current status

- **Phase:** Phase 1, Week 1. 51 tests pass, build clean.
- **Data:** the 32 "Sample Co." placeholder parts were deleted on 2026-12-02 (owner). The sample banner no longer shows. The `sample` column stays for tests and fixtures.
- **Done:** part data switched from JSON to CSV (one file per category, loaded directly by `src/data/index.ts`). Proven identical to the old JSON before the JSON was deleted.
- **Tests use fixtures:** rule and share-link tests load parts from `src/test/fixtures/parts/`, not the live catalog, so sample rows can be deleted from `src/data/parts/` once real parts exist. Deleting the last sample part removes the sample banner. `data.test.ts` still fails if the live catalog is empty (on purpose).
- **Tracker:** now CSV in `tracker/` (brands outreach + progress vs targets). spec-researcher and data-auditor may edit tracker files only. Website filled for checked brands; most publish no contact email.
- **Docker:** dev and web containers built and tested locally (live reload works via polling; tests pass in the container).
- **Complete uppers:** feature built (prebuilts.csv, factoryOnly, "Start from a complete upper" picker).
- **Real data:** 225 parts from 18 brands (216 pickable, 9 factoryOnly) + 6 complete uppers. Phase 1 target of 200 reached in every category. **217 parts verified** (fresh part-verifier pass on 2026-12-02, rule in section 15). Not verified: faxon-match-flame-fluted-16-223-wylde-mid (.750 journal question), the three Aero M4E1 Enhanced uppers (interface "proprietary" is inferred from "fits most BAR-system handguards"), the four VG6 rows (sourced from Aero's store, not VG6's own site; news reports say one holding company now owns Aero, Ballistic Advantage and VG6, but no page says so). No complete upper is verified yet (Faxon upper stand-in question; Aero Pro links an unverified VG6 part; EQ-15/EM-15 handguards inferred from the model name). Griffin's site served the verifier normally on 2026-12-02.
- **Data conventions:** mpn = page SKU where a brand shows no MPN (a SKU shared by several lengths is still entered, but not store ids or config slugs such as Noveske "67" or Seekins "Item #"). `gasJournalIn`/`boreIn` may come from "fits / requires .750" wording; the row note says so. If a page contradicts itself on weight, `weightOz` stays empty (rounding, e.g. 11.9 vs 12, and a labeled bare weight vs an installed one are not contradictions). `maxBoreIn` comes from a stated bore caliber (Griffin ".22cal" / ".30cal"), or 0.224 for a device sold as 5.56 per its page text (owner decision); a model name or part number alone is not enough (owner, 2026-12-02). `outerDiameterIn` is the widest dimension, not body width; a block height that includes the gas tube boss is not entered (it isn't centered on the bore). `boltFamily` from a stated bolt face, or `standard` when the BCG page states 5.56/300 BLK (owner, 2026-12-02); not when the page warns against 300 BLK (LMT R-L7Q3 stays empty). Retailer-only values are not entered. If a page contradicts itself on a spec (caliber, gas system, bore), the cell stays empty; but when a title and the page's own spec list or table disagree on a length, the spec list wins (Griffin 14.5 title, 14.8 spec; Noveske table 16 vs description 16.1). Carrier cut is not read from "full auto rated" alone.
- **Open data questions (owner):** Faxon flame-fluted .750 journal; EQ-15/EM-15 uppers: 15" read from the model name; Faxon's stripped upper stands in for the assembled one in complete uppers; Faxon A2 hider (pickable) vs mil-spec charging handle (factoryOnly) follow opposite rules; BCM complete uppers are option configurators, not entered; Griffin 6.5mm/9mm muzzle variants and bent gas tubes not entered; BCM KMR-series handguards are stated for .223/5.56 only, which no rule checks; Griffin PRIMO gas blocks list an implausible 0.2 oz (left empty); Proof barrels have no caliber per part number (owner: no email for now); SLR handguards: 1.35 ID on pages vs 1.30 in SLR's diagram (left empty); Radian Model 1 upper and handguard are sold only as a set (not entered); Seekins NOXs rail doesn't state AR-15 (not entered); Magpul drop-in handguards use mounting length (overall length would trip the gas block rule).
- **Decided (owner, 2026-12-02):** rules stay as they are for Aero's optional BAR barrel nut (an Enhanced handguard on a threaded upper keeps showing an error).
- **Next:** manufacturer emails (plan in docs/manufacturer-emails.md: Faxon first, then Aero, BCM, Griffin); awaiting replies from Faxon, Daniel Defense, Geissele, Palmetto State Armory, SilencerCo and Strike Industries (emailed 2026-12-03, follow up 2026-12-17); Superlative Arms still not contacted (Anderson's site refused connections; Ruger bought its assets in 2025), deploy to blackoutbuilder.pages.dev.
- **Repo:** public GitHub repo (MIT code license), `main` branch. CI runs on every push.
- **UI:** parts and complete uppers that aren't `verified` show a red outlined "Unverified" tag (picker, build table, complete-upper list); the footer explains it. Design choices: grill the owner first (grilling skill); UI work uses the impeccable skill; the full frontend redesign waits for the phase that adds accessories and full rifles (owner, 2026-12-03).
- **Not deployed yet.** Plan: Cloudflare Pages at `blackoutbuilder.pages.dev`.
- **Project name:** BlackoutBuilder (owner, 2026-12-03). Planned address blackoutbuilder.pages.dev. GitHub repo renamed to blackout-builder (old URL redirects). Rejected: BallisticCoefficient (.com taken; means bullet drag, not fit). Trademark: AAC (JJE Brands) holds a live BLACKOUT mark for flash suppressors (USPTO 77770918); talk to a trademark attorney before buying a domain or adding affiliate links.

## 10. Roadmap

| Phase | Dates | Scope |
| --- | --- | --- |
| 1 | Dec 1, 2026 to Mar 1, 2027 (soft launch) | AR-15 uppers, ~200 real sourced parts, factory complete uppers, share links, deploy free |
| 2 | Mar to May 2027 | Lower parts (lower receiver, trigger, buffer system, stock, grip, magazine), full prebuilt rifles (same preset approach as complete uppers), Supabase accounts, public build gallery, move catalog to Postgres (JSONB specs) |
| 3 | Jun to Aug 2027 | Manufacturer images (with written permission), user build photos, state-law checks after legal review |
| 4 | Fall 2027 on | User-reported prices, then affiliate price feeds (AvantLink) after buying a domain; 300 BLK refinements; bolt-action platform (Rem 700 footprint first) |

Phase 1 weekly targets: about 25 parts a week (~16 a week needed from Dec 1).

## 11. Data sourcing

Order of trust: manufacturer product pages → manuals and spec sheets → manufacturer email replies → own caliper measurements → user reports (with proof) → retailer listings (last resort, confirm elsewhere).
No scraping. No copied photos or descriptions. Ask manufacturers for spec sheets and media-kit permission in the same email.

## 12. Planned expansions (notes)

- **Accessories (Phase 3 idea, not committed):** optics, lights, slings, bipods. Checks limited to rail interface (Picatinny / M-LOK / KeyMod) and mag caliber; no optic height, rail space or balance.
- **300 BLK:** same AR-15 parts; add an ammo-mixup safety warning (300 BLK can chamber in 5.56 guns), a suppressor bore check, and an adjustable-gas note for subsonic ammo.
- **Bolt action:** new platform with its own slots. Checks: action footprint vs stock/chassis, barrel shank threads, pre-fit barrels, bolt face, action length vs cartridge, magazine system (AICS etc.), trigger, scope base/rings/height. Label barrels "gunsmith required" (headspacing) vs "home install".
- **Multi-platform code change:** `platform` becomes an enum; slots and rules are declared per platform; shared rules (muzzle thread, bore) apply to all.

## 13. Links

- Project plan (doc): https://claude.ai/artifact/HJhnpdFHSNgHcRHfbP3yzt
- Parts data tracker: now `tracker/` in the repo. The old sheet (https://claude.ai/artifact/FAovWmdUm4Ks8ZzP4SifKx) and the .xlsx copy are retired; don't update them.
- Repo (public): https://github.com/cadenbrannan2004-pixel/blackout-builder
- Live site: _add pages.dev URL once deployed_

## 14. Open questions

- Data license (CC BY 4.0 likely). Code is MIT (decided 2026-12-03).
- Exact gas port measurement source per barrel (currently approximate by gas system)

## 15. Subagents

Defined in `.claude/agents/` (Claude Code / VS Code extension). All run on Opus 5.5 (`model: claude-opus-5-5`). Each starts with no memory of the chat, so each one reads this file first. Their reports are drafts: the main chat reviews them before anything goes into the catalog.

| Agent | Use it when | Can it edit? |
| --- | --- | --- |
| spec-researcher | Looking up specs for a brand or part ("Use the spec-researcher on Faxon barrels"), or picking the next brand to research | `tracker/brands.csv` only |
| part-verifier | After spec-researcher reports and before rows go into the CSVs; checks every cell against its source URL. Also for re-checking existing rows | No, reports only |
| data-auditor | After adding or editing parts; before a release. Runs `npm run tracker` | `tracker/brands.csv` and `tracker/progress.csv` only |
| rule-tester | A compatibility rule was added or changed | Test files only |
| code-reviewer | After code changes, before committing | No, reports only |

**Adding a brand (standard flow):** spec-researcher (drafts) → part-verifier (checks every draft against its sources) → main chat reads the reports, checks the deciding pages, inserts the rows and sets `verified` = true on rows the part-verifier passed (it is a separate agent from the researcher, so it counts as the independent check), runs `npm run validate` and `npm run tracker` → code-reviewer on the inserted rows → fix → update this file. Only the main chat (or owner) edits `src/data/`. Run verifiers as fresh agents. If a site refuses automated access, stop and note it; don't work around it.

**When a part is `verified` (owner rule, 2026-12-02; replaces "only the owner sets verified"):** the owner delegated verification to agents. The main chat sets `verified` = true only when a fresh part-verifier pass (not the agent that drafted the row) reports the row PASS:
- every `sources` URL loads and is the manufacturer's own page, manual or spec sheet (a retailer or a different brand's store does not count, except a store the brand itself owns);
- every filled cell (mpn, upc, weightOz and each spec) is stated on those pages, or follows a section 9 data convention that the row note names;
- no cell is WRONG, NOT STATED or UNREACHABLE, and every claim in `notes` is on the page.
Empty cells don't block it (empty = unknown). The owner checking a part in hand also counts. A complete upper is verified when its page names every filled slot's part, the row itself passes, and every linked part is verified. If a later check finds a problem, set `verified` back to empty. Agents still never edit `src/data/`; only the main chat applies verifier results.

Notes: subagents use extra usage, so save them for multi-page research and reviews. Never let an agent edit `src/data/`. Edit limits are written in each agent's instructions, not enforced by the tools, so review `git diff` after an agent run.

---

## Change log

Add newest entries at the top: `YYYY-MM-DD: what changed, and why`.

- 2026-12-03: Named the project BlackoutBuilder (site title, header, README, package name, agents, CI image tag). Repo renamed to blackout-builder. Updated the Impeccable plugin to 4.13.1. Trademark check: AAC's parent JJE Brands holds a live BLACKOUT mark (USPTO 77770918, class 13, flash suppressors); BLACKOUT DEFENSE marks are abandoned/cancelled; no BlackoutBuilder mark. Low risk while free; see a trademark attorney before a domain or affiliate links. Code review of the day's changes: fixed tag contrast in incompatible rows, added an Unverified explanation to the footer. Why: owner's choice over BallisticCoefficient.
- 2026-12-03: Red "Unverified" tag in the UI for unverified parts and complete uppers. Recorded design workflow (grill first, impeccable for UI, redesign deferred). Repo is public. Why: owner wants users warned off unconfirmed specs before launch.
- 2026-12-03: Owner emailed Daniel Defense, Faxon, Strike Industries, SilencerCo, Palmetto State Armory and Geissele (tracker updated). Follow up 2026-12-17 if no reply.
- 2026-12-03: Drafted PSA outreach email (questions in docs/manufacturer-emails.md section 7; contact affiliates@palmettostatearmory.com in tracker). Affiliate signup deferred to Phase 4: its feed gives prices/links, not compatibility specs. Why: PSA is the largest brand still missing and its site blocks automated reading.
- 2026-12-03: Added MIT LICENSE for the code (package.json license field, README section). Data license still open. Why: repo is going public.
- 2026-12-03: README cut to a short public-facing overview (run, contribute, disclaimer); layout and how-tos live in this file and docs/. Why: repo is going public.
- 2026-12-02: Owner delegated verification to agents: new "When a part is verified" rule (section 15; updated parts.ts, adding-parts.md, README, part-verifier, spec-researcher, data-auditor). Fresh part-verifier passes over the whole catalog set verified on 217 of 225 parts; complete uppers stay unverified. Added 29 parts (Aero 6 uppers, 4 BCGs, 1 charging handle; Faxon 4 uppers, 4 BCGs, 3 handguards; Odin 2 uppers, 3 BCGs; Ballistic Advantage 1 upper; Radian 1 BCG); every category now meets its target. Fixes from verifiers: stale stock/retailer note text, Proof extension emptied, Griffin .625 block bore emptied (page conflict), length rule (spec list beats title). Added docs/manufacturer-emails.md. Why: owner wants agents, not manual review, to verify, and the catalog filled before outreach.
- 2026-12-02: Owner decisions: boltFamily standard for BCGs stated as 5.56/300 BLK (4 filled: Noveske x2, LMT x2); no bore from model name or part number alone (VG6 Epsilon 556SL, SureFire SFMB-762 emptied); no Proof email for now.
- 2026-12-02: Deleted the 32 Sample Co. placeholder parts (owner). Added 76 parts from 14 brands (Midwest Industries, SLR Rifleworks, Magpul, Ballistic Advantage, Criterion, Proof Research, Odin Works, Noveske, LMT, Radian, Seekins, SureFire, Dead Air, VG6) via spec-researcher, part-verifier, main chat, code-reviewer. Conservative calls: emptied cells resting on caliber-only bolt faces, retailer-only values, self-contradicting pages, included-block journals and the SLR ID; dropped the Radian set and Seekins NOXs; Proof ids carry part numbers instead of a caliber. Why: reach the 200-part target with sourced data.
- 2026-12-02: Owner decisions: muzzle devices sold as 5.56 get maxBoreIn 0.224 (6 filled); VG6 Delta and the 16.3" CHF barrel are now pickable, filled from their own pages (ids vg6-delta-556, aero-16-3-556-chf-mid; nothing published yet); no rule change for the BAR barrel nut.
- 2026-12-02: All subagents moved from Sonnet to Opus 5.5 (owner's choice) and the four-brand search redone. Corrected: EQ-15 upper now links the Aero Enhanced Quad Rail (EQ), which was added; BCM MCMR/KMR handguards got upperInterface and barrel nut from BCM's manual; two Griffin gas blocks got low-profile; Griffin MK1 upper interface emptied (not stated); Aero assembled upper = proprietary/BAR; "not sold separately" notes removed (pages don't say it). Added 18 BCM/Griffin parts. Dropped "ATLAS" from R-ONE/S-ONE names.
- 2026-12-02: Added part-verifier agent (read-only source checking) and the standard add-a-brand flow (section 15). Re-verified Faxon/Aero: filled the Faxon A2 flash hider (its page is live; the old 404 note was wrong), Faxon 9/10.75 and Aero Enhanced handguards `mount` = free-float, Pro upper charging handle = BREACH Large Lever (page names it, reversing the 2026-12-01 "unidentified"), note fixes. Added BCM (24 parts) and Griffin Armament (31 parts), all unverified. Dropped on review: Griffin gas pocket bundle, BCM complete uppers, unquoted `profile` on two Griffin gas blocks, conflicting weights. Why: owner wants every part source-checked before it enters the catalog.

- 2026-12-01: Resolved data audit with owner defaults: removed duplicate Aero factory Enhanced handguards (complete uppers now use the standalone part, ID 1.72), PRO BCG no longer factoryOnly (renamed aero-pro-556-bcg), Pro upper charging handle slot emptied (unidentified), Aero .750 gas blocks boreIn 0.75, Aero Enhanced handguard lengths set to actual (12.63, 14.94), tracker no longer counts factoryOnly parts. Ponytail audit cuts: removed scripts/json-to-csv.ts + partsToCsv (migration done), docs-keeper agent (unused), column cache, unused `rules` engine param, dead nullable case, redundant Dockerfile COPY. Why: accuracy and less code.

- 2026-12-01: Added factory complete uppers: `factoryOnly` part field, `src/data/prebuilts.csv` (slot columns = part ids, validated), "Start from a complete upper" picker (confirms before replacing a build). Staged first real data from spec-researcher: Faxon + Aero barrels, gas blocks, handguards, uppers and 6 complete uppers (unverified). Roadmap: complete uppers in Phase 1, full rifles in Phase 2, accessories a Phase 3 idea. Why: owner wants prebuilts with swappable parts; presets reuse the existing engine.

- 2026-12-01: Containerized: multi-stage Dockerfile (dev / build / nginx web), compose.yaml, .dockerignore, CI job that builds the image. Pinned Node via .nvmrc + engines; CI reads .nvmrc. Vite polls for file changes when VITE_POLL is set (only in the dev container). Installed Docker Desktop. Why: owner wants the project container-ready before the full site grows; hosting stays on free Cloudflare Pages.

- 2026-12-01: Cut long header comment blocks and section dividers in src/ and scripts/ down to short context comments. Why: less noise; the docs hold the long explanations.
- 2026-12-01: Moved the Parts Data Tracker spreadsheet into `tracker/` as CSV (brands.csv, progress.csv) with `npm run tracker` to fill counts from the catalog. Old Parts tab dropped (the catalog is the parts list). spec-researcher and data-auditor may now edit tracker files only. Why: agents need to read and update the tracker to pick efficient brands; a Google Sheet can't be edited cell-by-cell by agents.
- 2026-12-01: Tests now use fixture parts (`src/test/fixtures/`) instead of the live catalog; `fromIds()` takes an optional lookup. rule-tester told to use fixtures. Why: unblocks deleting sample parts.
- 2026-12-01: Dev setup on the Mac: installed Node 22 (Homebrew node@22, added to PATH in ~/.zshrc; old Node 18 in /usr/local/bin is too old), ran npm install. 45 tests pass, build clean, lock file unchanged. README now says Node 22.12+.
- 2026-11-30: Added core principle 8 (no AI co-author or contributor attribution in commits or PRs). Why: owner's standing rule; moved from Current status so it's permanent.
- 2026-11-30: Renamed project context file to ContextHub.md (CLAUDE.md now just imports it). Added five subagents in .claude/agents/: spec-researcher, data-auditor, rule-tester, code-reviewer, docs-keeper.
- 2026-11-30: Created the git repo and pushed it to a private GitHub repo. Why: backups and CI.
- 2026-11-30: Switched part data to CSV (papaparse; columns derived from Zod schemas; errors name file + row + column). Added CSV unit tests, templates in docs/csv-templates/ and the scripts/json-to-csv.ts helper. Deleted the JSON files. Why: edit parts in a spreadsheet.
- 2026-11-30: Created scaffold (Vite/React/TS, 10 rules, 32 sample parts, share links, CI). Wrote project plan and parts tracker. Chose Cloudflare Pages free hosting and a `.pages.dev` address. Decided to switch data files to CSV (not yet implemented). Created this file.
