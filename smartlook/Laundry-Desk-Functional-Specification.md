# Laundry Desk — Full Functional Specification & Interactive Prototype Blueprint

Document version: 1.0  
Prepared: 26 November 2026  
Reference application: https://rishikarot.github.io/laundesk/  
Source repository: https://github.com/rishikarot/laundesk

## Purpose and scope

This specification translates the publicly available Laundry Desk application and repository documentation into a build-ready functional blueprint for a new interactive UI prototype. It is intended for product design, UX, frontend prototyping, QA and later engineering handoff.

The reference project describes itself as an internal SNAP testing website. This document separates capabilities evidenced in the source/documentation, prototype behaviours required to demonstrate those capabilities, and optional product extensions that are not confirmed as implemented in the reference. Do not present proposed extensions as existing reference functionality.

**Prototype goal:** recreate the business workflows and role experiences in a different visual design system without copying the reference UI pixel-for-pixel. Currency is configurable; examples use AED.

---

## 1. Document purpose and scope

This specification translates the publicly available Laundry Desk application and repository documentation into a build-ready functional blueprint for a new interactive UI prototype. It is intended for product design, UX, frontend prototyping, QA and later engineering handoff.

The reference project describes itself as an internal SNAP testing website. This document separates (A) capabilities evidenced in the source/documentation, (B) prototype behaviours required to demonstrate those capabilities, and (C) optional product extensions that are not confirmed as implemented in the reference. Do not present proposed extensions as existing reference functionality.

- Reference live application: https://rishikarot.github.io/laundesk/
- Reference repository: https://github.com/rishikarot/laundesk
- Primary source documents: README.md, ARCHITECTURE.md, HOW_TO_USE.md, TEST_REPORT.md and the versioned test reports.
- Prototype goal: reproduce the business workflows and role experiences in a different visual design system without copying the reference UI pixel-for-pixel.
- Currency and examples in the reference are AED. Keep currency configurable in prototype settings; demo values below use AED.

---

## 2. Product overview

Laundry Desk supports a laundry operator's daily work from customer intake through garment processing, ready-for-delivery, handover, payment collection and customer credit management. It has four documented roles: Admin, Manager, Delivery and Customer.

- **Admin** configures the business, staff access, customers' app access, garment/service catalogue, rates, discounts, workflow settings and business reports.
- **Manager** handles daily counter orders, pickup requests, customer maintenance, pickup/delivery assignment, order processing, payments and operational/financial reports.
- **Delivery** staff handle only assigned pickup and delivery work and their own activity reporting.
- **Customers** request pickups and view only their own orders, status, balances, credit and receipts.
- Operational status and payment status are independent. An order can be delivered while a balance remains due.

---

## 3. Roles, permissions and navigation

Role selection is not a login step. The authenticated user's role determines the workspace and available actions. Enforce role checks in the prototype navigation and again in every action handler; hiding a menu item alone is not sufficient.

| Role | Primary navigation |
|------|-------------------|
| Admin | Dashboard; Orders; Customers; Staff; Reports; Setup (Business, Catalog, Rates, Discounts, Workflow, System); Notifications; Account |
| Manager | Dashboard; Orders; New (Counter Order, Pickup Request, Add Customer); Customers; Stops/Assignments; Reports; Notifications; Account |
| Delivery | Dashboard; Stops (Pickup, Delivery); Activity/Reports; Notifications; Account |
| Customer | Home; Request Pickup; My Orders; Account / Balance / Credit; Receipts; Theme |

### Role capabilities

- **ADMIN:** full configuration access; staff CRUD; customer access controls and PIN resets; catalogue, rate, discount and workflow setup; all orders and reports; demo-data reset.
- **MANAGER:** operational dashboard; customer create/edit; counter order; pickup request; order processing; assign delivery staff; payment/credit actions; customer and business reports. Cannot administer staff or global system reset.
- **DELIVERY:** assigned pickup stops; garment capture; optional doorstep payment; assigned delivery stops; handover/payment; own activity report. Cannot alter rates, customer master configuration or other users' assignments.
- **CUSTOMER:** own dashboard; pickup request; own orders; order details and receipt; own payment/balance/credit summary; account/theme. Must never access another customer's records.
- Demo login values published in HOW_TO_USE.md: `admin / 111111`; `manager / 222222`; `driver / 333333`; customer mobile `+971501234567 / 444444`. Use only as local prototype demo data, never as production credentials.

