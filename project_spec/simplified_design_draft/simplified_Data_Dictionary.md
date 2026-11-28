# Simplified Data Dictionary — design draft

19 tables; 112 fields. This draft is not the current deployed database. SQL types are authoritative; all field names use snake_case.
PK = primary key; FK = foreign key; UK = single-column unique key. Required means NOT NULL. Composite constraints are listed separately.

## Users

| Field | PostgreSQL type | Key | Required / default | Description | Example |
|---|---|---|---|---|---|
| user_id | varchar(8) | PK | Yes | Unique identifier for the user (PK). | UID1001 |
| name | varchar(120) | — | Yes | Account display name. | Jane |
| email | varchar(255) | UK | Yes | Trimmed, lowercased login email; unique. | jane@gmail.com |
| password_hash | varchar(255) | — | Yes | Password hash only; never a plaintext password. | [PBKDF2 hash] |
| role | varchar(20) | — | Yes | Access role: BUYER, SELLER, or ADMIN. | BUYER |
| account_status | varchar(50) | — | Yes; 'ACTIVE' | Account lifecycle state. | ACTIVE |


## Addresses

| Field | PostgreSQL type | Key | Required / default | Description | Example |
|---|---|---|---|---|---|
| address_id | varchar(8) | PK | Yes | Unique identifier of the address (PK). | ADD1001 |
| user_id | varchar(8) | FK → Users.user_id | Yes | References Users.user_id (FK). | UID1001 |
| recipient_name | varchar(120) | — | Yes | Recipient of the shipping address. | Jane |
| phone | varchar(30) | — | Yes | Contact number including prefix. | \+60123456789 |
| is_default | boolean | — | Yes; false | Default flag; at most one TRUE per user. | TRUE |
| full_address | text | — | Yes | Complete postal address, including street, city, postcode, state and country; one display/delivery value. | 12 Jalan Bukit Bintang, 52100 Kuala Lumpur, Wilayah Persekutuan, Malaysia |


## Categories

| Field | PostgreSQL type | Key | Required / default | Description | Example |
|---|---|---|---|---|---|
| category_id | varchar(8) | PK | Yes | Unique identifier of the category (PK). | CAT1001 |
| category_name | varchar(100) | UK | Yes | Unique category display name. | Cameras |


## ProductModels

| Field | PostgreSQL type | Key | Required / default | Description | Example |
|---|---|---|---|---|---|
| model_id | varchar(8) | PK | Yes | Unique identifier of the model (PK). | MOD1001 |
| category_id | varchar(8) | FK → Categories.category_id | Yes | References Categories.category_id (FK). | CAT1001 |
| model_name | varchar(150) | — | Yes | Shared catalogue model name. | Canon EOS 200D |
| brand | varchar(100) | — | No | Optional model brand. | Canon |
| model_description | text | — | No | Optional shared model description. | Entry-level DSLR, shared catalogue entry. |


## Products

| Field | PostgreSQL type | Key | Required / default | Description | Example |
|---|---|---|---|---|---|
| product_id | varchar(8) | PK | Yes | Unique identifier of the product (PK). | PROD1001 |
| model_id | varchar(8) | FK → ProductModels.model_id | Yes | References ProductModels.model_id (FK). | MOD1001 |
| seller_id | varchar(8) | FK → Users.user_id | Yes | References Users.user_id (FK). | UID1005 |
| price | decimal(10,2) | — | Yes | Current seller unit price; greater than zero. | 850.00 |
| condition | text | — | Yes | Item condition and optional appearance description; free text in the mini project. | Good; minor scratches on the back. |
| minimum_offer_price | decimal(10,2) | — | Yes | Minimum acceptable offer price. | 750.00 |
| on_hand_qty | integer | — | Yes | Physical quantity; non-negative. | 1 |
| reserved_qty | integer | — | Yes; 0 | Units reserved by pending orders. | 0 |
| listing_enabled | boolean | — | Yes; true | Whether the listing is active. | TRUE |


## Wishlist

| Field | PostgreSQL type | Key | Required / default | Description | Example |
|---|---|---|---|---|---|
| wishlist_id | varchar(8) | PK | Yes | Unique identifier of the wishlist (PK). | WISH1001 |
| user_id | varchar(8) | FK → Users.user_id | Yes | References Users.user_id (FK). | UID1001 |
| product_id | varchar(8) | FK → Products.product_id | Yes | References Products.product_id (FK). | PROD1001 |
| note | text | — | No | Optional buyer annotation. | Compare with other listings |

- UNIQUE: (user_id, product_id).

## Cart

