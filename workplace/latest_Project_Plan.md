# SecondLife Latest Project Plan

*A Second-Hand E-Commerce Platform*

## Document Baseline

SecondLife adopts the **Android WebView Container architecture**, implemented through a **Three-Tier Architecture** comprising a shared responsive Web/WebView presentation tier, a Python FastAPI application tier, and a centralised PostgreSQL data tier.

The project comprises:

- **8 functional modules:** M1–M8.
- **4 assessed unique features:** assigned to M2, M4, M5, and M8.
- **19 physical database tables.**
- **9 logical DFD data stores:** D1–D9.
- **3 external roles:** Buyer, Seller, and Admin.

**Source alignment:** The formal report is `workplace/latest_report_mini_project.md`; the field-format authority is `workplace/latest_Data_Dictionary.md`. The physical schema is `workplace/latest_Database_Schema.dbml`, supplemented by `supabase/v1_Database_Integrity.sql`. This plan is the current architecture baseline. Module names retain the established canonical M1-M8 names. Protected diagram and reference assets were not re-audited during this cleanup.

All business timeouts, offer-expiration periods, and delivery cooldowns are **dynamically configured through `PlatformSettings`**. No fixed duration forms part of the business baseline.

---

# 1. Modules

## 1.1 Module Responsibilities and CRUD Scope

| Module | Name | Create | Read | Update | Delete / Controlled Removal | Business Rules |
|---|---|---|---|---|---|---|
| **M1** | **User and Account Management** | Register an account and create reusable addresses. | Authenticate users; view profiles, addresses, and recipient notifications. | Edit profiles and addresses; acknowledge notifications. | Deactivate accounts and remove eligible addresses. | Enforce account status, ownership, and role-based access. Route users to `/buyer`, `/seller`, or `/admin`. Block account deactivation while unpaid, paid, or in-delivery orders remain active. Preserve transaction history. |
| **M2** | **Product Listing and Inventory Management** | Create seller listings linked to valid `ProductModels`. | View listings, inventory quantities, and derived availability. | Edit prices, condition, appearance notes, minimum offer prices, listing eligibility, and permitted stock quantities. | Remove or disable listings while preserving historical references. | Maintain consistent physical and reserved stock. Synchronise product status whenever reservations, settlement, release, or listing eligibility changes. |
| **M3** | **Product Discovery and Wishlist Management** | Add listings to a wishlist. | Search and filter categories, models, and listings; view seller reputation and wishlist entries. | Edit wishlist notes. | Remove wishlist entries. | Enforce uniqueness of each user-product wishlist combination. Present current listing eligibility and availability. |
| **M4** | **Shopping Cart and Offer Management** | Add cart items and submit price offers. | View cart contents, offers, and checkout summaries. | Update quantities and `line_revision`; switch between `ACTIVE` and `SAVED_FOR_LATER`; accept or reject eligible offers. | Remove cart items and withdraw eligible offers. | Maintain a buyer’s cart across sellers. Validate minimum offer prices, ownership, offer state, and expiration. Prepare eligible cart lines and offer references for M5 checkout. |
| **M5** | **Order and Payment Management** | Execute atomic checkout, create seller orders and immutable snapshots, reserve stock, and establish simulated payment records. | View orders, payment records, deadlines, and refund outcomes. | Settle simulated payments, record authorised refunds, and complete orders after validated receipt confirmation. | Cancel eligible unpaid orders and automatically cancel overdue unpaid orders. | Coordinate order, payment, inventory, and completion changes transactionally. Release reservations once only. Validate payment deadlines directly. |
| **M6** | **Review and Dispute Management** | Submit eligible reviews, user reports, product reports, and order disputes. | View reviews, cases, and recorded outcomes. | Edit eligible reviews and process persisted case outcomes within the module’s authorised scope. | Remove eligible reviews and withdraw eligible cases. | Reviews require a completed order and the eligible buyer. Ratings must be integers from 1 to 5. Administrative decisions belong to M7; refund execution belongs to M5. |
| **M7** | **Admin and Platform Management** | Create product categories. | Inspect users, listings, transactions, deliveries, cases, statistics, and settings. | Suspend or restore accounts, moderate listings, resolve cases, authorise refunds, and maintain `PlatformSettings`. | Delete unused categories and disable violating listings. | Restrict administrative actions to Admin. Preserve referenced records and decision history. Validate configuration values before saving them. |
| **M8** | **Delivery and Transaction Management** | Register delivery records and shipment details for paid orders. | View delivery records, tracking history, and action eligibility. | Record seller shipment, automatic transit advancement, buyer delivery confirmation, and buyer receipt acknowledgement. | Cancel eligible deliveries before shipment. | Validate ownership and predecessor states. Persist delivery milestones and timing information. Supply receipt evidence to M5 for order completion. |

Deletion follows each entity’s lifecycle. Account deactivation, listing removal, unpaid-order cancellation, and pre-shipment delivery cancellation must not destroy required transaction history.

## 1.2 Assessed Unique Features

Exactly four features are classified as assessed unique features.

| Module | Unique Feature | Required Behaviour |
|---|---|---|
| **M2** | **Automatic Product Status and Inventory Synchronization** | Calculate `available_qty = on_hand_qty - reserved_qty`. Synchronise inventory and product status during checkout, successful payment, cancellation, expiration, and listing eligibility changes. |
| **M4** | **Smart Offer and Price Negotiation** | Validate proposed prices against `minimum_offer_price`; support acceptance, rejection, withdrawal, and expiration; revalidate accepted offers at checkout; record negotiated-price usage through `OfferRedemptions`. |
| **M5** | **Automatic Order Expiration and Inventory Release** | Use payment deadlines established from `PlatformSettings`. Cancel eligible overdue unpaid orders and release reservations within one transaction, without duplicate release. |
| **M8** | **Automated Delivery Status Workflow** | Use manual buttons and a cooldown: the seller marks `SHIPPED`, the system advances to `IN_TRANSIT` after the `PlatformSettings`-configured cooldown, and the buyer separately confirms delivery and receipt. M5 then records order completion. |

Authentication, notifications, reputation scores, the Trusted Seller badge, atomic checkout, and administrative configuration support these features without becoming additional assessed unique features.

