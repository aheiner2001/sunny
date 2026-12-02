# UI Design Rules & Visual Consistency

> Distilled from Sunny Fleet's design tokens and *Make It Look Good* aesthetic invariants. Any AI or human changing UI components, colors, or dashboard cards must follow these rules so the app stays clean and cohesive.

---

## 1. Visual Hierarchy & Anti-Clutter Rules

- **Restrained Surfaces:** Keep pages clean white (`#ffffff` / `var(--surface)`) with subtle recessed panels (`var(--surface-sunk)` / `#f1f5f9`) and crisp `1px` hairline borders (`border-line`), rather than heavy drop shadows (`shadow-lg`) or card-on-card nesting.
- **Navy Navigation + Quiet Palette:** Manager personal theme (`.sunny-friendly-theme` in `src/app/globals.css`) keeps `#ffffff` work surfaces paired with `#1e2f48` navy navigation and `#037996` focus rings.
- **No Unconstrained Neon Colors:** Never add raw `<input type="color">` pickers or arbitrary saturated hex values to cards or buttons. Saturated colors compete with semantic status badges (`overdue`, `critical`, `approved`).
- **8px Spatial Rhythm:** Stick to Tailwind spacing multiples (`gap-2`, `gap-3`, `gap-4`, `gap-6`, `p-3`, `p-4`, `p-6`) and rounded-2xl card corners (`rounded-2xl`).

---

## 2. Dashboard Card Customization (`DashboardGrid.tsx`)

- **Curated Swatches Only (`src/lib/dashboardGridLayout.ts`):**
  - Managers choose from tested, WCAG-accessible swatches in `DASHBOARD_CARD_COLORS`:
    - `white` (`#ffffff`), `mist` (`#e6fafe`), `ivory` (`#faf7eb`), `slate` (`#edf1f7`), `coral` (`#fee7e9`), `sage` (`#ecf8f1`).
  - `dashboardCardPalette(color)` provides coordinated `background`, `foreground`, `muted`, `border`, and `accent` tokens so card titles stay high-contrast and secondary labels remain legible (`--dashboard-card-muted`) with a clean `3px` top accent stripe (`--dashboard-card-accent`).
- **Dedicated Drag Handles:** Never make an entire card body draggable. Dragging is bound strictly to `.dashboard-drag-handle` (`44px` minimum touch target) so text selection, links, and inner buttons remain clickable.
- **Decouple Geometry from Data:** Widget positions (`x`, `y`, `w`, `h`), visibility (`hidden`), and card colors (`colors`) are stored per-user in `sunny_dashboard_grid_v2_<userId>`, completely separate from Firestore fleet entities.
- **Breakpoint Isolation:** `desktop` (3 cols), `tablet` (2 cols), and `phone` (1 col) store independent coordinate arrays. Moving a card on mobile must never scramble desktop layout.

---

## 3. Accessibility & Mobile Ergonomics

- Minimum `44px` hit areas on interactive drag handles, resize edges, and mobile action buttons.
- Visible `:focus-visible` outlines (`#037996`) on keyboard navigation.
- Always pair status colors with explicit text badges (`StatusBadges.tsx`)—never rely on color alone to communicate `overdue`, `pending`, or `critical`.