---

## 4. Screen inventory and UI specification

The prototype should provide a complete navigable screen for each area below. Screens can share components, but each user journey must be demonstrable without dead-end controls.

| ID | Screen | Description |
|----|--------|-------------|
| AUTH-01 | Login | identifier/mobile, six-digit PIN, show/hide PIN, submit, loading, invalid credentials, blocked-account message, role-based redirect |
| ADM-01 | Admin dashboard | operational KPIs, unassigned pickup count, ready orders, outstanding dues, recent activity and quick links |
| MGR-01 | Manager dashboard | Counter Order, Pickup Request and Add Customer quick actions; pickup queue; orders requiring processing; ready orders; outstanding customers |
| DEL-01 | Delivery dashboard | assigned pickup count, assigned delivery count, stops grouped/sorted by building and block, today's own collections/deliveries |
| CUS-01 | Customer home | active orders, total orders, amount due, available credit, pickup CTA and latest order status |
| ORD-01 | Orders list | order number, customer, created date, channel, laundry status, payment status, total, paid, due, assigned delivery; search/filter/sort and row action |
| ORD-02 | Order details | customer/address, channel, items/services/qty, line pricing, discount, subtotal/total, payments, credit applied, due, status timeline, assigned driver, notes, receipt/QR/tag/WhatsApp actions |
| ORD-03 | Counter order builder | customer search/select, service-first garment matrix, quantities, discount, optional immediate payment and method, totals, create order |
| ORD-04 | Pickup request | customer, address, preferred time, landmark/instructions, optional delivery assignment, save request |
| ORD-05 | Doorstep collection | assigned customer/stop, service selection, garment quantity controls, payment amount/method, server-priced total preview, Save + Collect |
| OPS-01 | Processing board/queue | orders grouped by stage, stage chips, filters, detail drawer, permitted next-stage/forward-stage action, optional confirmation |
| OPS-02 | Pickup assignment | pickup request list, building/block filter, sorting, multi-select, select-all-visible, assign selected to one delivery employee |
| OPS-03 | Delivery assignment/stops | Ready pickup orders awaiting delivery, assign delivery employee, delivery user's assigned stops |
| OPS-04 | Handover | order summary, amount due, payment collected now, method, Confirm Handover; allow zero/partial payment and delivered-with-due state |
| CUS-02 | Customer directory | customer code, name, mobile, address, building/block, door no, access state, current due and available credit; create/edit/search/filter/sort |
| ADM-02 | Staff | staff list, create/edit, role, login/mobile, PIN or generate PIN, enabled/disabled |
| ADM-03 | Catalogue | garment and service tabs; add/edit/deactivate; do not hard-delete records referenced by historical orders |
| ADM-04 | Rates | garment + service combination, amount, currency, effective date; inline edit/save; blank add row |
| ADM-05 | Discounts | fixed amount or percentage, name, active state and applicable amount/rule |
| ADM-06 | Business settings | organization name, billing address, phone, currency and receipt identity |
| ADM-07 | Workflow settings | Quick/Detailed mode and confirm-stage-change toggle (default OFF) |
| ADM-08 | System reset | destructive reset confirmation requiring exact text RESET; show retained vs deleted data |
| RPT-01 | Reports overview | KPI cards, date range presets/custom range, grouping, chart/table, export Excel/PDF |
| RPT-02 | Customer report | customer activity, sales, paid, due, credit and order count |
| RPT-03 | Operations report | stage counts, collected/delivered, pending ageing, piece counts |
| RPT-04 | Payments report | payments by date, method and collection context |
| RPT-05 | Calendar | daily collections, deliveries and payments |
| NTF-01 | Notification centre | unread count, category, timestamp, mark read and navigation to related record |
| ACC-01 | Account/theme | profile summary, theme (Graphite/Light/System), accent colour, save theme, logout |