## 1.3 Assessment and Design Coverage

The four-person team is allocated two modules and one assessed unique feature per member.

- Eight modules provide **32 assessed CRUD functions**.
- Four unique features produce **36 assessed functions** in total.
- Eight combined module activity diagrams cover CRUD operations, relevant unique-feature branches, and exception paths.

Supporting operations within a module do not automatically constitute additional assessed functions.

---

# 2. Stepwise Refinement

## 2.1 End-to-End Workflow

### Step 1 — Account Access: M1

1. Register or authenticate the user.
2. Validate account status and assigned role.
3. Issue the authentication token.
4. Route the user to the appropriate workspace.
5. Maintain profile and reusable address records.

### Step 2 — Product Publication: M2

1. The seller selects a valid `ProductModel`.
2. The seller supplies price, condition, appearance details, minimum offer price, and physical stock.
3. The backend validates ownership and inventory constraints.
4. The system derives product availability from stock and listing eligibility.

### Step 3 — Discovery and Wishlist: M3

1. The buyer searches and filters the catalogue.
2. The system displays eligible listings and seller reputation.
3. The buyer can save listings and maintain wishlist notes.
4. Duplicate user-product wishlist entries are prevented.

### Step 4 — Cart, Negotiation, and Checkout Preparation: M4

1. The buyer adds products to the cart.
2. Cart lines record quantity, `item_status`, and `line_revision`.
3. The buyer may submit an offer.
4. The system rejects below-minimum submissions.
5. The seller accepts or rejects eligible offers; the buyer may withdraw eligible offers.
6. Unanswered offers expire according to deadlines derived from `PlatformSettings`.
7. M4 presents the checkout summary using selected `ACTIVE` lines, seller grouping, current revisions, and eligible offer references.

### Step 5 — Atomic Order Creation: M5

M5 executes atomic checkout after the buyer confirms the selection.

Within one database transaction, M5:

1. Retrieves and validates the buyer’s selected active cart lines.
2. Groups lines by seller.
3. Validates account eligibility and address ownership.
4. Revalidates listing eligibility, quantities, available stock, current prices, accepted offers, and cart revisions.
5. Protects inventory records against conflicting updates.
6. Creates one `PENDING` order per seller.
7. Preserves immutable shipping and unit-price snapshots.
8. Establishes payment deadlines using `PlatformSettings`.
9. Increases the relevant reserved quantities.
10. Records applicable `OfferRedemptions`.
11. Commits the entire checkout batch.

If any seller group fails validation, the entire batch rolls back. Failed checkout must not leave partial orders or orphaned reservations.

The cart remains intact after order creation.

### Step 6 — Simulated Payment or Expiration: M5

Each seller order settles independently.

For successful payment, M5:

1. Verifies the buyer, order state, amount, and persisted deadline.
2. Records `Payments.payment_status = SUCCESS`.
3. Records `Orders.order_status = PAID`.
4. Deducts purchased quantities from `on_hand_qty`.
5. Clears the corresponding `reserved_qty`.
6. Synchronises product status.
7. Removes purchased cart lines only when they still match the purchased source revisions.

For eligible cancellation or expiration, M5:

1. Revalidates that the order remains unpaid and cancellable.
2. Records `Orders.order_status = CANCELLED`.
3. Records the cancellation reason.
4. Releases its reserved quantities exactly once.
5. Preserves physical stock and cart contents.

Payment attempted at or after the persisted deadline is rejected even if scheduled expiration processing has not yet run.

### Step 7 — Shipment Registration: M8

1. M8 retrieves the paid order and its immutable shipping snapshot.
2. The seller registers shipment details.
3. M8 creates or maintains the associated delivery record in `PENDING`.
4. Unpaid orders cannot enter the shipment workflow.

### Step 8 — Delivery Progression: M8

1. The authorised seller marks the delivery `SHIPPED`.
2. M8 records `shipped_at` and the seller-originated tracking event.
3. The backend reads the delivery cooldown from `PlatformSettings`.
4. The backend persists `next_auto_advance_at`.
5. When due, `TrackingService` validates the current state and advances the delivery to `IN_TRANSIT`.
6. The service records `in_transit_at` and the system-originated event.
7. The authorised buyer confirms delivery.
8. M8 records `DELIVERED`, `delivered_at`, and the buyer-originated event.

Only `SHIPPED → IN_TRANSIT` is timer-driven. Delivery and receipt confirmation require buyer actions.

### Step 9 — Receipt and Order Completion: M8 → M5

1. The buyer separately acknowledges receipt.
2. M8 verifies buyer ownership and the `DELIVERED` state.
3. M8 records `receipt_confirmed_at`.
4. M5 validates the persisted delivery and receipt evidence.
5. M5 records `Orders.order_status = COMPLETED`.
6. Receipt and completion changes commit consistently.
7. Repeated confirmations return the recorded outcome without duplicating effects.

Delivery status remains `DELIVERED`. `RECEIPT` is an action, not a delivery-status value; `COMPLETED` is an order status.

### Step 10 — Feedback and Case Handling: M6 and M7

1. M6 uses completed orders to determine review eligibility.
2. Eligible buyers submit ratings and comments.
3. M6 maintains review-derived reputation information.
4. Users submit reports or disputes where applicable.
5. M7 investigates and records authorised decisions.
6. M5 executes any authorised simulated refund and records its outcome.

## 2.2 Core Transaction Loop

**M4 (Checkout preparation) → M5 (Atomic checkout and Payment) → M8 (Delivery and Receipt) → M5 (Completion)**

This sequence describes business responsibilities. In DFDs, cross-module information is exchanged through the logical data stores.

| Business Handoff | DFD Data Path | Information |
|---|---|---|
| M4 prepares checkout inputs for M5. | `M4 → D4 → M5` | Active cart lines, quantities, revisions, offer records, and accepted-offer references. |
| M5 makes paid orders available to M8. | `M5 → D5 → M8` | Paid order, buyer and seller identities, purchased items, and immutable shipping details. |
| M8 makes receipt evidence available to M5. | `M8 → D7 → M5` | `DELIVERED` state, delivery identity, and `receipt_confirmed_at`. |
| M5 records completion. | `M5 → D5` | `Orders.order_status = COMPLETED`. |
| M6 checks feedback eligibility. | `D5 → M6` | Completed order and participant identities. |