| Field | PostgreSQL type | Key | Required / default | Description | Example |
|---|---|---|---|---|---|
| cart_id | varchar(8) | PK | Yes | Unique identifier of the cart (PK). | CART1001 |
| user_id | varchar(8) | FK → Users.user_id; UK | Yes | References Users.user_id (FK, Unique). | UID1001 |


## CartItems

| Field | PostgreSQL type | Key | Required / default | Description | Example |
|---|---|---|---|---|---|
| cart_item_id | varchar(8) | PK | Yes | Unique identifier of the cart item (PK). | CTI1001 |
| cart_id | varchar(8) | FK → Cart.cart_id | Yes | References Cart.cart_id (FK). | CART1001 |
| product_id | varchar(8) | FK → Products.product_id | Yes | References Products.product_id (FK). | PROD1001 |
| quantity | integer | — | Yes | Positive number of units. | 1 |
| item_status | varchar(50) | — | Yes; 'ACTIVE' | ACTIVE or SAVED_FOR_LATER. | ACTIVE |

- UNIQUE: (cart_id, product_id).

## Offers

| Field | PostgreSQL type | Key | Required / default | Description | Example |
|---|---|---|---|---|---|
| offer_id | varchar(8) | PK | Yes | Unique identifier of the offer (PK). | OFR1001 |
| product_id | varchar(8) | FK → Products.product_id | Yes | References Products.product_id (FK). | PROD1001 |
| buyer_id | varchar(8) | FK → Users.user_id | Yes | References Users.user_id (FK). | UID1001 |
| offer_price | decimal(10,2) | — | Yes | Proposed unit price. | 780.00 |
| offer_status | varchar(50) | — | Yes; 'PENDING' | Negotiation lifecycle status. | ACCEPTED |
| expires_at | timestamp | — | Yes | Deadline derived from settings. | 2026-11-03 08:00:00 |


## Orders

| Field | PostgreSQL type | Key | Required / default | Description | Example |
|---|---|---|---|---|---|
| order_id | varchar(8) | PK | Yes | Unique identifier of the order (PK). | ORD1001 |
| buyer_id | varchar(8) | FK → Users.user_id | Yes | References Users.user_id (FK). | UID1001 |
| seller_id | varchar(8) | FK → Users.user_id | Yes | References Users.user_id (FK). | UID1005 |
| address_id | varchar(8) | FK → Addresses.address_id | Yes | References Addresses.address_id (FK). | ADD1001 |
| order_status | varchar(50) | — | Yes; 'PENDING' | Order lifecycle state. | COMPLETED |
| created_at | timestamp | — | Yes | Order creation time. | 2026-10-02 09:00:00 |
| expires_at | timestamp | — | Yes | Persisted payment deadline. | 2026-10-02 09:30:00 |
| cancellation_reason | text | — | No | Reason required for CANCELLED orders. | NULL |
| shipping_address_snapshot | text | — | Yes | Immutable recipient name, phone and complete address captured at checkout. | Jane; +60123456789; 12 Jalan Bukit Bintang, 52100 Kuala Lumpur, Malaysia |


## OrderItems

| Field | PostgreSQL type | Key | Required / default | Description | Example |
|---|---|---|---|---|---|
| order_item_id | varchar(8) | PK | Yes | Unique identifier of the order item (PK). | OIT1001 |
| order_id | varchar(8) | FK → Orders.order_id | Yes | References Orders.order_id (FK). | ORD1001 |
| product_id | varchar(8) | FK → Products.product_id | Yes | References Products.product_id (FK). | PROD1001 |
| quantity | integer | — | Yes | Purchased unit quantity; greater than zero. | 1 |
| unit_price_snapshot | decimal(10,2) | — | Yes | Immutable agreed unit price at checkout. | 780.00 |
| product_title_snapshot | varchar(200) | — | Yes | Immutable product title snapshot. | Canon EOS 200D |
| product_condition_snapshot | text | — | Yes | Immutable condition description captured at checkout. | Good; minor scratches on the back. |

- UNIQUE: (order_id, product_id).

## OfferRedemptions

| Field | PostgreSQL type | Key | Required / default | Description | Example |
|---|---|---|---|---|---|
| order_item_id | varchar(8) | PK; FK → OrderItems.order_item_id | Yes | References OrderItems.order_item_id (PK, FK). | OIT1001 |
| offer_id | varchar(8) | PK; FK → Offers.offer_id; UK | Yes | References Offers.offer_id (PK, FK, Unique). | OFR1001 |

- PK: (order_item_id, offer_id).

## Payments