---

## 5. Functional requirements and cases

Each case below should be implemented as an interactive prototype action with visible state change, validation and success/error feedback. The prototype may use local mock data, but actions should behave consistently and persist during the demo session (local state or browser storage).

### Authentication

- **FR-AUTH-001** Sign in with login identifier and six-digit PIN. Accept only six digits for PIN; show inline validation for missing/invalid input.
- **FR-AUTH-002** Resolve role from the demo user record and route to that role's landing page; do not expose a role picker.
- **FR-AUTH-003** Show a generic invalid-credentials error. After five failed attempts within ten minutes, simulate temporary block and display a clear retry-later message.
- **FR-AUTH-004** Logout clears the prototype session and returns to login. Protected routes redirect to login.

### Customers

- **FR-CUS-001** Admin/Manager can create a customer with name, mobile, area/street, building/block, door number and optional notes.
- **FR-CUS-002** Admin/Manager can edit customer name, mobile and address. Admin can additionally enable/disable portal access and reset the customer's PIN.
- **FR-CUS-003** Directory supports search by name/mobile/code, filter by building/block and sort by building+door, customer name, newest and oldest.
- **FR-CUS-004** Customer portal is restricted to authenticated customer identity and displays only their own records.

### Catalogue, rates, discounts

- **FR-CAT-001** Admin can create/edit/deactivate garment types and services. Deactivated entries are hidden from new orders but remain visible on historic orders.
- **FR-RATE-001** Admin can set a rate for each garment + service combination, amount and effective date.
- **FR-RATE-002** Rate editor supports inline editing and save-in-place. Show success state and validation for negative/empty price.
- **FR-DISC-001** Admin can create fixed-amount or percentage discounts. Validate discount does not exceed applicable order value.

### Orders

- **FR-ORD-001** Manager creates a counter order by selecting a customer, service(s), garment(s), quantities, optional discount and optional payment.
- **FR-ORD-002** Service-first collection supports mixed services in one order, e.g. Wash Only, Wash + Iron, Iron Only and Dry Clean.
- **FR-ORD-003** Counter orders start at Received. Iron Only orders bypass Washing when progressing.
- **FR-ORD-004** Manager creates pickup request for an existing customer with address/time/landmark/instructions and optional delivery assignment. Initial status is Pickup Requested.
- **FR-ORD-005** Delivery opens an assigned pickup stop, selects services and captures garment quantities, optional payment and method, then saves collection.
- **FR-ORD-006** Delivery user cannot override rate-card pricing. UI may show calculated totals but no editable price input.
- **FR-ORD-007** Generate unique order number and unique piece/tag identifiers for each captured garment piece.
- **FR-ORD-008** Orders list supports search by order/customer and filters by date, channel, laundry stage, payment state and assigned employee.
- **FR-ORD-009** Order detail displays price snapshot, garment lines, discount, payments, credit, due, timeline, QR/receipt/tag actions.

### Workflow

- **FR-FLOW-001** Quick flow stages: Pickup Requested → Collected → Received → In Progress → Ready → Delivered.
- **FR-FLOW-002** Detailed flow stages: Pickup Requested → Collected → Received → Washing → Ironing → Ready → Out for Delivery → Delivered.
- **FR-FLOW-003** Admin/Manager can progress to a later Quick Flow milestone directly. Skipped milestones must not be fabricated as completed events.
- **FR-FLOW-004** Detailed normal order sequence: Collected → Received → Washing → Ironing → Ready. Iron Only skips Washing and moves to Ironing.
- **FR-FLOW-005** Pickup order becoming Ready can be assigned to Delivery and moved Out for Delivery; counter order can be handed directly to customer from Ready.
- **FR-FLOW-006** Confirmation toggle is Admin-configurable and OFF by default. When ON, show confirmation before stage change.