The completion loop returns to M5 before completed-order review eligibility is established.

---

# 3. Problem Analysis

## 3.1 Technical Feasibility

| Dimension | Selected Technology | Feasibility Rationale |
|---|---|---|
| UI design and prototype | Figma and Figma Make | Provide static, high-fidelity mockups covering role-specific interfaces and interaction states. |
| Client architecture | Android WebView Container architecture | Reuses a single responsive frontend across browser access and the Android application. |
| Responsive frontend | HTML5, CSS3, JavaScript | Supports buyer and seller workflows on desktop and mobile screens. |
| Android container | Kotlin WebView | Loads the shared frontend without maintaining a separate native marketplace interface. |
| Administrative interface | Desktop-first Web Admin Dashboard | Supports tables, filters, moderation controls, statistics, and settings forms. |
| Application backend | Python FastAPI | Centralises authentication, validation, business services, and RESTful JSON endpoints. |
| Data management | PostgreSQL | Supports relational constraints, ACID transactions, and concurrency protection across 19 tables. |
| Deployment | Render and Supabase | Render hosts the backend; Supabase provides the cloud PostgreSQL deployment and applicable asset storage. |
| Background processing | Database-driven scheduled services | Uses persisted deadlines to recover overdue work after interruption. |

The prototype simulates payment and refund processing. Delivery progression is an internal demonstration workflow without live courier integration.

Separate native iOS development, a separate native Android marketplace interface, and independent backends for different clients are outside scope.

## 3.2 Business Logic

### Inventory Consistency

```text
available_qty = on_hand_qty - reserved_qty

on_hand_qty >= 0
reserved_qty >= 0
reserved_qty <= on_hand_qty
```

| Condition | Product Status |
|---|---|
| Listing is disabled or otherwise ineligible. | `UNAVAILABLE` |
| Eligible listing has positive available stock. | `AVAILABLE` |
| Eligible listing has physical stock, but all units are reserved. | `RESERVED` |
| Eligible listing has no remaining physical stock. | `SOLD` |

Product status is derived from current conditions rather than a mandatory linear progression.

| Operation | Physical Stock | Reserved Stock |
|---|---|---|
| Checkout | Unchanged | Increase by ordered quantity. |
| Successful payment | Decrease by purchased quantity. | Decrease by the corresponding reservation. |
| Unpaid cancellation or expiration | Unchanged | Release the corresponding reservation once. |

A partially reserved listing remains `AVAILABLE` when unreserved units remain.

### Offer Validation

An offer must reference the correct buyer and product and satisfy the seller’s minimum-price rule.

Offer states are:

```text
PENDING
ACCEPTED
REJECTED
EXPIRED
WITHDRAWN
```

Offer expiration uses `PlatformSettings`-derived timing. Checkout revalidates accepted status, associations, applicable deadline rules, and redemption eligibility.

An accepted offer does not by itself reserve inventory. Stock is reserved during successful atomic checkout.

### Checkout Integrity

Atomic checkout validates all seller groups before committing the batch. Order creation, item snapshots, offer redemption records, and stock reservations must succeed or fail together.

`line_revision` protects checkout against stale cart data. Immutable order records preserve purchased facts independently of later cart, address, or product changes.

### Order Lifecycle

```text
PENDING → PAID → COMPLETED
PENDING → CANCELLED
```

Expiration records `CANCELLED` with an expiration reason. Payment and expiration must coordinate through transactional state validation so that an order cannot both settle and release the same reservation.

### Delivery Lifecycle

```text
PENDING → SHIPPED → IN_TRANSIT → DELIVERED
PENDING → CANCELLED
```

Pre-shipment cancellation is unavailable after `SHIPPED`. Delivery cancellation does not independently cancel a paid order or execute a refund.

The buyer’s receipt acknowledgement records `receipt_confirmed_at`; M5 subsequently records order completion consistently with that acknowledgement.

## 3.3 Dynamic Timing Configuration

| Timing Rule | Configuration Source | Persisted Timing Evidence | Responsible Module |
|---|---|---|---|
| Offer expiration | `PlatformSettings` | `Offers.expires_at` | M4 |
| Unpaid-order timeout | `PlatformSettings` | `Orders.expires_at` | M5 |
| Shipment-to-transit cooldown | `PlatformSettings` | `Deliveries.next_auto_advance_at` | M8 |

M7 maintains validated timing settings. Backend services apply those settings when establishing deadlines.

Persisted deadlines remain the basis for eligibility checks and recovery. Updating a setting must not silently reinterpret an existing deadline; any retrospective change requires an explicit, validated policy.

The backend determines whether a deadline has elapsed. Client countdowns provide display feedback only.

## 3.4 Module Integration

| Module | Main Dependencies | Integration Responsibility |
|---|---|---|
| M1 | D1, D5, D8 | Authenticate users, maintain accounts, check active orders before deactivation, and expose recipient notifications. |
| M2 | D1, D2 | Validate sellers and maintain catalogue, inventory, and derived availability. |
| M3 | D1, D2, D3 | Present catalogue and reputation data; maintain wishlists. |
| M4 | D2, D4, D9, D8 | Maintain cart and offer records, apply configured expiration, and issue negotiation notifications. |
| M5 | D1, D2, D4, D5, D6, D7, D9, D8 | Coordinate checkout, payment, inventory settlement or release, authorised refunds, and completion. |
| M6 | D1, D2, D5, D6, D8 | Maintain feedback and cases, validate subjects and participants, and update reputation. |
| M7 | D1, D2, D5, D6, D7, D9, D8 | Moderate the platform, record decisions, inspect operations, and maintain settings. |
| M8 | D5, D7, D9, D8 | Manage delivery for paid orders, preserve tracking evidence, and record receipt acknowledgement. |

---

# 4. Three-Tier Architecture

The **Android WebView Container architecture** is organised into three tiers.