| Field | PostgreSQL type | Key | Required / default | Description | Example |
|---|---|---|---|---|---|
| payment_id | varchar(8) | PK | Yes | Unique identifier of the payment (PK). | PAY1001 |
| order_id | varchar(8) | FK → Orders.order_id; UK | Yes | References Orders.order_id (FK, Unique). | ORD1001 |
| amount | decimal(10,2) | — | Yes | Total paid amount in MYR; greater than zero. | 780.00 |
| payment_method | varchar(50) | — | Yes | Payment channel (e.g., FPX, E_WALLET, CARD). | FPX |
| payment_status | varchar(50) | — | Yes; 'PENDING' | PENDING, SUCCESS, FAILED or REFUNDED; REFUNDED means the approved refund was executed and may be partial. | SUCCESS |
| transaction_ref | varchar(100) | — | No | External or simulated gateway reference ID. | FPX20261002090512MY |
| paid_at | timestamp | — | No | Timestamp of successful payment; NULL if unpaid. | 2026-10-02 09:05:12 |
| refund_amount | decimal(10,2) | — | Yes; 0 | Actual executed refund amount, zero before execution; partial or full, at most amount. | 0.00 |
| refund_reason | text | — | No | Reason for refund; NULL if none. | NULL |


## Deliveries

| Field | PostgreSQL type | Key | Required / default | Description | Example |
|---|---|---|---|---|---|
| delivery_id | varchar(8) | PK | Yes | Unique identifier of the delivery (PK). | DLV1001 |
| order_id | varchar(8) | FK → Orders.order_id; UK | Yes | References Orders.order_id (FK, Unique). | ORD1001 |
| tracking_number | varchar(100) | — | Yes | Courier waybill / tracking code. | MY600123456789 |
| courier_name | varchar(100) | — | Yes | Logistics provider name. | J\&T Express |
| delivery_status | varchar(50) | — | Yes; 'PENDING' | Shipment lifecycle status. | DELIVERED |
| next_auto_advance_at | timestamp | — | No | Deadline for auto-advance to transit. | 2026-10-03 14:21:00 |
| receipt_confirmed_at | timestamp | — | No | Timestamp when buyer confirmed receipt. | 2026-10-05 12:00:00 |


## TrackingEvents

| Field | PostgreSQL type | Key | Required / default | Description | Example |
|---|---|---|---|---|---|
| event_id | varchar(8) | PK | Yes | Unique identifier of the tracking event (PK). | EVT1001 |
| delivery_id | varchar(8) | FK → Deliveries.delivery_id | Yes | References Deliveries.delivery_id (FK). | DLV1001 |
| event_type | varchar(50) | — | Yes | Milestone status code. | SHIPPED |
| event_time | timestamp | — | Yes | Timestamp of the tracking checkpoint. | 2026-10-03 14:20:00 |
| remarks | varchar(255) | — | No | Detailed courier checkpoint note. | Parcel picked up by courier. |

- UNIQUE: (delivery_id, event_type).

## Reviews

| Field | PostgreSQL type | Key | Required / default | Description | Example |
|---|---|---|---|---|---|
| review_id | varchar(8) | PK | Yes | Unique identifier of the review (PK). | REV1001 |
| order_id | varchar(8) | FK → Orders.order_id | Yes | References Orders.order_id (FK). | ORD1001 |
| reviewer_id | varchar(8) | FK → Users.user_id | Yes | References Users.user_id (FK). | UID1001 |
| rating | integer | — | Yes | Star rating score between 1 and 5\. | 5 |
| comment | text | — | No | Optional written feedback from buyer. | Camera works great, fast delivery in KL\! |
| created_at | timestamp | — | Yes | Review submission timestamp. | 2026-10-05 18:30:00 |

- UNIQUE: (order_id, reviewer_id).

## ReportsDisputes

