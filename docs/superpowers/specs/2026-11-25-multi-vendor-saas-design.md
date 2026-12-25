# Multi-Vendor Event SaaS Design ("1 SaaS untuk Semua Vendor Acara")

**Date:** 2026-11-25
**Status:** Draft (Pending Builder Check & User Approval)

---

## 1. Intent & Why

Transform `mc-connect` from an MC-specific application into a **Single-Vendor Workspace SaaS** usable by any event vendor profession: **MC, MUA, Photographer/Videographer, Decorator, Wedding Organizer (WO), Sound/Lighting, etc.**

Each vendor gets an independent workspace to:
1. Prevent double-bookings (**Anti-Bentrok**), whether operating solo or with multiple crews/assets.
2. Manage clients, quotations, contracts (SPK), invoices, and cashflow.
3. Run **Stage Command & Vendor Cue** on event day and share a live rundown link with other on-site vendors without forcing them to create accounts.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- **Self-serve SaaS onboarding:** Any vendor can register, pick their profession (`vendor_type`), and immediately get a tailored workspace.
- **Crew/Asset-aware Anti-Bentrok:** Solo vendors block by time slot; multi-crew or multi-asset vendors (e.g., WO with 3 leaders, Photographer with 2 teams, Decor with 4 pelaminan sets) only conflict when assigned resources are unavailable.
- **Zero-friction Stage Command sharing:** Event owners can generate a public token link for `/live/stage/{token}` and `/live/vendor/{token}` so external vendors can view live rundown & cue states without logging in.
- **Clean, profession-tailored UI:** Each profession sees relevant modules via feature flags (`enabled_modules`), while preserving existing MC modules (`wardrobe`, `music_bank`, `ai_script`) for MC tenants.

### Non-Goals
- Cross-vendor public marketplace or lead-matching directory.
- Multi-vendor shared billing or escrow.
- Forcing external vendors on an event to register accounts just to view the event-day rundown.

### Anti-Goals
- Showing MC-only menus (e.g., *Music Bank*, *Wardrobe Catalog*) to MUA or Decorator accounts.
- Breaking existing MC tenant data, APIs, or routes during the transition.

---

## 3. Constraints & Current State

- **Stack:** Laravel backend (`routes/api.php`, `routes/web.php`) + React 19 TypeScript SPA (`resources/js/pages/`).
- **Current Tenancy:** `users_mc` table (`App\Models\UserMC`) acts as the tenant model, linked to `clients` (`mc_id`) and `events` (`client_id`). `UserMC` already has `tier_langganan` and `custom_domain`.
- **Current Auth Gate:** `/stage` and `/vendor` in `routes/web.php` are gated behind `EnsureMcAuthenticated`, preventing external vendor access.
- **Existing Flexible Storage:** `App\Models\Event` already has a `metadata` JSON column (`array` cast) suitable for profession-specific per-event attributes.

---

## 4. Approaches Considered & Selected

1. **Approach 1: Core Universal + Preset Profesi (Selected)**
   - One shared core (Multi-tenant auth, Crew/Asset Anti-Bentrok, CRM, Quotation/Invoice/SPK, Cashflow, Public Stage Command Link) + toggleable profession presets (`enabled_modules`).
   - *Why:* Preserves all existing MC features as the `mc` preset while keeping the UI clean and extensible for MUA, Photographer, Decor, and WO.
2. **Approach 2: Universal Core Only (Rejected)**
   - Strips or hides MC-specific features (`wardrobe-catalog`, `music-bank`, `AI script`) to make everything generic. Wastes existing differentiators.
3. **Approach 3: Separate Apps per Profession (Rejected)**
   - Splits into `mc-connect`, `mua-connect`, etc. Multiplies maintenance cost and contradicts "1 SaaS for all".

---

## 5. Architecture & Key Decisions