### Pickup & delivery

- **FR-PICK-001** Pickup queue can filter by Building/Block, sort by building/door or customer, multi-select and select all visible.
- **FR-PICK-002** Admin/Manager assigns selected pickup requests to one delivery user in one action; assigned stops appear in that user's queue.
- **FR-DEL-001** Delivery user sees only assigned pickup/delivery stops and own activity.
- **FR-DEL-002** Delivery user can filter/sort stops by building/block and customer/door.
- **FR-DEL-003** Delivery handover accepts amount received now including zero or partial; confirming marks laundry Delivered even if amount remains due.

### Payments & credit

- **FR-PAY-001** Admin/Manager can record payment against an order after creation, including partial payments.
- **FR-PAY-002** Payment method is captured (prototype should seed Cash, Card, Bank Transfer and Other; source documentation confirms method tracking but not exhaustive method list).
- **FR-PAY-003** Payment status is derived from order total minus applied payments and is independent of laundry stage.
- **FR-CREDIT-001** If customer pays more than order due, apply due to order and post excess to customer advance credit.
- **FR-CREDIT-002** Customer payment not tied to a specific order settles oldest outstanding orders first; remaining excess becomes credit.
- **FR-CREDIT-003** Existing customer credit can be applied to a new order up to amount due; remaining credit stays available.
- **FR-CREDIT-004** Maintain a credit ledger with credit/debit entries, reference, date and balance. Never silently overwrite balance.

### Print & WhatsApp

- **FR-PRINT-001** Receipt view contains business identity, order number, customer, items/services, totals, payments, due and order QR. Browser print action can represent Save as PDF.
- **FR-PRINT-002** Bag label contains order QR and order/customer identifiers.
- **FR-PRINT-003** Each garment tag contains Order ID, Customer Code and Piece Number.
- **FR-WA-001** WhatsApp action opens a prefilled message to the customer with order/status/payment summary. Receipt PDF attachment is manual; do not claim automatic attachment.

### Reports

- **FR-RPT-001** Report date presets: Today, Yesterday, This Week, Last Week, This Month, Last Month, This Year, Last Year and Custom.
- **FR-RPT-002** Report grouping: Day, Week, Month and Year.
- **FR-RPT-003** Role-scoped reports: Admin/Manager business reports; Delivery own activity only; Customer own orders/payments/balance only.
- **FR-RPT-004** Report exports current selection to Excel and PDF.
- **FR-RPT-005** Separate period activity metrics from current position metrics so historical date filters do not rewrite current outstanding/credit balances.

### Notifications & settings

- **FR-NTF-001** Notification centre shows pickup created/assigned, delivery assigned, order ready and cash handover awaiting/confirmed/rejected categories.
- **FR-SET-001** Business settings update organization name/address/phone/currency and reflect in header/receipt/labels/WhatsApp message.
- **FR-SET-002** Theme supports Graphite, Light and System plus accent colour. Preference is per device/browser and does not affect business data.
- **FR-SET-003** Admin reset demo data requires typing RESET; clears operational demo records but retains staff, customers/login codes, settings, catalogue, rates and discounts.

---

## 6. Detailed end-to-end business workflows

These are the minimum happy-path journeys that the prototype must support from start to finish. Add alternate paths for validation, cancellation and partial completion.