| Tier | Components | Technologies and Deployment | Responsibilities |
|---|---|---|---|
| **Presentation Tier** | Responsive Web application, Kotlin Android WebView container, desktop-first Admin Dashboard | HTML5, CSS3, JavaScript, Kotlin | Present role-specific interfaces, collect user input, display validation results, and communicate with FastAPI. |
| **Application Tier** | API endpoints, authentication, authorisation, business services, scheduled processing, `TrackingService` | Python FastAPI; backend deployment on Render | Validate requests, enforce state transitions, coordinate ACID transactions, calculate deadlines from settings, and process due work. |
| **Data Tier** | Centralised relational database and applicable asset storage | Supabase PostgreSQL for development and deployment | Store the 19 tables, enforce relational integrity, retain snapshots and tracking history, and persist configuration and deadlines. |

## 4.1 Centralised Database Model

All development and deployed database environments use Supabase PostgreSQL with the same relational design. Each environment uses its configured Supabase connection; no separate local database platform is required.

Each running application environment connects to its configured database through `DATABASE_URL`. The design does not require simultaneous writes to local and cloud databases, cross-database synchronisation, sharding, or multi-master operation.

Browser and Android requests in the same environment use the same FastAPI services and authoritative database.

## 4.2 Role-Based Workspaces

| Workspace | Role | Main Functions |
|---|---|---|
| `/buyer` | Buyer | Discovery, wishlist, cart, offers, checkout, payment, order tracking, delivery and receipt confirmation, reviews, and cases. |
| `/seller` | Seller | Listing and inventory management, offer decisions, incoming orders, shipment registration, dispatch confirmation, and transaction records. |
| `/admin` | Admin | User management, listing moderation, categories, transaction oversight, case resolution, refund authorisation, and settings. |

Routing improves navigation. Backend authorisation remains mandatory for every protected operation.

---

# 5. Communication Protocol

| Communication Link | Protocol and Method | Data Format | Purpose |
|---|---|---|---|
| Browser or Android container to Web host | HTTPS | HTML, CSS, JavaScript, and static assets | Load the shared responsive application. |
| Web frontend to FastAPI | HTTPS RESTful API | JSON using appropriate HTTP methods | Submit authorised requests and retrieve validated results. |
| FastAPI to PostgreSQL | PostgreSQL protocol; secured connection for cloud deployment | Parameterised SQL and database transactions | Execute database operations and preserve transactional integrity. |
| Scheduled services to business logic and database | Internal backend execution | Persisted records and validated transaction operations | Process offer expiration, unpaid-order expiration, and due delivery advancement. |

Protected API requests carry authentication credentials. FastAPI validates identity, role, account status, ownership, request structure, and lifecycle prerequisites.

Clients do not connect directly to PostgreSQL or independently determine authoritative prices, deadlines, stock, or transaction states.

---

# 6. Hosting and Scheduled Processing

| Component | Deployment Approach | Reliability Requirement |
|---|---|---|
| Responsive frontend | Web deployment accessible by browser and Android WebView | Both clients load the same role-based interface implementation. |
| FastAPI backend | Render deployment from the maintained project source | Preserve configuration securely and recover business processing from database state. |
| Development database | Supabase PostgreSQL | Use the same schema and integrity rules as the cloud environment. |
| Cloud database | Supabase PostgreSQL | Serve as the authoritative relational database for the deployed environment. |
| Product assets | Applicable asset storage | Keep asset handling separate from authoritative transaction records. |
| Scheduled processing | Backend services using persisted deadlines | Identify overdue records after interruption and apply only valid, non-duplicated transitions. |

## 6.1 Database-Driven Timers

Business timing must not depend solely on an in-memory countdown.

- M4 checks persisted offer deadlines derived from `PlatformSettings`.
- M5 checks persisted payment deadlines derived from `PlatformSettings`.
- M8 checks persisted delivery advancement deadlines derived from `PlatformSettings`.

Each scheduled operation revalidates the current record state within its transaction.

Hosting availability may affect when background processing runs. It must not allow invalid payment, duplicate inventory release, repeated tracking milestones, or automatic buyer confirmation.

Operational monitoring may observe service availability, but business correctness must not depend on keep-alive requests.

---

# 7. Database Tables and DFD Mapping

## 7.1 Nine Logical Data Stores

| Data Store | Logical Name | Physical Tables | Count |
|---|---|---|---:|
| **D1** | Accounts and Addresses | `Users`, `Addresses` | 2 |
| **D2** | Catalog | `Categories`, `ProductModels`, `Products` | 3 |
| **D3** | Wishlist | `Wishlist` | 1 |
| **D4** | Cart and Offers | `Cart`, `CartItems`, `Offers` | 3 |
| **D5** | Orders and Payments | `Orders`, `OrderItems`, `OfferRedemptions`, `Payments` | 4 |
| **D6** | Reviews and Cases | `Reviews`, `ReportsDisputes` | 2 |
| **D7** | Deliveries and Tracking | `Deliveries`, `TrackingEvents` | 2 |
| **D8** | Notifications | `Notifications` | 1 |
| **D9** | PlatformSettings | `PlatformSettings` | 1 |
| **Total** | **9 logical stores** | **19 physical tables** | **19** |

Each table belongs to one logical store. Multiple modules may access the same store through authorised application processes.

`D13 Atomic Checkout` and `D14 Buyer Receipt Confirmation`, where retained as legacy process references, are not additional data stores.

## 7.2 Data Dictionary

`PK` denotes a primary key. Foreign-key mappings are listed separately.