### 5.1 Tenant Model & Profession Presets
- Keep the `users_mc` table name initially to preserve foreign-key compatibility across existing models (`clients`, `cms_articles`, etc.), while adding:
  - `vendor_type` (string, default `'mc'`): `mc`, `mua`, `photographer`, `decor`, `wo`, `sound_lighting`, `general`.
  - `enabled_modules` (JSON array, nullable): Auto-populated from a backend preset map on registration, and customizable in Profile/Settings.
  - `business_name` / `nama_panggung` used generically as display name.
- Add public SaaS registration endpoint (`POST /api/vendor/register`) that creates the tenant, seeds 1 default `vendor_resource` (the owner), and applies the chosen `vendor_type` preset.
- Expose `vendor_type` and `enabled_modules` in `/api/mc/session` and `/api/cms/bootstrap` so the React SPA dynamically renders navigation and dashboard widgets.

### 5.2 Crew / Asset Anti-Bentrok Engine
- Add `vendor_resources` table:
  - `id`, `mc_id` (tenant FK), `name`, `role` (e.g., `"Lead MUA"`, `"Tim Foto A"`, `"Set Pelaminan Rustic"`), `resource_type` (`person` | `equipment` | `set`), `is_active` (boolean).
- Add `event_resource_assignments` pivot table:
  - `id`, `event_id`, `resource_id`, `notes`.
- **Conflict Logic (`checkAvailability`):**
  - Check existing active events (`status` not cancelled) on the same `tanggal_acara` with overlapping `waktu_mulai`–`waktu_selesai`.
  - If the tenant has **1 active resource** (solo vendor): any time overlap = conflict.
  - If the tenant has **N active resources**:
    - When checking a specific `resource_id`: conflict if that resource is already assigned to an overlapping event.
    - When checking general availability (e.g., public booking form): conflict only if **all** active resources are assigned to overlapping events (or capacity = 0 remaining).

### 5.3 Public Shareable Stage Command & Vendor Cue
- Add `stage_share_token` (nullable unique string, 32+ chars) and `stage_share_enabled` (boolean, default `false`) to `events`.
- Owner can generate/revoke the share token from the Event Command Center.
- Public routes (no `EnsureMcAuthenticated` required, validated by `stage_share_token` + `stage_share_enabled = true`):
  - `GET /live/stage/{token}` → SPA Stage Mode view (read-only rundown & live progress).
  - `GET /live/vendor/{token}` → SPA Vendor Cue view (live rundown + cue acknowledgement/status).
  - Corresponding API endpoints under `/api/public/stage/{token}/...` for polling live rundown updates.
- Existing authenticated `/stage` and `/vendor` routes remain intact for the tenant owner.

### 5.4 Modular Profession Presets (Phased)
- **Phase 1 (Foundation & Onboarding):** `vendor_type` + `enabled_modules` on `users_mc`, `POST /api/vendor/register`, dynamic sidebar/tabs in `Dashboard.tsx`, generic copywriting option ("Vendor" / dynamic label based on `vendor_type`).
- **Phase 2 (Anti-Bentrok Kru/Aset):** `vendor_resources` + `event_resource_assignments` migrations, CRUD API, resource assignment UI in Event form, updated `PublicController::checkAvailability`.
- **Phase 3 (Public Stage Command):** `stage_share_token` on `events`, token generate/revoke endpoint, `/live/stage/{token}` and `/live/vendor/{token}` public SPA & API routes.
- **Phase 4 (Profession Modules):** Lightweight preset panels stored in `Event.metadata` JSON (e.g., MUA `lookbook` & `skin_notes`; Photographer `shotlist` & `delivery_links`; Decor `moodboard` & `setup_checklist`; WO `vendor_contacts`), enabled via `enabled_modules`.

---

## 6. Left to the Builder

- Exact migration filenames, indexes, and seeder details.
- Exact UI layout for the registration flow, resource management modal, and profession preset panels.
- Polling interval for `/live/stage/{token}` and `/live/vendor/{token}`.
- Validation rules and rate-limiting thresholds on public registration and public stage endpoints.