- **FLOW-01 Counter order:** Manager login → New Counter Order → choose customer → choose service(s) → add garment/quantity rows → apply optional discount → enter optional payment → create → order appears at Received → open order → progress through processing → Ready → hand directly to customer → Delivered → record any remaining payment later.
- **FLOW-02 Phone/WhatsApp pickup:** Manager login → Pickup Request → select customer → confirm address and notes/time → optionally assign Delivery → save → request appears in pickup queue and delivery stops.
- **FLOW-03 Doorstep pickup:** Delivery login → Stops → Pickup Stops → open assigned customer → Collect Garments → choose service(s) → capture garment quantities → optional doorstep payment → Save + Collect → order becomes Collected with server-derived price and piece tags.
- **FLOW-04 Laundry processing:** Manager opens processing queue → select order → move through stages → normal flow includes Washing and Ironing; Iron Only skips Washing → Ready → pickup order assigned to delivery → Out for Delivery.
- **FLOW-05 Delivery handover:** Delivery opens Delivery Stops → selects order → Deliver / Take Payment → enters amount received or zero → Confirm Handover → laundry state becomes Delivered; payment may remain partial/unpaid.
- **FLOW-06 Overpayment and wallet:** Order total AED 25 → receive AED 30 → AED 25 applied to order, AED 5 credited to customer → create next AED 4 order → apply AED 4 credit → AED 1 remains.
- **FLOW-07 Customer self-service:** Customer login → home → request pickup → view only own order list → open order → see stage, payment state, receipt, due and credit.
- **FLOW-08 Report and export:** Admin/Manager → Reports → select date range and grouping → view KPI/chart/table → export selected report as Excel or PDF.
- **FLOW-09 Staff onboarding:** Admin → Staff → Add → choose role/login/mobile → enter PIN or generate → save → show generated PIN once → edit/disable account as needed.
- **FLOW-10 Demo reset:** Admin → Setup/System → Reset demo data → review clear/retain list → type RESET → confirm → operational data cleared and order sequence reset; admin remains logged in.

---

## 7. Business rules and calculations

Treat these rules as domain logic, not merely visual formatting. All calculations should be deterministic and reflected consistently in order detail, receipts, reports and customer balances.

- Order line gross = configured effective rate for garment + selected service × quantity.
- Subtotal = sum of line gross values. Discount is either fixed amount or percentage, subject to configured validation. Order total = max(0, subtotal − discount).
- Rates are selected using the effective date applicable to the order. Historic order line prices must remain snapshots and must not change when future rates are edited.
- Amount due = max(0, order total − payments applied to the order − credit applied).
- Payment received against an order is split atomically: applied amount up to current due; excess becomes customer credit.
- Customer-level payment without an order settles oldest outstanding orders first; only remaining excess is posted as advance credit.
- Applying credit to an order consumes no more than the order's current due and no more than available credit.
- Customer available credit is derived from ledger credits less ledger debits, not a manually edited field.
- Piece count = sum of garment quantities across all order lines. Each physical piece receives a unique tag record.
- Payment status values can be represented as Unpaid, Partially Paid, Paid, and Credit/Advance where relevant; do not infer these from laundry stage.
- Quick flow can advance to a later milestone; skipped milestones are not inserted as completed timeline events.
- Detailed flow follows the specific stage rules; Iron Only bypasses Washing.
- Pickup orders and counter orders have different handover paths: pickup orders normally use delivery assignment; counter orders may be delivered directly from Ready.
- Deactivated garment/service/rate catalogue items remain readable on old orders but cannot be selected on new orders.
- Date-filtered reports show activity in the chosen period; current due and available credit remain current-state values.

---

## 8. Data model blueprint

The public architecture confirms a set of 16 laundry-prefixed tables and names several key tables/functions. The full database DDL is not reproduced here; the following is a conceptual prototype model inferred from documented entities and workflows. Validate exact table/column names against migrations before backend implementation.

| Relationships | Conceptual cardinality |
|---------------|------------------------|
| Customer → Orders | One customer has many orders |
| Order → Order Items | One order has many item/service lines |
| Order Item → Garment Tags | One order item can produce many physical-piece tags |
| Order → Workflow Events | One order has many workflow events |
| Order → Payments | One order can have many payment allocations |
| Customer → Credit Ledger | One customer has many credit/debit entries |
| Staff/Delivery User → Assigned Orders | One delivery user can have many assigned pickup/delivery orders |
| Garment + Service → Rates | A garment/service combination has effective-dated rates |

### Entities

