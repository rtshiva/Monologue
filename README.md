# Monologue

A calm, **100% offline-first** desktop app for talking to yourself—built to help you analyze thoughts, calm emotions, and reach clear decisions.

Both sides of the conversation are always **you** (`Me` and `Reflector`). Instead of replacing your thinking with a chatbot, Monologue acts as a quiet **mirror and librarian**.

> Built with **Tauri v2 + React + TypeScript + Tailwind CSS + SQLite + bundled local ONNX embeddings**.

---

## Downloads
Pre-built installers for **Windows, Linux, and macOS** are published automatically on tagged releases:  
[github.com/rtshiva/Monologue/releases](https://github.com/rtshiva/Monologue/releases)

---

## Features & How to Use Them

### 1. Two Customizable Voices + Centered Meta-Notes
* **`Me` (right)** & **`Reflector` (left)** let you separate immediate feelings from a calm, stepped-back perspective—either side can ask or answer.
* **Switch voices fast (cursor stays in the box)**: Press **`Tab`** to toggle `Me ↔ Reflector`, **`Shift+Tab`** to cycle all 3 (`Reflector → Me → Meta-Note`), **`Ctrl+Enter`** to send as the *opposite* voice, and **`Shift+Enter`** for a new line.
* **Live `Ctrl`-hold preview**: Holding `Ctrl` highlights the opposite voice pill and smoothly tints the composer border, background, and Send button before you press `Enter`.
* **Slash shortcuts**: Type **`/meta `** to switch to **Meta-Note**, or **`/d `** / **`/decision `** to insert a **Decision Card**.
* **Customize per tab**: Click **Voices** in the header to rename each side (e.g., *Emotion* ↔ *Logic*, *Anxious Me* ↔ *Grounded Me*) and pick from 6 color themes.
* **Split Replay view**: Click the **2-column icon** in the header (or `Ctrl+K`) to read `Reflector` and `Me` side-by-side for instant psychological self-distancing.
* **Meta-Notes**: Switch the composer pill to **Meta-Note** to drop a centered takeaway card between messages.
* **Decision Card template**: When the composer is empty in **Meta-Note** mode, click **`Insert Decision Card`** above the input box to pre-fill:
  ```markdown
  **Decision:** 
  **Because:** 
  **Next step:** 
  ```

### 2. Everyday Writing Polish
* **Markdown bubbles**: Bold, *italics*, bullet/numbered lists, inline `code`, `> blockquotes`, and links (safely opened in a new tab).
* **Inline editing & voice flipping**:
  * **Double-click** any message or Meta-Note to edit it in place.
  * **`Ctrl+Click`** a bubble (or hover → `↔`) if you realize it belonged to the other voice.
  * Hover → **trash** deletes a message with a 5-second **Undo** toast.
* **Time-gap dividers**: Automatically shows subtle breaks (`Today`, `Yesterday`, `3 hours later`, or date) when you return to a topic later.
* **Categorized Emoji Picker**: Click the smiley icon to search ~96 curated reflection emojis (*Feelings*, *Heart & Care*, *Nature & Calm*, *Mind & Notes*) with a persistent **Recent** tab. Press **`Win + .`** for the full Windows emoji panel.

### 3. Quiet Language Helpers (Offline, `< 100 KB`)
* **Responds to the last sent message**—never interrupts you while you are typing your own draft.
* When the composer is empty after a message, subtle chips may appear offering to respond as the **opposite voice**:
  * **`Mirror as “you”`**: Pre-fills a distanced second-person rewording (*“I feel stuck”* → *“You feel stuck”*), skipping quoted speech.
  * **Thinking-trap → `Ask follow-up`**: Spots patterns like *all-or-nothing* (`always`, `never`), *“should” pressure*, *catastrophizing*, or *mind reading* and offers a gentle Socratic question.
  * **`Clarify “…”`**: Suggests sharper Feelings Wheel words when vague emotion words appear (e.g., *stressed*, *bad*, *weird*).
* **Reflection Prompts (`💡`)**: Click the lightbulb in the composer for curated prompts grouped into *Distanced Self-Talk*, *Exploring the Feeling*, *Clarity & Next Step*, *Deciding* (*10-10-10 rule*, *one-way vs. reversible door*), and *Calming & Grounding*.

### 4. Long-Term Memory (100% Offline)
* **Meta-Notes & Insights (`Ctrl+I`)**: Collects all centered **Meta-Notes** from **This Tab** or **All Reflections**, with one-click jump back to the conversation and **broad life topic filters** (`Work`, `Personal`, `Family`, `Kids`, `Health`, `Money`, `Self`).
* **“Past Me” Echo**: Quietly surfaces the strongest matching past **distilled takeaway / Meta-Note** (≥ 52% offline similarity) as a dismissible banner at the top of the active chat. Respects Off-the-Record tabs and Archive PIN lock.
* **Rumination Loop nudge**: Zero-latency check across the last 4–5 messages—if you're circling the same thought, offers a calm **`Step back`** chip to switch to a Meta-Note / Decision Card.
* **Similar Past Reflections (`Ctrl+Shift+F` / header `Similar`)**: Uses a build-time bundled quantized **`Xenova/all-MiniLM-L6-v2` (`q8`)** model to find older reflections with similar themes or feelings—even when worded completely differently. Zero runtime network requests.
* When a tab is empty or there are no other reflections to compare yet, the panel shows a friendly prompt instead of booting the model.

### 5. Privacy, Archive & “Burn After Reading”
* **Archive Reflections**: Hover any reflection in the sidebar and click the **Archive** icon to move finished topics out of the main **`Active`** list (with 5-second **Undo**). Archived items remain searchable under **`Archived`** and still power **Insights** and **Similar Past Reflections** (marked with an `Archived` badge).
* **Archive PIN Protection**: Open the **`Archived`** tab and click **`Set Archive PIN`** (or press **`Ctrl+K`** → *Set/Change/Remove Archive PIN*). Stored as a **salted SHA-256 hash** (never plaintext). While locked:
  * Archived titles and previews are hidden in the sidebar and search.
  * Archived Meta-Notes and matches are excluded from **Insights** and **Similar**.
  * **Backup All** prompts you to unlock first.
  * Re-locks automatically on app restart, **`Ctrl+L`**, or 5-minute idle timeout.
* **Off-the-Record (Ephemeral) Tabs**: Click the **Eye-Off** icon next to New Reflection (or **`Ctrl+K`**). Lives **strictly in memory**—never written to SQLite, `localStorage`, backups, embeddings, Insights, or Similar search. Closing/deleting wipes it immediately.
* **Distill & Burn (also offered on Delete)**: Click the **Flame** icon in the header (or delete any non-empty reflection from the sidebar) to either **keep only a tagged Meta-Note takeaway** while permanently wiping raw messages from SQLite, or delete everything at once.
* **Privacy Blur (`Ctrl+L`) & Idle Auto-Lock**: Instantly blurs the screen and re-locks the Archive (automatically triggered after **5 minutes** of inactivity). Click anywhere or press **`Esc`** to return.

### 6. Storage, Export, Backup & Reset
* **Local-first SQLite**: On desktop, every change auto-saves immediately to `monologue.db` with `schema_version` migrations and `ON DELETE CASCADE`. In browser dev mode, it falls back cleanly to `localStorage`.
* **Export dropdown (header)**:
  * **Markdown (`.md`)** — export the active reflection
  * **JSON (`.json`)** — export the active reflection
  * **Backup All (`.json`)** — full multi-session backup including Archive status
* **Import / Restore (sidebar `Import`)**: Supports **v3 full backups**, **v3 single sessions**, and **legacy WinUI v2 JSON** (`[{ Username, Text }]`). Restores assign fresh IDs so existing reflections are never overwritten.
* **Delete All Reflections & Start Fresh (`Ctrl+K` → Danger)**: Displays exact counts, offers a 1-click JSON backup first, and requires typing **`DELETE`** to confirm.

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Tab` | Switch active voice (`Me` ↔ `Reflector`) |
| `Shift + Tab` | Cycle all 3 modes (`Reflector → Me → Meta-Note`) |
| `/meta ` / `/d ` | Switch to Meta-Note / insert Decision Card |
| `Enter` | Send as active voice |
| `Ctrl + Enter` | Send as the opposite voice |
| `Shift + Enter` | Insert a new line |
| `Ctrl + K` | Open Command Palette (all actions) |
| `Ctrl + N` | Start a new reflection tab |
| `Ctrl + B` | Toggle sidebar (focus mode) |
| `Ctrl + I` | Open Meta-Notes & Insights |
| `Ctrl + Shift + F` | Similar Past Reflections (Offline AI) |
| `Ctrl + L` | Privacy blur / lock screen (+ re-lock Archive) |
| `F1` | Open Shortcuts & Self-Analysis Guide |
| `Esc` | Close active modal/popover or unlock Privacy Blur |

---

## Archive PIN Recovery
The Archive PIN is an in-app visual privacy lock—it does **not** encrypt the underlying `monologue.db` file on disk. If you forget your PIN:
1. Press **`Ctrl+Shift+I`** to open DevTools → **Console**.
2. Run:
   ```js
   localStorage.removeItem('monologue_v3_archive_pin')
   ```
3. Reload the app. Your reflections in SQLite remain completely intact.

---

## Development & Building

### Prerequisites
* Node.js 22+ and Rust (1.94+)

### First-Time Setup
```powershell
npm.cmd install
npm.cmd run fetch-models   # Downloads quantized all-MiniLM-L6-v2 (~22.6 MB) into public/models/
npx.cmd tauri dev          # Launch native desktop app
npm.cmd run dev            # Browser-only dev mode (localStorage fallback)
```

### Tests, Lint & Build
```powershell
npm.cmd test               # Run Vitest unit tests
npm.cmd run lint           # Run oxlint
npm.cmd run build          # TypeScript check + Vite production bundle
npx.cmd tauri build        # Build Windows .exe, .msi, and NSIS installers
```

### Cross-Platform CI & Releases
`.github/workflows/build.yml` builds installers for **Windows**, **Linux**, and **macOS** on every push to `master` and PR (available under Actions → Artifacts). To publish a permanent GitHub Release automatically:
```powershell
git tag v3.1.0
git push origin v3.1.0
```

---

## Architecture Notes
* `src/nlp/` — Zero-model rule-based helpers (`distancer.ts`, `cbtPatterns.ts`, `feelingsWheel.ts`) with Vitest unit tests.
* `src/ai/` & `src/workers/ai.worker.ts` — Strictly offline Web Worker (`allowRemoteModels = false`, `numThreads = 1`) + debounced, generation-guarded embedding queue.
* `src/storage/` — `StorageAdapter` boundary with `SqliteAdapter` (`tauri-plugin-sql`), `LocalStorageAdapter`, and `importers.ts`.
* `src/hooks/` — `useMonologueStore`, `useArchiveLock`, `useIdleLock`, `useGlobalShortcuts`, `useTheme`, `useNotifications`.
* `public/models/` is gitignored and generated at build time by `npm run fetch-models`.
* **History**: V1 (WPF) and V2 (WinUI 3) remain preserved in Git history (`V1` and `Release` tags).