| No. | Table / Store | Attributes | Purpose |
|---:|---|---|---|
| 1 | **Users — D1** | `user_id` **PK**, `name`, `email`, `password_hash`, `role`, `account_status`, `created_at`, `reputation_score`, `review_count`, `is_trusted_seller` | Account identity, access role, account state, and controlled reputation caches. |
| 2 | **Addresses — D1** | `address_id` **PK**, `user_id`, `recipient_name`, `phone`, `address_line`, `city`, `postcode`, `state`, `country`, `is_default` | Reusable user addresses. |
| 3 | **Categories — D2** | `category_id` **PK**, `category_name` | Administrator-managed product categories. |
| 4 | **ProductModels — D2** | `model_id` **PK**, `category_id`, `model_name`, `brand`, `item_type`, `model_description`, `created_at` | Shared model information reused by seller listings. |
| 5 | **Products — D2** | `product_id` **PK**, `model_id`, `seller_id`, `price`, `condition`, `appearance_note`, `minimum_offer_price`, `on_hand_qty`, `reserved_qty`, `listing_enabled`, `product_status`, `created_at` | Seller-specific pricing, condition, inventory, and synchronised product status. |
| 6 | **Wishlist — D3** | `wishlist_id` **PK**, `user_id`, `product_id`, `note`, `created_at` | Saved listings with a unique user-product combination. |
| 7 | **Cart — D4** | `cart_id` **PK**, `user_id` | A buyer’s cart across sellers. |
| 8 | **CartItems — D4** | `cart_item_id` **PK**, `cart_id`, `product_id`, `quantity`, `item_status`, `line_revision` | Mutable cart lines and revision information. |
| 9 | **Offers — D4** | `offer_id` **PK**, `product_id`, `buyer_id`, `offer_price`, `offer_status`, `created_at`, `expires_at`, `decided_at` | Negotiation records and configuration-derived expiration deadlines. |
| 10 | **Orders — D5** | `order_id` **PK**, `buyer_id`, `seller_id`, `address_id`, `order_status`, `created_at`, `expires_at`, `cancellation_reason`, `recipient_name_snapshot`, `phone_snapshot`, `address_line_snapshot`, `city_snapshot`, `postcode_snapshot`, `state_snapshot`, `country_snapshot` | Single-seller order headers, payment deadlines, and immutable shipping snapshots. |
| 11 | **OrderItems — D5** | `order_item_id` **PK**, `order_id`, `product_id`, `quantity`, `unit_price_snapshot`, `product_title_snapshot`, `product_condition_snapshot`, `source_cart_line_revision` | Immutable purchased quantities, prices, and source cart revisions. |
| 12 | **OfferRedemptions — D5** | `order_item_id` **PK**, `offer_id` **PK** | Associates negotiated offers with purchased items. |
| 13 | **Payments — D5** | `payment_id` **PK**, `order_id`, `amount`, `payment_method`, `payment_status`, `paid_at`, `refund_status`, `refund_amount`, `refund_reason`, `refunded_at`, `transaction_ref` | Simulated payment and authorised refund records. |
| 14 | **Deliveries — D7** | `delivery_id` **PK**, `order_id`, `courier_name`, `tracking_number`, `delivery_status`, `shipped_at`, `delivered_at`, `next_auto_advance_at`, `in_transit_at`, `receipt_confirmed_at` | Delivery state, persisted cooldown deadline, milestone timestamps, and receipt acknowledgement. |
| 15 | **Reviews — D6** | `review_id` **PK**, `order_id`, `reviewer_id`, `rating`, `comment`, `created_at`, `removed_at` | Feedback by eligible buyers on completed orders. |
| 16 | **ReportsDisputes — D6** | `case_id` **PK**, `order_id`, `reporter_id`, `reported_user_id`, `product_id`, `case_type`, `description`, `case_status`, `resolved_by`, `resolution_note`, `evidence_url`, `created_at`, `resolved_at` | User reports, product reports, order disputes, and administrative resolutions. |
| 17 | **Notifications — D8** | `notification_id` **PK**, `recipient_id`, `event_key`, `message`, `created_at`, `read_at` | Recipient-specific notices and read acknowledgements. |
| 18 | **TrackingEvents — D7** | `event_id` **PK**, `delivery_id`, `event_type`, `event_time`, `source`, `remarks` | Append-only delivery history with `SELLER`, `SYSTEM`, or `BUYER` provenance. |
| 19 | **PlatformSettings — D9** | `setting_key` **PK**, `setting_value`, `value_type`, `description`, `updated_by`, `updated_at` | Validated dynamic settings, including business timeouts and cooldowns. |

## 7.3 Foreign-Key Mapping

| Table | Foreign-Key References |
|---|---|
| `Addresses` | `user_id → Users.user_id` |
| `ProductModels` | `category_id → Categories.category_id` |
| `Products` | `model_id → ProductModels.model_id`; `seller_id → Users.user_id` |
| `Wishlist` | `user_id → Users.user_id`; `product_id → Products.product_id` |
| `Cart` | `user_id → Users.user_id` |
| `CartItems` | `cart_id → Cart.cart_id`; `product_id → Products.product_id` |
| `Offers` | `product_id → Products.product_id`; `buyer_id → Users.user_id` |
| `Orders` | `buyer_id → Users.user_id`; `seller_id → Users.user_id`; `address_id → Addresses.address_id` |
| `OrderItems` | `order_id → Orders.order_id`; `product_id → Products.product_id` |
| `OfferRedemptions` | `order_item_id → OrderItems.order_item_id`; `offer_id → Offers.offer_id` |
| `Payments` | `order_id → Orders.order_id` |
| `Deliveries` | `order_id → Orders.order_id` |
| `Reviews` | `order_id → Orders.order_id`; `reviewer_id → Users.user_id` |
| `ReportsDisputes` | `order_id → Orders.order_id`; `reporter_id → Users.user_id`; `reported_user_id → Users.user_id`; `product_id → Products.product_id`; `resolved_by → Users.user_id` |
| `Notifications` | `recipient_id → Users.user_id` |
| `TrackingEvents` | `delivery_id → Deliveries.delivery_id` |
| `PlatformSettings` | `updated_by → Users.user_id` |

## 7.4 Required Integrity Constraints

The implementation must enforce:

- Unique account emails and category names.
- At most one default address per user.
- At most one active cart per buyer.
- Unique wishlist user-product combinations.
- Positive cart and purchased-item quantities.
- Valid monetary values and inventory bounds.
- One payment record and one delivery record per order under the report’s intended model.
- Composite SQL identity for `OfferRedemptions`, plus a unique constraint on offer_id: one lifetime redemption per offer. One offer per purchased line is an application invariant.
- Integer review ratings from 1 to 5.
- Valid roles, lifecycle states, case types, and tracking sources.
- Case-type-dependent required references.
- Authorised and correctly typed `PlatformSettings` updates.

The revised DBML declares primary/foreign keys, required nullability, uniqueness, status domains and row-local checks. `v1_Database_Integrity.sql` supplies the one-default-address partial unique index and the unique current cart-revision index. Cross-record ownership, eligibility, immutable snapshots and transaction boundaries remain application invariants. The full field-level dictionary is `latest_Data_Dictionary.md`; the revised report Section 2.3 documents domain and single-use policies. These specifications still require implementation migrations; this documentation update does not execute them.