- **Organization/Business:** organization name, address, phone, currency, configuration.
- **Users/Staff:** login identifier, mobile, display name, role, enabled state, PIN hash (never plaintext), timestamps.
- **Customers:** customer code, name, mobile, area/street, building/block, door number, access enabled, PIN hash/reference.
- **Sessions:** hashed random session token, actor/user reference, expiry and creation metadata.
- **Login Attempts:** identifier, success/failure, timestamp, throttling metadata.
- **Garments:** name, active flag, sort order.
- **Services:** name, active flag, service rules.
- **Rates:** garment ID, service ID, amount, currency, effective date, active/created metadata.
- **Discounts:** name, type (fixed/percentage), value, active state and validity/rule metadata.
- **Orders:** order number, customer, channel (counter/pickup), laundry status, timestamps, assigned delivery user, subtotal, discount, total, notes/address snapshot.
- **Order Items:** order ID, garment, service, quantity, unit rate snapshot, line total snapshot.
- **Garment Tags:** order/item reference, customer code, piece number, QR/tag identifier and print state if required.
- **Workflow Events:** order, previous stage, next stage, actor, timestamp, note; do not create events for skipped stages.
- **Payments:** customer/order reference, amount, method, collection context, actor, timestamp.
- **Customer Credit Ledger:** customer, credit/debit direction, amount, source/reference, running balance or derivable ledger sequence, timestamp.
- **Notifications:** recipient/role, category, related record, read state, timestamp.
- **Audit Events:** actor, action, entity, entity ID, timestamp and safe metadata.

---

## 9. Prototype interaction and state requirements

The prototype must be more than static screens. Every primary CTA, table action, filter, tab, modal, stage control and report option should produce an observable result.

- Use a seeded demo dataset with at least 12 customers, 4 staff accounts, 20 orders across every workflow stage, mixed service orders, partial payments, unpaid orders and wallet balances.
- Implement role switching through the published demo logins so a reviewer can inspect all four role experiences.
- Use a shared in-memory application store; persist changes in localStorage/sessionStorage for refresh continuity. Provide Reset Demo Data.
- Create reusable components: app shell, role-aware sidebar, topbar, breadcrumbs, KPI card, searchable data table, filter bar, status badge, modal/drawer, form field, toast, timeline, empty state, confirmation dialog, print preview and chart card.
- Every create/edit form needs required-field validation, field-level error states, disabled/loading state, success toast and updated list/detail.
- Use confirmation dialogs for destructive actions, workflow transitions when enabled, payment submission where duplicate risk exists and reset.
- Provide keyboard-accessible controls, visible focus, labels, contrast and responsive layouts.
- Use responsive breakpoints: desktop sidebar; tablet collapsible navigation; mobile bottom nav or drawer with compact tables/cards.
- Provide realistic loading, empty, no-results, permission-denied and error states.
- Keep all displayed totals synchronized after item quantity, service, discount, payment or credit changes.
- Print actions should open a dedicated print-friendly receipt/tag preview. For prototype, PDF download can be simulated or implemented using browser print.
- WhatsApp action should open a prefilled message link only if the prototype environment allows; otherwise show the composed message and a Copy action.

---

## 10. Acceptance test catalogue

Use the following cases as a minimum prototype QA checklist. A case passes only when the visible state and underlying prototype state both match the expected result.

