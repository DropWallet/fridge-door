# Shared Digital Corkboard - Implementation Plan

## Overview
A Chrome Extension that overrides the New Tab page, creating a shared "fridge door" where friends can pin notes, links, and images with realtime sync.

## Key Decisions
- **Access:** Invite code only; no traditional sign-up (see **Stealth Auth** below)
- **Mock UI:** Start with text cards only, add link/image later
- **Styling:** User will provide design direction
- **Build target:** Chrome New Tab override = single HTML app; Vite output (dist/) will serve that page. Extension packaging is applied in Milestone 4.
- **Multiple groups:** Users will eventually be able to belong to multiple boards (groups) and switch between canvases. Not in MVP—but schema and app state should be built so this is a natural add-on (see **Future: Multi-board** below).

---

## Auth & Access (Stealth Auth)

Users never "sign up"—they get a persistent anonymous session and join boards via invite code.

### How it works
1. **First open:** Extension calls `supabase.auth.signInAnonymously()`. Supabase creates a unique `user_id` and stores a session in the browser (localStorage). As long as extension data isn’t cleared, they stay "logged in."
2. **Joining a board:** Friend A creates a board → gets a random invite code (e.g. `JAZZ-42`). Friend B enters that code → app writes their anonymous `user_id` to `board_members` for that `board_id`. No passwords or accounts.
3. **Persistence:** Closing Chrome and reopening later: Supabase SDK recovers the session from storage automatically.
4. **Optional upgrade:** Later, a user can link an email to their anonymous account (e.g. to sync to another device) without losing data.

### Implementation notes
- **Session:** Use Supabase Auth Helper; it keeps users logged in even if the extension background script sleeps.
- **Local-only settings:** Use `chrome.storage.local` for extension-specific prefs; let Supabase handle auth session.
- **RLS (the "key in the lock"):** With anonymous users, RLS is essential. Policy: *only allow a user to see or modify cards (and boards) when their `user_id` is in `board_members` for that board.* That way strangers can’t guess IDs and see a private board.

### Multiple groups (post-MVP)
- **Already supported by schema:** `board_members` is many-to-many (one user ↔ many boards). No schema change needed later.
- **MVP:** App treats "current board" as a single board (first/only membership, or "pick one" if they have several). UI can assume one active canvas.
- **When we add multi-board:** Introduce a board switcher (e.g. dropdown or sidebar), "my boards" list from `board_members`, and persist "last used board" in `chrome.storage.local` so New Tab opens to the right canvas. See **Future: Multi-board** at end of plan.

---

## Phase 1: Project Initialization & Structure

### 1.1 Initialize Project
```bash
npm create vite@latest . -- --template react-ts
npm install tailwindcss @tailwindcss/vite react-draggable @supabase/supabase-js
```

### 1.2 Folder Structure
```
fridge-door/
├── public/
│   ├── manifest.json          # Chrome Extension manifest v3
│   └── icons/                  # Extension icons (16, 48, 128px)
├── src/
│   ├── main.tsx               # React entry point
│   ├── App.tsx                # Main app component
│   ├── index.css              # Tailwind imports
│   │
│   ├── components/            # UI COMPONENTS (styling lives here)
│   │   ├── Canvas.tsx         # The draggable board area (one board = one canvas)
│   │   ├── Card.tsx           # Base card wrapper
│   │   ├── cards/
│   │   │   ├── TextCard.tsx   # Text note card
│   │   │   ├── LinkCard.tsx   # Bookmark with preview
│   │   │   └── ImageCard.tsx  # Pasted image card
│   │   ├── Toolbar.tsx        # Add card buttons
│   │   ├── CardEditor.tsx     # Modal for editing cards
│   │   └── (future) BoardSwitcher.tsx  # Multi-board: switch canvas
│   │
│   ├── hooks/                 # LOGIC (Supabase lives here)
│   │   ├── useCards.ts        # CRUD operations for cards
│   │   ├── useRealtime.ts     # Supabase realtime subscriptions
│   │   └── useAuth.ts         # Anonymous sign-in, invite code, board membership
│   │
│   ├── lib/                   # UTILITIES
│   │   ├── supabase.ts        # Supabase client init
│   │   ├── mockData.ts        # Mock cards for UI development
│   │   └── types.ts           # TypeScript interfaces
│   │
│   └── config/
│       └── constants.ts       # Board dimensions, defaults
├── tailwind.config.js
├── vite.config.ts
└── package.json
```

---

## Phase 2: Supabase Schema Design

### 2.1 Tables

**`boards` table** (one board per invite code)
| Column | Type | Notes |
|--------|------|-------|
| id | uuid | Primary key, default gen_random_uuid() |
| name | text | Board name (e.g., "Our Fridge") |
| invite_code | text | Unique code for sharing (e.g. JAZZ-42) |
| created_at | timestamptz | Default now() |

**`board_members` table** (links anonymous users to boards — one user can be in many boards)
| Column | Type | Notes |
|--------|------|-------|
| id | uuid | Primary key |
| board_id | uuid | Foreign key → boards.id |
| user_id | uuid | auth.uid() from Supabase Anonymous Auth |
| created_at | timestamptz | Default now() |
| UNIQUE(board_id, user_id) | | One row per user per board |