---

# 8. ERD and Data Design

## 8.1 Relationship Structure

| Relationship | Intended Business Cardinality | Meaning |
|---|---|---|
| Users–Addresses | 1:N | A user may maintain multiple addresses. |
| Categories–ProductModels | 1:N | A category classifies multiple models. |
| ProductModels–Products | 1:N | Multiple seller listings may share one model. |
| Users–Products | 1:N | A seller may own multiple listings. |
| Users–Wishlist–Products | M:N through `Wishlist` | Users may save multiple products; products may be saved by multiple users. |
| Users–Cart | 1:0..1 | A buyer may have one active cart. |
| Cart–CartItems–Products | M:N through `CartItems` | Cart lines associate carts with selected products. |
| Users–Offers | 1:N | A buyer may submit multiple offers. |
| Products–Offers | 1:N | A listing may receive multiple offers. |
| Users–Orders | Two separate 1:N relationships | Each order references one buyer and one seller. |
| Addresses–Orders | 1:N | A reusable address may be referenced by multiple orders; each order preserves its own snapshot. |
| Orders–OrderItems | 1:N | A committed order contains purchased items. |
| Products–OrderItems | 1:N | A product may appear in multiple historical order items. |
| OrderItems–OfferRedemptions–Offers | Association with redemption restrictions | Records the accepted offer used for a purchased item. The composite key alone does not enforce single-use redemption; the revised DBML additionally makes offer_id unique. |
| Orders–Payments | 1:0..1 | A payment record belongs to one order. |
| Orders–Deliveries | 1:0..1 | A delivery record belongs to one order. |
| Deliveries–TrackingEvents | 1:N | A delivery accumulates milestone records. |
| Orders–Reviews | 1:N | Completed orders may receive eligible buyer reviews. |
| Users–Reviews | 1:N | A user may author multiple reviews. |
| Orders / Users / Products–ReportsDisputes | Conditional 1:N associations | Cases reference subjects according to case type. |
| Users–Notifications | 1:N | A user may receive multiple notices. |
| Users–PlatformSettings | 1:N | An administrator may be the recorded updater of multiple settings. |

The one-to-one upper limits for carts, payments and deliveries are declared through unique foreign keys in the revised DBML. OfferRedemptions restricts offer_id to one use; one offer per purchased line is an application invariant.

## 8.2 Third Normal Form

The design normalises its relational core using Third Normal Form principles. The retained status and reputation caches and other deliberate physical redundancies are documented exceptions; the entire physical schema is not claimed to be strictly 3NF. The formal report explains the normalisation rationale and contains the final dictionary. Core decompositions are:

1. Shared product descriptions belong to `ProductModels`.
2. Seller-specific pricing, condition, and stock belong to `Products`.
3. Reusable address information belongs to `Addresses`.
4. Orders and purchased items are separated into `Orders` and `OrderItems`.
5. Offers and their usage are separated into `Offers` and `OfferRedemptions`.
6. Delivery headers and milestone history are separated into `Deliveries` and `TrackingEvents`.
7. Configuration entries belong to `PlatformSettings`.

`CartItems` uses the surrogate key `cart_item_id`. `OfferRedemptions` uses the composite primary key `(order_item_id, offer_id)`.

Shipping and unit-price snapshots preserve historical transaction facts. They must remain unchanged when current addresses or listing prices change.

Reputation caches and persisted product status are controlled derived data and must remain synchronised with their authoritative source records.

## 8.3 Diagram Consistency

- ERD and persistent UML classes cover all 19 tables.
- DFDs use only the nine logical stores D1–D9.
- DFD process identities remain consistent with M1–M8.
- Cross-process data movement is represented through data stores.
- External entities do not directly access data stores.
- Activity diagrams may show sequential business actions without implying direct process-to-process DFD flows.
- `TrackingService` and other application services are internal components, not extra database tables or external actors.

---

# 9. Mock Data

## 9.1 Data Preparation

Use coherent synthetic records for the prototype. External datasets may supplement catalogue descriptions or images after suitability and reuse permission are checked.

| Data Group | Target Tables | Required Coverage |
|---|---|---|
| Accounts and addresses | `Users`, `Addresses` | Buyer, Seller, and Admin roles; active and restricted accounts; default and alternative addresses. |
| Catalogue and inventory | `Categories`, `ProductModels`, `Products` | Shared models, multiple sellers, available stock, partial reservation, full reservation, sold stock, and disabled listings. |
| Discovery and carts | `Wishlist`, `Cart`, `CartItems` | Wishlist notes, duplicate-prevention cases, multiple sellers, active lines, saved lines, and changed revisions. |
| Negotiation | `Offers` | Pending, accepted, rejected, expired, and withdrawn offers; below-minimum submissions for validation testing. |
| Orders and settlement | `Orders`, `OrderItems`, `OfferRedemptions`, `Payments` | Atomic checkout, immutable snapshots, simulated payment, cancellation, expiration, and authorised refunds. |
| Delivery | `Deliveries`, `TrackingEvents` | Shipment, configured cooldown waiting, automatic transit, buyer delivery, receipt confirmation, and eligible cancellation. |
| Feedback and cases | `Reviews`, `ReportsDisputes` | Completed-order reviews, reports, disputes, withdrawals, and administrative resolutions. |
| Notifications | `Notifications` | Recipient-specific offer, order, delivery, moderation, and case messages. |
| Configuration | `PlatformSettings` | Valid and invalid setting updates; different configured business timeout and cooldown values. |

## 9.2 Required Demonstration Scenarios

1. A direct-price purchase completes through M4 → M5 → M8 → M5.
2. An accepted offer determines the purchased price and creates an offer redemption record.
3. A multi-seller checkout creates separate seller orders within one atomic batch.
4. A stale cart revision causes rollback without partial reservations.
5. Concurrent requests cannot reserve more stock than is available.
6. An unpaid order expires according to `PlatformSettings` and releases stock once.
7. A payment attempted after its persisted deadline is rejected.
8. A successful payment preserves a subsequently changed cart line.
9. Delivery remains `SHIPPED` until its configured cooldown deadline.
10. Delivery and receipt require separate authorised buyer actions.
11. Repeated receipt confirmation preserves the original result.
12. Reviews become eligible only after M5 records completion.
13. An authorised refund is recorded by M5 after an M7 decision.
14. Restarted processing identifies overdue work from persisted timestamps.

