# Smart Trip & Itinerary Planner

A React single-page planner for organizing trip days, activities, time, and estimated spending. The interface is intentionally compact for an individual assignment, while the state and sync pieces remain visible enough to explain during a defense.

## Setup

1. Install Node.js 18 or later.
2. In this project folder run `npm install`.
3. Run `npm run dev`, then open the localhost URL printed by Vite.
4. Run `npm run lint` to check ESLint, `npm run build` to create production chunks, and `npm run preview` to serve the build.

The first run starts with a small Cairo weekend. The application saves the itinerary and offline queue in localStorage. MSW runs only in development and intercepts `/api/mutations`; the saved trip remains usable with the network disconnected. For the assignment's error demonstration, open the browser console and set `localStorage.setItem('trip-error','500')` or `localStorage.setItem('trip-error','409')`, then make an edit. Clear the switch with `localStorage.removeItem('trip-error')`. The display-currency selector uses fixed classroom rates (50 EGP/USD and 54 EGP/EUR); edit `src/utils/helpers.js` to change them. These rates are illustrative and are not live exchange rates.

## Seed 550 activities

Click **Load 550 sample activities** in the toolbar. The sample activities are added to the itinerary and saved locally. In a day with more than 30 cards, the custom scroll window keeps only a small range of cards mounted and adjusts the range while scrolling. Clear the dataset from the browser's site storage if you want to return to the starter trip.

## Architecture & engineering trade-offs

### خريطة سريعة لفهم الكود

- `src/App.jsx`: يربط أجزاء الشاشة معًا ويحتوي أوامر المستخدم مثل إضافة يوم أو نشاط.
- `src/context/TripProvider.jsx`: يشارك بيانات الرحلة بين أجزاء الواجهة ويحفظها في المتصفح.
- `src/context/tripReducer.js`: يطبق التعديلات، والتراجع/الإعادة، ومزامنة التغييرات.
- `src/components/`: كل ملف هنا مسؤول عن جزء صغير من الشاشة أو نافذة.
- `src/services/`: حفظ البيانات وإرسال التعديلات.
- `src/mocks/`: خادم تجريبي محلي يحاكي نجاح وفشل الاتصال أثناء التطوير.
- `src/utils/`: دوال مساعدة مثل حساب التكلفة والوقت، وحصر تركيز لوحة المفاتيح داخل النوافذ.
- `src/index.css`: شكل الصفحة والألوان والتنسيق المتجاوب.

لفهم مسار تعديل نشاط: ابدئي من `ActivityDetailModal.jsx` (الفورم)، ثم `saveActivity` في `App.jsx`، ثم `reducer` في `tripReducer.js`، وأخيرًا `api.js` لإرسال التعديل. التغيير يظهر فورًا، وبعدها تتم مزامنته مع الخادم التجريبي.

`App.jsx` is the workspace coordinator. It reads shared data from `TripProvider`, derives filtered totals, and connects user actions to reducer events. `TripProvider` wraps `useReducer` in Context and hydrates the trip plus its pending queue from localStorage. The reducer owns trip data changes, undo/redo snapshots, acknowledgements, conflict choices, and failed-write rollback. Components keep only temporary concerns in `useState`, such as the open dialog, filter inputs, drag highlight, theme, and display currency. Day totals, tag options, and matches are derived with `useMemo`; `ActivityCard` uses `React.memo`; activity and conflict dialogs are loaded with `React.lazy`.

Search and category filters initialize from URL query parameters and are written back as the user changes them. Browser back/forward navigation restores those controls. The URL never stores itinerary content. A local edit updates the reducer immediately, stores a versioned mutation with its previous value, then posts it through the fetch wrapper. A simulated 500 removes the failed queue entry and restores that entity only if a newer edit has not replaced it. Pending work is saved separately, retried on the `online` event, and polled every 45 seconds. A simulated 409 pauses the queue and opens a field comparison; the user can resend their draft using the server version or replace it with the server entity. The mock server is not a real multi-user backend, so collaboration is represented by version conflicts rather than accounts or live multi-user presence.

Drag and drop moves cards between days and inserts one before another card. Keyboard users can edit the day assignment from the activity dialog and reorder cards with the up/down controls. Ctrl/Cmd+Z and Ctrl/Cmd+Y navigate the bounded history; Ctrl/Cmd+N opens quick add when focus is outside form fields. Focus is trapped in dialogs and Escape dismisses them. One debugging challenge was restoring displayed totals after a failed optimistic save. Totals are derived from reducer state instead of stored as separate counters, so restoring an activity also restores the daily and trip rollups.


The visual tree is intentionally small: `Header` owns trip controls, `Toolbar` owns search and actions, `ItineraryBoard` groups `DayColumn` components, and each day renders memoized `ActivityCard` components. `ActivityDetailModal` edits all five required activity fields; `InlineEditor` handles day names; `ConfirmDialog` protects deletion; `Toast` and the live status region announce outcomes; `ErrorBoundary` provides recovery if rendering fails. The mock service worker intercepts the same fetch client used by the workspace, which keeps latency and failure behavior testable without adding a server. Local storage is the persistence choice because it is simple to inspect and works offline, though it is less suitable than IndexedDB for large, production datasets. Tailwind utility classes now handle the page container, responsive header and stats grid, toolbar layout, and itinerary grid. Tailwind `@apply` styles the shared panels, fields, and buttons; the stylesheet keeps the custom palette, drag states, focus indicators, and modal details readable. The 550-card seed action supports performance inspection without shipping sample data as the user's default itinerary. This structure preserves the assignment's required components while keeping their responsibilities easy to explain.

## Evidence collected

The axe-core report is saved as `docs/axe-audit-report.json`; it records zero violations, 33 passing rules, and two checks requiring manual review. The 552-activity React Profiler export is `docs/react-profiler-550.json`, paired with the 200-word analysis in `docs/performance-analysis.md`. The successful Vite build log is saved in `docs/build-output.txt`; it shows separate chunks for both lazy-loaded modals. Lint and production build both completed successfully. The terminal screenshot demonstrating the successful production build and code-split chunks is saved as `docs/build-output.png`.

The trade-off is that this project avoids a board framework and a remote database: a small reducer and browser APIs are easier to inspect in an individual assignment, while the mock API keeps latency and conflict paths demonstrable. The offline queue is versioned per entity and persisted separately so a refresh does not discard pending work. Undo history is bounded to fifty snapshots to control memory use. Currency conversion is deliberately fixed and local, and should be replaced with a timestamped rate source in a production product. The custom window keeps DOM size low without adding a virtualization dependency, at the cost of estimating card height for spacer sizing.