**`cards` table** (main content)
| Column | Type | Notes |
|--------|------|-------|
| id | uuid | Primary key |
| board_id | uuid | Foreign key → boards.id |
| type | text | 'text' \| 'link' \| 'image' |
| content | jsonb | Flexible content storage |
| x_pos | integer | X position on canvas |
| y_pos | integer | Y position on canvas |
| width | integer | Card width (optional) |
| height | integer | Card height (optional) |
| z_index | integer | Stacking order (e.g. bring-to-front on click; polish phase) |
| created_by | uuid | auth.uid() — anonymous user who created the card |
| created_at | timestamptz | Default now() |
| updated_at | timestamptz | Auto-updated |

**Content JSONB examples:**
```json
// Text card
{ "text": "Don't forget milk!" }

// Link card
{ "url": "https://...", "title": "Article", "description": "...", "image": "..." }

// Image card
{ "storage_path": "images/abc123.jpg", "alt": "Beach photo" }
```

### 2.2 Row Level Security (RLS)
- **Principle:** A user may only see or modify cards (and boards) when their `auth.uid()` appears in `board_members` for that board.
- **Policies:** Write RLS so that SELECT/INSERT/UPDATE/DELETE on `boards` and `cards` are allowed only when `auth.uid()` is in `board_members` for the relevant `board_id`. This prevents strangers from guessing IDs and accessing a private board.

### 2.3 Supabase Setup Tasks
1. Create new Supabase project
2. Enable **Anonymous Auth** in Authentication → Providers
3. Run SQL to create tables (`boards`, `board_members`, `cards`) with RLS policies as above
4. Create storage bucket `card-images` (public)
5. Enable Realtime on `cards` table

---

## Phase 3: Mock UI Development (No Database)

**Goal:** Get the visual "vibe" right before wiring up Supabase.

### 3.1 Files to Create (Text Cards Only)
1. **manifest.json** - Chrome extension config with newtab override
2. **App.tsx** - Render Canvas with mock cards
3. **Canvas.tsx** - Board background, renders cards
4. **Card.tsx** - Draggable wrapper using react-draggable
5. **TextCard.tsx** - Text note card (start here)
6. **Toolbar.tsx** - Floating "+ Add" button
7. **CardEditor.tsx** - Modal for editing card content (open on card click)
8. **mockData.ts** - Hardcoded text cards array

### 3.2 Visual Style
- **You'll provide design direction** - I'll set up Tailwind classes as placeholders
- Basic structure: neutral canvas, white cards with shadow
- Easy to restyle once you share your vision

### 3.3 Interactions
- Drag cards anywhere on canvas
- Click card to edit (opens CardEditor modal)
- Double-click on empty canvas to add a text card at that position
- *z_index:* e.g. bring card to front on click — implement in polish phase

---

## Phase 4: Supabase Integration

### 4.1 Auth & Board Membership
1. On New Tab load: if no session, call `supabase.auth.signInAnonymously()` so the user has a persistent `auth.uid()`.
2. Build `hooks/useAuth.ts`: current user, "create board" (generates invite code), "join board" (enter code → insert into `board_members`), and **list boards for user** (query `board_members` where `user_id` = auth.uid()). Use Supabase Auth Helper for session persistence.
3. App flow: if user has no board, show "Create board" or "Enter invite code"; once they have at least one board, load and show **one** board’s cards. Store **currentBoardId** in app state (and optionally in `chrome.storage.local` as "last used board") so we can add a board switcher later without refactoring—for MVP, "current board" is e.g. their first board or the last-used one from storage.

### 4.2 Connect Database
1. Create `lib/supabase.ts` with client initialization
2. Build `hooks/useCards.ts`:
   - `fetchCards(boardId)` - Load all cards (RLS limits to user’s boards)
   - `createCard(card)` - Insert new card (set `created_by` = `auth.uid()`)
   - `updateCard(id, updates)` - Update position/content
   - `deleteCard(id)` - Remove card

### 4.3 Add Realtime Sync
Build `hooks/useRealtime.ts`:
- Subscribe to `cards` table changes (filtered by board_id)
- Handle INSERT → add card to local state
- Handle UPDATE → update card in local state (see below for drag)
- Handle DELETE → remove card from local state
- **While user is dragging a card:** ignore remote UPDATEs for that card’s id so the card doesn’t jump under the cursor

### 4.4 Debounced Position Updates
- Drag updates local state immediately (smooth UX)
- Debounce Supabase writes (300ms after drag stops)

---

## Phase 5: Image Upload & Link Previews

### 5.1 Image Cards
- Paste image → upload to Supabase Storage
- Store `storage_path` in card content
- Display with `supabase.storage.from().getPublicUrl()`

### 5.2 Link Previews
- Use a metadata API (e.g., microlink.io, or self-hosted)
- Fetch title, description, og:image when link pasted
- Store preview data in card content JSONB

---

## Phase 6: Polish & Extension Packaging