---

# 10. Input Validation

| Module | Required Validation | Example Success Message | Example Error Message |
|---|---|---|---|
| **M1** | Validate unique email, credentials, account status, allowed role assignment, and address ownership. | “Registration successful.” | “Email already registered.” |
| **M1** | Block deactivation while active orders remain. | “Account deactivated successfully.” | “Deactivation blocked: User has active or in-delivery orders.” |
| **M2** | Validate seller ownership, model reference, prices, and stock bounds. | “Product listing created successfully.” | “Stock cannot be lower than reserved quantity.” |
| **M2** | Derive product status from inventory and eligibility. | “Product details updated successfully.” | “Product must be linked to a valid ProductModel.” |
| **M3** | Validate wishlist ownership and unique user-product combinations. | “Added to wishlist successfully.” | “This product is already in your wishlist.” |
| **M3** | Check listing eligibility for applicable discovery and wishlist actions. | “Wishlist note updated successfully.” | “Product is no longer available or enabled.” |
| **M4** | Validate cart ownership, quantities, item state, and current revision. | “Cart updated successfully.” | “Cart revision mismatch.” |
| **M4** | Validate minimum offer price, offer ownership, predecessor state, and configuration-derived deadline. | “Offer accepted successfully.” | “Your offer is below the seller’s minimum price.” |
| **M5** | Revalidate every seller group within atomic checkout. | “Order created successfully.” | “Checkout failed: Insufficient stock or stale checkout data.” |
| **M5** | Validate payment ownership, amount, pending state, and persisted deadline. | “Payment completed successfully.” | “Payment rejected: The order deadline has passed.” |
| **M5** | Restrict unpaid cancellation and prevent duplicate stock release. | “Order cancelled successfully.” | “Cannot cancel an already paid or completed order.” |
| **M5** | Require valid delivery and receipt evidence for completion. | “Order completed.” | “Order completion requires confirmed receipt.” |
| **M6** | Require completed orders, eligible buyers, and integer ratings from 1 to 5. | “Review submitted successfully.” | “You can only review completed orders.” |
| **M6** | Validate case type, subject references, ownership, and withdrawal eligibility. | “Report or dispute submitted successfully.” | “Invalid case reference or unauthorised action.” |
| **M7** | Require Admin access and validate moderation decisions. | “User status updated successfully.” | “Access denied: Administrator privileges required.” |
| **M7** | Validate category uniqueness and dependencies. | “Category deleted successfully.” | “Cannot delete a category referenced by product models.” |
| **M7** | Validate setting types, supported keys, and permitted value ranges. | “System settings saved successfully.” | “Invalid platform setting value.” |
| **M8** | Validate paid order, seller ownership, shipment details, and predecessor state. | “Shipment confirmed successfully.” | “Cannot ship an unpaid order.” |
| **M8** | Validate the persisted cooldown deadline and current delivery state. | “Delivery status advanced successfully.” | “Delivery cooldown has not elapsed.” |
| **M8** | Validate buyer ownership and separate delivery and receipt prerequisites. | “Receipt confirmed successfully.” | “Receipt confirmation rejected before delivery.” |
| **M8** | Restrict cancellation to an eligible pre-shipment state. | “Delivery cancelled successfully.” | “Cannot cancel a delivery after shipment.” |

Client validation improves usability. All authoritative validation is repeated in FastAPI and supported by database constraints and transactions.

---

# 11. System Design

## 11.1 Notification System

| Event | Recipient | Responsible Module |
|---|---|---|
| Buyer submits an eligible offer. | Seller | M4 |
| Seller accepts or rejects an offer. | Buyer | M4 |
| Offer expiration produces a relevant outcome. | Affected participant | M4 |
| Simulated payment succeeds. | Buyer and seller, as applicable | M5 |
| An order is cancelled or expires. | Affected participants | M5 |
| Seller marks a delivery shipped. | Buyer | M8 |
| Delivery advances to transit or is confirmed delivered. | Affected participants | M8 |
| Order completion is recorded. | Buyer and seller | M5 |
| A report or dispute is submitted. | Admin | M6 |
| A case is resolved. | Relevant case participants | M6, based on the persisted M7 decision |
| A moderation action is recorded. | Affected account or seller | M7 |
| An authorised refund is executed. | Relevant transaction participants | M5 |

Notifications are persisted in D8 and retrieved through recipient-authorised access. Repeated processing must not create duplicate notices for the same accepted event.

Product-status synchronisation updates D2 as part of inventory consistency; it is not itself a separate assessed notification feature.

## 11.2 Administrative Management

M7 provides:

1. Account suspension and restoration.
2. Listing moderation while preserving transaction references.
3. Category creation, editing, and deletion when unused.
4. User, inventory, transaction, payment, and delivery oversight.
5. Report and dispute investigation.
6. Recorded case resolutions and refund authorisations.
7. Operational statistics.
8. Validated `PlatformSettings` maintenance.

M7 records refund authorisation in case data. M5 validates the authorisation, executes the simulated refund, and records the financial outcome.

## 11.3 Security and Data Integrity

The system requires:

- Password hashing.
- Token-based authentication.
- Server-side role and ownership checks.
- Account-status enforcement.
- Structured request validation.
- Parameterised database access.
- Foreign-key, uniqueness, and check constraints.
- ACID transactions for related writes.
- Concurrency protection for inventory and lifecycle transitions.
- Immutable shipping and price snapshots.
- State machine validation.
- Idempotent processing of repeated requests.
- Append-only accepted delivery milestones.
- Recipient-specific notification access.
- Administrator-controlled timing configuration.

## 11.4 Transaction Boundaries

