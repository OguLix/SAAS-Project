# SajiKas Design Direction

Dial: ENERGY 2 / RHYTHM 2 / MOTION 1

## Identity
- Product: SajiKas (Multi-tenant SaaS Point of Sale for culinary businesses: cafes, coffee shops, eateries).
- Audience: Cashiers, kitchen staff, and outlet owners working on 10-inch Android tablets and phones.
- Personality: Warm, crisp, tactile, fast to scan under bright counter lighting or dim evening cafe lighting.
- Logo: Text wordmark `SajiKas` in Plus Jakarta Sans (bold) until a final custom mark is commissioned.

## Color Palette (WCAG AA Verified)
- Light mode (default for daytime counter use):
  - Base background: `#F7F4EF` (Warm Paper)
  - Elevated surface: `#FFFFFF`
  - Secondary surface / borders: `#E7E0D6` (Linen)
  - Primary text: `#1C1917` (Espresso Ink, > 14:1 contrast)
  - Secondary text: `#57534E` (Stone Muted, > 5.8:1 contrast)
  - Core brand anchor: `#1F3A32` (Deep Pandan Slate) with `#F7F4EF` text (> 11:1 contrast)
  - Deliberate accent (primary pay CTA, active cart count, urgent kitchen badge only): `#C2410C` (Terracotta) with `#FFFFFF` text (5.18:1 contrast)
- Dark mode (working toggle for evening cafes/bars):
  - Base background: `#141311`
  - Elevated surface: `#1E1C19`
  - Secondary surface / borders: `#332F2A`
  - Primary text: `#F5F2EB`
  - Secondary text: `#B5ADA3`
  - Core brand anchor: `#2B5045` with `#F5F2EB` text
  - Deliberate accent: `#EA580C` with `#141311` text (> 6.1:1 contrast)
- Semantic operational status (strictly functional):
  - Paid / Ready: `#15803D` (light) / `#4ADE80` (dark)
  - Preparing / Waiting: `#A16207` (light) / `#FACC15` (dark)
  - Void / Out of stock: `#B91C1C` (light) / `#F87171` (dark)

## Typography
- UI & Headings: `Plus Jakarta Sans` (clear geometric legibility on tablet screens at counter distance).
- Prices, totals, receipt numbers: `IBM Plex Mono` with `font-variant-numeric: tabular-nums` strictly on financial numbers and order codes so rupiah columns align vertically.

## Radius, Elevation, and Motif
- Radii: panels `12px`, menu cards `10px`, inputs and action buttons `8px`, status tags `6px` (never pill-everything).
- Elevation: flat borders (`#E7E0D6` / `#332F2A`) by default; subtle elevation shadow only on payment/variant dialogs and mobile sticky cart bar. No glassmorphism, no decorative glow.
- Identity motif: thermal-receipt notched divider (`ticket-notch`) and structured tabular subtotal rail on the active order ticket.
- Touch targets: minimum `48px` height/width on POS menu items, quantity controls, category filters, and cash keypad buttons.
- Motion (`MOTION 1`): fast tactile press feedback (`100ms`) and clean modal/drawer transitions; zero ambient floating/pulsing loops; honors `prefers-reduced-motion: reduce`.