### 6.1 Chrome Extension Build
- Configure Vite to output to `dist/` folder
- Copy manifest.json and icons to dist
- Test loading unpacked extension

### 6.2 Final Touches
- Add subtle animations (card appear/disappear)
- Keyboard shortcuts (Delete to remove selected card)
- Click card to bring to front (update z_index)
- Board sharing via invite code (create/join already in useAuth)
- Optional: "Link email" to anonymous account for cross-device sync (no data loss)

---

## Future: Multi-board (Post-MVP)

When we add the ability to switch between groups/canvases:

- **Schema:** No change. `board_members` already supports one user in many boards.
- **useAuth:** Already returns list of user’s boards; add "set current board" and persist `currentBoardId` in `chrome.storage.local` as "last used board" so New Tab opens to the right canvas.
- **UI:** Board switcher component (e.g. dropdown in header or sidebar) showing board names; selecting one sets `currentBoardId`, refetches cards and resubscribes realtime for that board only.
- **Realtime:** Subscription is already per `board_id`; when switching boards, unsubscribe from old board and subscribe to new one (or scope subscription in useRealtime by currentBoardId).
- **New components (when needed):** e.g. `BoardSwitcher.tsx`, or a "My groups" list view. Keep Canvas as "one board at a time" so it doesn’t need to know about multiple boards.

---

## Implementation Order (Step-by-Step)

### Milestone 1: Mock UI with Text Cards
| Step | Task | Files |
|------|------|-------|
| 1 | Init Vite + Tailwind + dependencies | package.json, vite.config.ts, tailwind.config.js |
| 2 | Create manifest.json for Chrome | public/manifest.json |
| 3 | Set up types and mock data | src/lib/types.ts, src/lib/mockData.ts |
| 4 | Build Canvas component | src/components/Canvas.tsx |
| 5 | Build Card wrapper with react-draggable | src/components/Card.tsx |
| 6 | Build TextCard component | src/components/cards/TextCard.tsx |
| 7 | Build Toolbar (add text card button) | src/components/Toolbar.tsx |
| 8 | Build CardEditor modal; wire "click card" to open it | src/components/CardEditor.tsx |
| 9 | Double-click on canvas adds text card at click position | src/components/Canvas.tsx, src/App.tsx |
| 10 | Wire up App.tsx with mock data | src/App.tsx |
| 11 | **CHECKPOINT: Review mock UI vibe** | - |

### Milestone 2: Supabase Integration
| Step | Task | Files |
|------|------|-------|
| 12 | Set up Supabase project + schema (boards, board_members, cards) + RLS + Anonymous Auth | Supabase dashboard |
| 13 | Create Supabase client; on load, signInAnonymously if no session | src/lib/supabase.ts, src/App.tsx |
| 14 | Build useAuth (create board, join via invite code, board_members) | src/hooks/useAuth.ts |
| 15 | Build useCards hook | src/hooks/useCards.ts |
| 16 | Replace mock data with Supabase fetch; gate UI on "has board" | src/App.tsx |
| 17 | Add realtime subscription; ignore remote updates for card being dragged | src/hooks/useRealtime.ts |
| 18 | **CHECKPOINT: Test realtime sync (two tabs or two devices)** | - |

### Milestone 3: Additional Card Types
| Step | Task | Files |
|------|------|-------|
| 19 | Build LinkCard with preview | src/components/cards/LinkCard.tsx |
| 20 | Build ImageCard with upload | src/components/cards/ImageCard.tsx |
| 21 | Update Toolbar for all card types | src/components/Toolbar.tsx |

### Milestone 4: Chrome Extension
| Step | Task | Files |
|------|------|-------|
| 22 | Configure Vite for extension build (output to dist/, copy manifest + icons) | vite.config.ts |
| 23 | Test as unpacked extension in Chrome; new tab shows board | dist/ |

---

## Verification Plan

1. **Mock UI Test:** Run `npm run dev`, visually confirm cards render, drag, edit (modal), and double-click to add
2. **Supabase Test:** Open two browser tabs (or two devices), add card in one, see it appear in the other; confirm invite code join flow
3. **Extension Test:** Load unpacked in Chrome, open new tab, verify full functionality
4. **Image Test:** Paste image, confirm upload and display
5. **Link Test:** Paste URL, confirm preview fetches and displays

---

## Key Files to Create

**Milestone 1 - Mock UI (10 files):**
- public/manifest.json
- src/lib/types.ts
- src/lib/mockData.ts
- src/config/constants.ts
- src/components/Canvas.tsx
- src/components/Card.tsx
- src/components/Toolbar.tsx
- src/components/CardEditor.tsx
- src/components/cards/TextCard.tsx
- src/App.tsx (modify)

**Milestone 2 - Supabase (4 files):**
- src/lib/supabase.ts
- src/hooks/useAuth.ts
- src/hooks/useCards.ts
- src/hooks/useRealtime.ts

**Milestone 3 - More Cards (2 files):**
- src/components/cards/LinkCard.tsx
- src/components/cards/ImageCard.tsx

**Milestone 4 - Extension Build:**
- vite.config.ts (modify for Chrome extension output)