| Field | PostgreSQL type | Key | Required / default | Description | Example |
|---|---|---|---|---|---|
| case_id | varchar(8) | PK | Yes | Unique identifier of the dispute case (PK). | CAS1001 |
| order_id | varchar(8) | FK → Orders.order_id | No | References Orders.order_id (FK). | ORD1001 |
| reporter_id | varchar(8) | FK → Users.user_id | Yes | References Users.user_id (FK). | UID1001 |
| reported_user_id | varchar(8) | FK → Users.user_id | No | References Users.user_id (FK). | UID1005 |
| product_id | varchar(8) | FK → Products.product_id | No | References Products.product_id (FK). | PROD1001 |
| case_type | varchar(50) | — | Yes | USER_REPORT, PRODUCT_REPORT, or ORDER_DISPUTE. | ORDER_DISPUTE |
| description | text | — | Yes | Detailed issue explanation by reporter. | Lens cap missing from parcel. |
| case_status | varchar(50) | — | Yes; 'OPEN' | Case lifecycle state (OPEN, RESOLVED, WITHDRAWN). | RESOLVED |
| resolved_by | varchar(8) | FK → Users.user_id | No | References Users.user_id for Admin (FK). | UID1002 |
| resolution_note | text | — | No | Admin decision summary; NULL while open. | Partial refund agreed by both parties. |
| evidence_url | varchar(255) | — | No | Optional uploaded proof image URL. | [https\://cdn.secondlife.my/evidence/001.jpg](https://cdn.secondlife.my/evidence/001.jpg) |
| created_at | timestamp | — | Yes | Case creation timestamp. | 2026-10-06 10:00:00 |
| resolved_at | timestamp | — | No | Case closure timestamp; NULL while open. | 2026-10-07 15:00:00 |


## Notifications

| Field | PostgreSQL type | Key | Required / default | Description | Example |
|---|---|---|---|---|---|
| notification_id | varchar(8) | PK | Yes | Unique identifier of the notification (PK). | NTF1001 |
| recipient_id | varchar(8) | FK → Users.user_id | Yes | References Users.user_id (FK). | UID1001 |
| message | varchar(255) | — | Yes | Notification body text. | Your order ORD1001 has been completed. |
| created_at | timestamp | — | Yes | Notification dispatch timestamp. | 2026-10-05 11:45:05 |
| is_read | boolean | — | Yes; false | Whether the recipient has read this notification. | FALSE |


## PlatformSettings

| Field | PostgreSQL type | Key | Required / default | Description | Example |
|---|---|---|---|---|---|
| setting_key | varchar(100) | PK | Yes | Unique configuration parameter name (PK). | payment_timeout_seconds |
| setting_value | varchar(255) | — | Yes | Serialized configuration value. | 1800 |
| description | varchar(255) | — | Yes | Purpose of the system configuration rule. | Payment deadline interval in seconds. |
| updated_by | varchar(8) | FK → Users.user_id | Yes | References Users.user_id for Admin (FK). | UID1002 |


## 3NF relational schema (draft)

Bold attributes form the primary key; * denotes a foreign key. This is the final relational listing, not a fabricated 1NF-to-2NF derivation.

Users (**user_id**, name, email, password_hash, role, account_status)

Addresses (**address_id**, user_id\*, recipient_name, phone, is_default, full_address)

Categories (**category_id**, category_name)

ProductModels (**model_id**, category_id\*, model_name, brand, model_description)

Products (**product_id**, model_id\*, seller_id\*, price, condition, minimum_offer_price, on_hand_qty, reserved_qty, listing_enabled)

Wishlist (**wishlist_id**, user_id\*, product_id\*, note)

Cart (**cart_id**, user_id\*)

CartItems (**cart_item_id**, cart_id\*, product_id\*, quantity, item_status)

Offers (**offer_id**, product_id\*, buyer_id\*, offer_price, offer_status, expires_at)

Orders (**order_id**, buyer_id\*, seller_id\*, address_id\*, order_status, created_at, expires_at, cancellation_reason, shipping_address_snapshot)

OrderItems (**order_item_id**, order_id\*, product_id\*, quantity, unit_price_snapshot, product_title_snapshot, product_condition_snapshot)

OfferRedemptions (**order_item_id**\*, **offer_id**\*)

Payments (**payment_id**, order_id\*, amount, payment_method, payment_status, transaction_ref, paid_at, refund_amount, refund_reason)

Deliveries (**delivery_id**, order_id\*, tracking_number, courier_name, delivery_status, next_auto_advance_at, receipt_confirmed_at)

TrackingEvents (**event_id**, delivery_id\*, event_type, event_time, remarks)

Reviews (**review_id**, order_id\*, reviewer_id\*, rating, comment, created_at)

ReportsDisputes (**case_id**, order_id\*, reporter_id\*, reported_user_id\*, product_id\*, case_type, description, case_status, resolved_by\*, resolution_note, evidence_url, created_at, resolved_at)

Notifications (**notification_id**, recipient_id\*, message, created_at, is_read)

PlatformSettings (**setting_key**, setting_value, description, updated_by\*)

Derived seller reputation and product status are calculated by the backend. Shipping snapshots are historical transaction facts. full_address is treated as one postal-display value; structured geographic filtering is out of scope. Fewer columns alone do not prove 3NF. Amount is retained as the payment fact; totals are calculated from order items at checkout and validated against it.