| Operation | Changes That Must Remain Consistent |
|---|---|
| Atomic checkout | Seller orders, purchased-item snapshots, offer redemption records, reservations, and derived product status. |
| Successful payment | Payment success, paid order state, physical-stock deduction, reservation clearance, product status, and revision-matching cart cleanup. |
| Unpaid cancellation or expiration | Cancellation state, reason, reservation release, and product status. |
| Delivery milestone | Delivery state, milestone timestamp, applicable advancement deadline, and tracking event. |
| Receipt confirmation | Original receipt timestamp and M5 order completion. |
| Authorised refund | Valid authorisation, payment and refund fields, and recorded outcome. |

## 11.5 Interface Design

Figma and Figma Make mockups cover all eight modules using one shared interface system.

| Workspace | Required Screens and States |
|---|---|
| **Buyer** | Product grid, search and filters, product details, wishlist, active and saved cart items, offer status, checkout summary, payment deadline, orders, tracking timeline, delivery confirmation, receipt acknowledgement, reviews, and cases. |
| **Seller** | Listing table, create/edit listing form, inventory state, incoming offers, paid orders, shipment registration, dispatch action, and delivery history. |
| **Admin** | User tables, listing moderation, categories, transaction filters, case details, refund authorisation, statistics, and configuration forms. |

Mockups include empty, loading, validation-error, restricted-action, expired, unavailable, and completed states.

The M8 interface must distinguish:

1. Seller shipment confirmation.
2. Waiting for the `PlatformSettings`-configured cooldown.
3. Automatic transition to `IN_TRANSIT`.
4. Buyer delivery confirmation.
5. Buyer receipt acknowledgement.
6. M5 order completion.

The interface displays configuration-derived deadlines and backend-determined action eligibility.

## 11.6 Acceptance Baseline

The project design is aligned when:

- Architecture terminology consistently uses **Android WebView Container architecture** and **Three-Tier Architecture**.
- Browser and Android access share one responsive frontend and one FastAPI backend.
- PostgreSQL remains the central source of truth within each environment.
- M1–M8 retain the responsibilities defined in this plan.
- Exactly four assessed unique features remain assigned to M2, M4, M5, and M8.
- All 19 tables map to the nine logical stores D1–D9.
- D5 includes `Orders`, `OrderItems`, `OfferRedemptions`, and `Payments`.
- Business timeouts and cooldowns derive from `PlatformSettings`.
- Persisted deadlines support authoritative validation and recovery.
- M8 preserves delivery and receipt evidence while M5 owns order completion.
- The complete transaction loop is **M4 (Checkout) → M5 (Payment) → M8 (Delivery) → M5 (Completion)**.

## Final dictionary alignment

### Physical implementation notes

The final dictionary contains 19 tables and 146 fields. Data Format is authoritative for identifiers: UID, ADD, CAT, MOD, PROD, WISH, CART, CTI, OFR, ORD, OIT, PAY, DLV, EVT, REV, CAS and NTF are followed by exactly four digits; revisions use CLR plus four digits. Field Size 8 is the maximum text capacity. Date / Time values use UTC, represented as YYYY-MM-DD HH:MM:SS. Decimal sizes specify precision and scale, not character counts; Boolean display size does not describe PostgreSQL storage bytes.

Declared DBML constraints define nullability, keys, uniqueness and row-local checks. Existing rules not superseded by the final dictionary are retained. Supplementary PostgreSQL indexes enforce one default address per user and unique current cart revisions. Cross-table ownership, eligible offer redemption, snapshot immutability, non-reuse of historical revisions, status transitions and inventory transactions remain application invariants.

The dictionary examples illustrate individual fields, not a transactionally consistent dataset. In particular, the password_hash example is not a usable password hash, and case-subject examples must not all be populated in a single case: exactly one subject is selected by case_type. The generated Malaysia fixture provides complete related records and deliberately unusable demo password hashes. Case states are OPEN, RESOLVED and WITHDRAWN; setting value types are INTEGER, DECIMAL and BOOLEAN.

## Existing UML reference notes

The existing UML reference notes below describe the preceding review of 19 persistent classes and 146 attributes. Diagram assets were not read or modified during filename cleanup. The approved editable sources are [UML Class.drawio](<diagrams/drawio/UML Class.drawio>) and [UML Class.drawio.xml](<diagrams/drawio/UML Class.drawio.xml>).

![UML Class Diagram](<diagrams/images/UML Class Diagram.jpg>)

Users represents accounts and participates in separate buyer, seller, reviewer and administrator associations. Categories classifies ProductModels, while Products stores seller-specific prices, condition and inventory. Wishlist, Cart, CartItems and Offers support discovery and negotiation. Orders contains OrderItems and preserves shipping snapshots; OrderItems preserves product title, condition, price and source cart revision. Payments records settlement, refunds and transaction references. Deliveries and TrackingEvents retain shipment milestones. Reviews, ReportsDisputes, Notifications and PlatformSettings record feedback, case handling, notices and configuration.

Text identifiers follow the dictionary-specific prefix and exactly four digits; varchar(8) is a maximum capacity, not a requirement to pad seven-character identifiers. CLR revisions are historical version tokens, not foreign keys. Text, Integer, Decimal, Boolean and Date / Time in the UML map to the PostgreSQL types and sizes in the dictionary and DBML.

**Constraint interpretation.** The supplied diagram shows Offers to OfferRedemptions as 0..*, but the final dictionary explicitly marks OfferRedemptions.offer_id unique. The executable database therefore permits 0..1 redemption per offer. The diagram's note that single-use limits are unspecified is superseded by this dictionary constraint. The composite primary key remains (order_item_id, offer_id); the dictionary does not declare order_item_id individually unique. The business rule of at most one accepted offer per purchased line remains an application invariant. The original approved diagram assets are retained without alteration.

Orders to OrderItems is 1..* in the business model; a foreign key alone cannot enforce the existence of a child, so checkout must create at least one item transactionally. Optional case-subject links remain conditional on case_type. Services coordinate these rules without adding database tables.


## Backend implementation status

The target architecture above is the implementation specification. The existing backend provides FastAPI configuration, health/readiness endpoints, PostgreSQL connection/session infrastructure, fresh-install schema generation and a validated 99-row demonstration fixture. Business authentication, ORM models, checkout services and scheduling workflows are not claimed to be implemented. The JSON fixture export is retained for regression checking; `supabase/scripts/malaysia_data.py` supplies the seed runner.