| ID | Acceptance test |
|----|-----------------|
| AT-001 | Valid Admin login routes to Admin dashboard. |
| AT-002 | Valid Manager login routes to Manager dashboard. |
| AT-003 | Valid Delivery login exposes only assigned stops and own activity. |
| AT-004 | Valid Customer login exposes only that customer's data. |
| AT-005 | Five invalid login attempts trigger a temporary block state. |
| AT-006 | Manager creates a customer; customer appears in directory and can be selected in order builder. |
| AT-007 | Admin disables customer portal access; customer login is rejected while staff can still view customer record. |
| AT-008 | Admin adds garment/service; it becomes selectable in new order. |
| AT-009 | Admin deactivates garment/service; it is hidden from new order but historic order remains readable. |
| AT-010 | Admin changes effective-dated rate; new order uses current rate while old order total remains unchanged. |
| AT-011 | Counter order with two Wash+Iron shirts and one trouser prices using rate card and starts at Received. |
| AT-012 | Mixed-service order contains Wash Only, Wash+Iron, Iron Only and/or Dry Clean lines. |
| AT-013 | Iron Only order progresses to Ironing without Washing event. |
| AT-014 | Pickup request saved by Manager appears in unassigned pickup queue. |
| AT-015 | Multi-select pickup assignment updates all selected visible requests to chosen delivery user. |
| AT-016 | Delivery user can collect garments only for assigned pickup. |
| AT-017 | Delivery collection captures quantities and creates unique piece tags. |
| AT-018 | Delivery user cannot edit unit rates or order totals. |
| AT-019 | Quick flow allows direct forward milestone and does not create skipped stage events. |
| AT-020 | Workflow confirmation OFF by default; when enabled, stage change requires confirmation. |
| AT-021 | Ready pickup order can be assigned and moved Out for Delivery. |
| AT-022 | Ready counter order can be marked Delivered without delivery stop. |
| AT-023 | Partial payment updates applied amount and due without changing laundry stage. |
| AT-024 | AED 30 payment on AED 25 order applies AED 25 and creates AED 5 credit. |
| AT-025 | AED 4 credit applied to AED 4 order leaves AED 1 credit. |
| AT-026 | Customer-level payment settles oldest due orders before creating excess credit. |
| AT-027 | Delivery confirms handover with zero payment; order becomes Delivered and due remains. |
| AT-028 | Receipt preview includes business identity, line items, total, payments, due and QR. |
| AT-029 | Garment tag preview shows order ID, customer code and unique piece number. |
| AT-030 | WhatsApp message is prefilled with correct customer/order/status/payment summary. |
| AT-031 | Customer cannot access another customer's order by direct URL or simulated route. |
| AT-032 | Report presets and custom date range update chart/table. |
| AT-033 | Grouping Day/Week/Month/Year changes report aggregation. |
| AT-034 | Report exports selected data to Excel/PDF or presents a clear prototype export simulation. |
| AT-035 | Date-filtered period activity does not alter current due/credit KPIs. |
| AT-036 | Delivery report only contains that delivery user's work. |
| AT-037 | Customer report only contains that customer's orders/payments/balance. |
| AT-038 | Admin reset requires exact RESET and clears only documented operational data. |
| AT-039 | Reset retains users, customers/login codes, settings, garments, services, rates and discounts. |
| AT-040 | Theme selection and accent colour persist after refresh without changing business data. |

---

## 11. Non-functional requirements

The interactive prototype should reflect production-quality behaviour even if its data is mocked.

- **Usability:** primary counter order creation should be achievable with minimal navigation and clear step progression.
- **Performance:** local screen transitions and filter interactions should feel immediate; show loading feedback for simulated network actions.
- **Accessibility:** keyboard navigation, semantic headings, field labels, focus states, sufficient contrast and non-colour-only status cues.
- **Responsive:** support desktop, tablet and mobile; delivery and customer flows must be mobile-first.
- **Data integrity:** calculate prices and balances in one shared domain layer; avoid duplicate calculations in separate screens.
- **Security simulation:** role-gate routes and actions; never display PIN hashes or expose cross-customer records.
- **Auditability:** show who changed a stage, assigned a driver or recorded a payment in the activity/timeline.
- **Reliability:** prevent duplicate submits by disabling action while saving; show recoverable error and retry.
- **Localization:** currency and date formatting configurable; sample values use AED and UAE mobile format from the source.
- **Privacy:** demo seed data must be fictional; do not copy live personal customer data from the reference.

---

## 12. Explicitly unconfirmed / future-scope features

Do not silently add these to the reference parity scope. They may be included as clearly labelled future modules if the product owner wants a broader commercial laundry platform.

- Multi-company SaaS tenant provisioning and tenant isolation.
- Branch-level configuration, stock transfers and inter-branch order routing (architecture mentions a scale path to add branch/tenant IDs; full multi-branch functionality is not established).
- Online payment gateway checkout and automated refunds.
- Automated SMS, email, push or WhatsApp Business API delivery; current WhatsApp behaviour is a prefilled chat link.
- Live GPS tracking, geofencing, route optimization and map-based driver dispatch.
- Recurring pickup schedules and subscription plans.
- Inventory, chemicals/consumables, supplier and purchase management.
- Machine allocation, machine telemetry, preventive maintenance and production capacity planning.
- Staff attendance, payroll, commissions and overtime.
- Expense accounting, general ledger, tax filing and financial statements.
- Complaint, damage, lost-garment, alteration and claims workflows.
- Customer loyalty, coupons, referral and membership programme.
- Customer self-service online card payment and stored payment methods.

---

## 13. Recommended build order

Build the prototype in vertical slices so every phase results in a testable journey.

1. **Phase 1 — Foundation:** design tokens, responsive shell, navigation, demo auth, role guards, seeded data, shared state and reusable components.
2. **Phase 2 — Core masters:** customers, staff, garments, services, rates, discounts and business settings.
3. **Phase 3 — Order intake:** counter order builder, pickup request, mixed-service line items, pricing and order detail.
4. **Phase 4 — Operations:** pickup queue, bulk assignment, delivery stops, garment capture, tags and processing board.
5. **Phase 5 — Money:** payment capture, partial payment, customer wallet, credit ledger and due calculations.
6. **Phase 6 — Completion:** delivery handover, receipts, QR/tag print previews, WhatsApp message composition.
7. **Phase 7 — Reporting:** overview, customer, operations, payments, calendar, filters and exports.
8. **Phase 8 — Polish and QA:** notifications, theme, responsive/accessibility, empty/error/loading states and acceptance test run.

---

## 14. Prototype completion definition

The prototype is ready for stakeholder review when all of the following are true.

- All four roles can log in and see the correct workspace.
- Every screen in Section 4 is reachable through role-appropriate navigation.
- All FR cases in Section 5 have an implemented interaction or are explicitly labelled as not in the reference scope.
- All ten end-to-end flows in Section 6 can be completed using seeded demo data.
- Pricing, payment allocation, customer credit and due calculations pass the wallet scenarios.
- Quick and Detailed workflows behave correctly, including Iron Only and skipped milestones.
- Pickup assignment and delivery handover work across role changes.
- Reports respond to date/grouping filters and remain role-scoped.
- Receipt and garment tag print previews contain the required identifiers.
- All acceptance tests in Section 10 are recorded as Pass/Fail with evidence.
- Prototype has no dead buttons, misleading production claims or exposed live customer information.

---

## 15. Source basis and interpretation notes

This document is based on the public project source and its own documentation. It is a functional reconstruction blueprint, not a guarantee that every behaviour has been independently exercised against the live production backend.

- Repository and README: https://github.com/rishikarot/laundesk — identifies the project as an internal SNAP testing website; documents roles, flows, reports, demo reset and versioned features.
- Architecture: https://raw.githubusercontent.com/rishikarot/laundesk/main/ARCHITECTURE.md — documents Browser → laundry-api Edge Function → PostgreSQL, session-token hashing, server-side authorization, RLS, bcrypt login protection, server-side price calculation and transactional payment/credit logic.
- User guide: https://raw.githubusercontent.com/rishikarot/laundesk/main/HOW_TO_USE.md — documents role workflows, order creation, pickup/delivery, wallet, receipt/QR/WhatsApp and themes.
- Test report: https://raw.githubusercontent.com/rishikarot/laundesk/main/TEST_REPORT.md — records database/domain integration test outcomes and explicitly notes browser click-through limitation in that test environment.
- Important distinction: exact database table/column definitions, every app.js event handler and every live screen state should be rechecked against current repository commits before backend implementation. The conceptual data model in this document is intentionally marked as a blueprint.
