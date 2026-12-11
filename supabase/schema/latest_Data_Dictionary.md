# Data Dictionary - 19 tables, 129 fields

Verified against the repository DBML, schema generator, migrations and backend behaviour on 2026-12-03. This documents the local implementation; it is not a live cloud database introspection.

The current baseline contains **19 tables, 129 fields and 29 foreign keys**. The two additions to the earlier 127-field baseline are `Users.region` and `Products.image_url`. Android WebView and notification styling do not add database fields.

Reading conventions: PK = primary key; FK = foreign key (also marked * on the field name). Descriptions state database nullability and declared defaults; no stated default means none is declared in DBML. Nullable does not mean the application permits omission in every workflow. `NULL` examples represent absence of a value, not the literal text "NULL".

Text maps to PostgreSQL `varchar(n)`, Integer to `integer`, Decimal to `decimal(p,s)`, Boolean to `boolean`, and Date / Time to `timestamp`. Text sizes are maximum characters; numeric precision/scale and date/boolean display widths are not storage byte counts. Application timestamps use UTC. Identifiers use the specified prefix plus exactly four digits; capacity 8 does not imply every identifier has eight characters.

| Table | Fields |
| --- | ---: |
| Users | 8 |
| Addresses | 6 |
| Categories | 2 |
| ProductModels | 6 |
| Products | 12 |
| Wishlist | 5 |
| Cart | 2 |
| CartItems | 6 |
| Offers | 8 |
| Orders | 10 |
| OrderItems | 8 |
| OfferRedemptions | 2 |
| Payments | 10 |
| Deliveries | 7 |
| TrackingEvents | 5 |
| Reviews | 7 |
| ReportsDisputes | 13 |
| Notifications | 6 |
| PlatformSettings | 6 |
| **Total** | **129** |


### **Users**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| user\_id | Text | UIDNNNN | 8 | NOT NULL. Unique identifier for the user (PK). | UID1001 |
| name | Text | \- | 120 | NOT NULL. Account display name. | Jane |
| region | Text | City, State | 120 | Nullable. Public seller location stored as City, State. The application requires both parts and a valid Malaysian state or federal territory on seller activation/profile save; legacy accounts and other roles may retain NULL. | Setapak, Kuala Lumpur |
| email | Text | xxx@xxx.xxx | 120 | NOT NULL. Trimmed, lowercased login email; unique. | jane@gmail.com |
| password\_encoded | Text | 24-36 characters; length divisible by 3; a-z, A-Z, 0-9, \$, \# | 36 | NOT NULL. Educational reversible password encoding by character substitution, not a cryptographic password hash. Each input character becomes one of three assigned three-character codes. | Q7\$x4An5ZQ7\$x4An5ZQ7\$x4A |
| role | Text | \- | 20 | NOT NULL. BUYER = buyer-only; SELLER = buyer and seller enabled; ADMIN = independent administrator. The signed session determines the active workspace. | BUYER |
| account\_status | Text | \- | 50 | NOT NULL. Database default: 'ACTIVE'. Allowed values: ACTIVE, SUSPENDED, DEACTIVATED. | ACTIVE |
| created\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | NOT NULL. Account creation time, stored in UTC. | 2026-10-01 00:00:00 |


### **Addresses**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| address\_id | Text | ADDNNNN | 8 | NOT NULL. Unique identifier of the address (PK). | ADD1001 |
| user\_id\* | Text | UIDNNNN | 8 | NOT NULL. References Users.user\_id (FK). | UID1001 |
| recipient\_name | Text | \- | 120 | NOT NULL. Recipient of the shipping address. | Jane |
| phone | Text | \- | 30 | NOT NULL. Contact number including prefix. | \+60123456789 |
| full\_address | Text | \- | 120 | NOT NULL. Complete shipping address, including locality, postcode, state and country, within the combined text limit. | 12, Jalan Bukit Bintang, 52100, Wilayah Persekutuan Kuala Lumpur, Malaysia |
| is\_default | Boolean | TRUE / FALSE | 5 | NOT NULL. Database default: false. Default flag; at most one TRUE per user. | TRUE |


### **Categories**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| category\_id | Text | CATNNNN | 8 | NOT NULL. Unique identifier of the category (PK). | CAT1001 |
| category\_name | Text | \- | 100 | NOT NULL. Unique category display name. | Cameras |


### **ProductModels**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| model\_id | Text | MODNNNN | 8 | NOT NULL. Unique identifier of the model (PK). | MOD1001 |
| category\_id\* | Text | CATNNNN | 8 | NOT NULL. References Categories.category\_id (FK). | CAT1001 |
| model\_name | Text | \- | 120 | NOT NULL. Shared catalogue model name. | Canon EOS 200D |
| brand | Text | \- | 100 | Nullable. Optional model brand. | Canon |
| model\_description | Text | \- | 120 | Nullable. Optional shared model description. | Entry-level DSLR, shared catalogue entry. |
| created\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | NOT NULL. Creation time, stored in UTC. | 2026-10-02 00:00:00 |


### **Products**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| product\_id | Text | PRODNNNN | 8 | NOT NULL. Unique identifier of the product (PK). | PROD1001 |
| model\_id\* | Text | MODNNNN | 8 | NOT NULL. References ProductModels.model\_id (FK). | MOD1001 |
| seller\_id\* | Text | UIDNNNN | 8 | NOT NULL. References Users.user\_id (FK). | UID1005 |
| price | Decimal | NNNNNNNN.NN | 10,2 | NOT NULL. Current seller unit price; greater than zero. | 850.00 |
| condition | Text | \- | 50 | NOT NULL. Required item condition description. | Good |
| appearance\_note | Text | \- | 120 | Nullable. Optional seller-specific appearance details. | Minor cosmetic marks |
| image\_url | Text | HTTPS URL | 120 | Nullable. Public HTTPS product photo URL; image bytes are stored in Supabase Storage. The application requires a photo on create/save; an existing photo may be retained on edit. New/replaced photos require a seller-bound upload receipt. DB checks HTTPS prefix and absence of whitespace; API validates the URL. | https://example.com/product.jpg |
| minimum\_offer\_price | Decimal | NNNNNNNN.NN | 10,2 | NOT NULL. Minimum acceptable offer price in MYR; zero or greater and no greater than price. | 750.00 |
| on\_hand\_qty | Integer | \- | 10 | NOT NULL. Physical quantity; non-negative. | 1 |
| reserved\_qty | Integer | \- | 10 | NOT NULL. Database default: 0. Units reserved by pending orders; zero or greater and no greater than on_hand_qty. | 0 |
| listing\_enabled | Boolean | TRUE / FALSE | 5 | NOT NULL. Database default: true. Whether the seller/admin permits listing visibility; availability also depends on stock and reservations. | TRUE |
| created\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | NOT NULL. Creation time, stored in UTC. | 2026-10-03 00:00:00 |


### **Wishlist**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| wishlist\_id | Text | WISHNNNN | 8 | NOT NULL. Unique identifier of the wishlist (PK). | WISH1001 |
| user\_id\* | Text | UIDNNNN | 8 | NOT NULL. References Users.user\_id (FK). | UID1001 |
| product\_id\* | Text | PRODNNNN | 8 | NOT NULL. References Products.product\_id (FK). | PROD1001 |
| note | Text | \- | 120 | Nullable. Optional buyer annotation. | Compare with other listings |
| created\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | NOT NULL. Creation time, stored in UTC. | 2026-11-02 07:00:00 |



### **Cart**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| cart\_id | Text | CARTNNNN | 8 | NOT NULL. Unique identifier of the cart (PK). | CART1001 |
| user\_id\* | Text | UIDNNNN | 8 | NOT NULL. References Users.user\_id (FK, Unique). | UID1001 |

### **CartItems**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| cart\_item\_id | Text | CTINNNN | 8 | NOT NULL. Unique identifier of the cart item (PK). | CTI1001 |
| cart\_id\* | Text | CARTNNNN | 8 | NOT NULL. References Cart.cart\_id (FK). | CART1001 |
| product\_id\* | Text | PRODNNNN | 8 | NOT NULL. References Products.product\_id (FK). | PROD1001 |
| quantity | Integer | \- | 10 | NOT NULL. Positive number of units. | 1 |
| item\_status | Text | \- | 50 | NOT NULL. Database default: 'ACTIVE'. Allowed values: ACTIVE, SAVED_FOR_LATER. | ACTIVE |
| line\_revision | Text | CLRNNNN | 8 | NOT NULL. Unique identifier for each retained cart-line change. | CLR1001 |


### **Offers**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| offer\_id | Text | OFRNNNN | 8 | NOT NULL. Unique identifier of the offer (PK). | OFR1001 |
| product\_id\* | Text | PRODNNNN | 8 | NOT NULL. References Products.product\_id (FK). | PROD1001 |
| buyer\_id\* | Text | UIDNNNN | 8 | NOT NULL. References Users.user\_id (FK). | UID1001 |
| offer\_price | Decimal | NNNNNNNN.NN | 10,2 | NOT NULL. Proposed unit price in MYR; greater than zero. The application checks the listing and offer eligibility. | 780.00 |
| offer\_status | Text | \- | 50 | NOT NULL. Database default: 'PENDING'. Allowed values: PENDING, ACCEPTED, REJECTED, EXPIRED, WITHDRAWN. | ACCEPTED |
| created\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | NOT NULL. Offer creation time. | 2026-11-02 08:00:00 |
| expires\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | NOT NULL. Persisted deadline calculated from platform settings; later than created_at. | 2026-11-03 08:00:00 |
| decided\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | Nullable. Decision time; NULL before decision. | 2026-11-02 08:15:00 |

### **Orders**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| order\_id | Text | ORDNNNN | 8 | NOT NULL. Unique identifier of the order (PK). | ORD1001 |
| buyer\_id\* | Text | UIDNNNN | 8 | NOT NULL. References Users.user\_id (FK). | UID1001 |
| seller\_id\* | Text | UIDNNNN | 8 | NOT NULL. References Users.user\_id (FK). | UID1005 |
| order\_status | Text | \- | 50 | NOT NULL. Database default: 'PENDING'. Allowed values: PENDING, PAID, COMPLETED, CANCELLED. | COMPLETED |
| created\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | NOT NULL. Order creation time. | 2026-10-02 09:00:00 |
| expires\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | NOT NULL. Persisted payment deadline; later than created_at. | 2026-10-02 09:30:00 |
| cancellation\_reason | Text | \- | 120 | Nullable. Reason required for CANCELLED orders. | NULL |
| recipient\_name\_snapshot | Text | \- | 120 | NOT NULL. Immutable recipient name. | Jane |
| phone\_snapshot | Text | \- | 100 | NOT NULL. Immutable phone number. | \+60123456789 |
| shipping\_address\_snapshot | Text | \- | 120 | NOT NULL. Immutable address information. | 12, Jalan Bukit Bintang, 55100, Wilayah Persekutuan Kuala Lumpur, Malaysia |


### **OrderItems**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| order\_item\_id | Text | OITNNNN | 8 | NOT NULL. Unique identifier of the order item (PK). | OIT1001 |
| order\_id\* | Text | ORDNNNN | 8 | NOT NULL. References Orders.order\_id (FK). | ORD1001 |
| product\_id\* | Text | PRODNNNN | 8 | NOT NULL. References Products.product\_id (FK). | PROD1001 |
| quantity | Integer | \- | 10 | NOT NULL. Purchased unit quantity; greater than zero. | 1 |
| unit\_price\_snapshot | Decimal | NNNNNNNN.NN | 10,2 | NOT NULL. Immutable agreed unit price at checkout. | 780.00 |
| product\_title\_snapshot | Text | \- | 120 | NOT NULL. Immutable product title snapshot. | Canon EOS 200D |
| product\_condition\_snapshot | Text | \- | 50 | NOT NULL. Immutable product condition snapshot. | Good |
| source\_cart\_line\_revision | Text | CLRNNNN | 8 | NOT NULL. Unique source cart-line revision used to create this order item. Each revision may be used by only one order item. | CLR1001 |


### **OfferRedemptions**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| order\_item\_id\* | Text | OITNNNN | 8 | NOT NULL. References OrderItems.order\_item\_id (FK). | OIT1001 |
| offer\_id\* | Text | OFRNNNN | 8 | NOT NULL. References Offers.offer\_id (PK, FK). | OFR1001 |


### **Payments**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| payment\_id | Text | PAYNNNN | 8 | NOT NULL. Unique identifier of the payment (PK). | PAY1001 |
| order\_id\* | Text | ORDNNNN | 8 | NOT NULL. References Orders.order\_id (FK, Unique). | ORD1001 |
| amount | Decimal | NNNNNNNN.NN | 10,2 | NOT NULL. Payment amount due in MYR; greater than zero. The application checks it against the sum of order-item quantities multiplied by snapshot unit prices. | 780.00 |
| payment\_method | Text | \- | 50 | NOT NULL. Payment channel label. Current checkout stores SIMULATED; legacy/sample records may contain other labels. No real payment gateway is integrated. | SIMULATED |
| payment\_status | Text | \- | 50 | NOT NULL. Database default: 'PENDING'. Allowed values: PENDING, SUCCESS, FAILED, REFUNDED. | SUCCESS |
| paid\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | Nullable. Timestamp of successful payment; NULL if unpaid. | 2026-10-02 09:05:12 |
| refund\_amount | Decimal | NNNNNNNN.NN | 10,2 | NOT NULL. Database default: 0. Refunded amount; 0 if none. | 0.00 |
| refund\_reason | Text | \- | 120 | Nullable. Reason for refund; NULL if none. | NULL |
| refunded\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | Nullable. Refund execution timestamp. | NULL |
| transaction\_ref | Text | \- | 100 | Nullable. Simulated transaction reference assigned after successful payment, using SIM: followed by payment_id. | SIM:PAY1001 |

### **Deliveries**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| delivery\_id | Text | DLVNNNN | 8 | NOT NULL. Unique identifier of the delivery (PK). | DLV1001 |
| order\_id\* | Text | ORDNNNN | 8 | NOT NULL. References Orders.order\_id (FK, Unique). | ORD1001 |
| courier\_name | Text | \- | 100 | NOT NULL. Logistics provider name. | J\&T Express |
| tracking\_number | Text | \- | 100 | NOT NULL. Courier waybill / tracking code. | MY600123456789 |
| delivery\_status | Text | \- | 50 | NOT NULL. Database default: 'PENDING'. Allowed values: PENDING, SHIPPED, IN_TRANSIT, DELIVERED, CANCELLED. | DELIVERED |
| next\_auto\_advance\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | Nullable. Persisted cooldown deadline for automatic SHIPPED to IN_TRANSIT advancement. Required by a DB check for SHIPPED, IN_TRANSIT and DELIVERED; retained after advancement. | 2026-10-03 14:21:00 |
| receipt\_confirmed\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | Nullable. Buyer receipt confirmation timestamp. DB permits a value only for DELIVERED; the application also completes the order. | 2026-10-05 12:00:00 |


### **TrackingEvents**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| event\_id | Text | EVTNNNN | 8 | NOT NULL. Unique identifier of the tracking event (PK). | EVT1001 |
| delivery\_id\* | Text | DLVNNNN | 8 | NOT NULL. References Deliveries.delivery\_id (FK). | DLV1001 |
| event\_type | Text | \- | 50 | NOT NULL. Allowed values: SHIPPED, IN_TRANSIT, DELIVERED, RECEIPT_CONFIRMED, CANCELLED. | SHIPPED |
| event\_time | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | NOT NULL. Timestamp of the tracking checkpoint. | 2026-10-03 14:20:00 |
| remarks | Text | \- | 120 | Nullable. Optional milestone note. Current backend stores the event type here; this is not a live courier tracking feed. | SHIPPED |


### **Reviews**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| review\_id | Text | REVNNNN | 8 | NOT NULL. Unique identifier of the review (PK). | REV1001 |
| order\_id\* | Text | ORDNNNN | 8 | NOT NULL. References Orders.order_id (FK, Unique, NOT NULL). At most one review record per order. | ORD1001 |
| reviewer\_id\* | Text | UIDNNNN | 8 | NOT NULL. References Users.user_id (FK); must equal the buyer_id of the referenced order. | UID1001 |
| rating | Integer | N | 1 | NOT NULL. Star rating score between 1 and 5\. | 5 |
| comment | Text | \- | 120 | Nullable. Optional written feedback from buyer. | Camera works great, fast delivery in KL\! |
| created\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | NOT NULL. Review submission timestamp. | 2026-10-05 18:30:00 |
| removed\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | Nullable. Soft removal timestamp; NULL if active. Editing or restoring updates the same review record. | NULL |


### **ReportsDisputes**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| case\_id | Text | CASNNNN | 8 | NOT NULL. Unique identifier of the dispute case (PK). | CAS1001 |
| order\_id\* | Text | ORDNNNN | 8 | Nullable. References Orders.order\_id (FK). | ORD1001 |
| reporter\_id\* | Text | UIDNNNN | 8 | NOT NULL. References Users.user\_id (FK). | UID1001 |
| reported\_user\_id\* | Text | UIDNNNN | 8 | Nullable. References Users.user\_id (FK). | NULL |
| product\_id\* | Text | PRODNNNN | 8 | Nullable. References Products.product\_id (FK). | NULL |
| case\_type | Text | \- | 50 | NOT NULL. Allowed values: USER_REPORT, PRODUCT_REPORT, ORDER_DISPUTE. | ORDER\_DISPUTE |
| description | Text | \- | 120 | NOT NULL. Detailed issue explanation by reporter. | Lens cap missing from parcel. |
| case\_status | Text | \- | 50 | NOT NULL. Database default: 'OPEN'. Allowed values: OPEN, RESOLVED, WITHDRAWN. | RESOLVED |
| resolved\_by\* | Text | UIDNNNN | 8 | Nullable. References Users.user\_id for Admin (FK). | UID1002 |
| resolution\_note | Text | Compact JSON text | 120 | Nullable. Admin resolution stored by the application as compact JSON with note and refund_amount, within 120 characters. Required by DB when RESOLVED; authorised refund execution is a separate action. | {"note":"Partial refund approved","refund_amount":"50.00"} |
| evidence\_url | Text | https\://... | 120 | Nullable. Optional evidence URL retained in the schema. Current case creation does not populate this field or provide evidence upload; product-photo upload is a separate feature. | NULL |
| created\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | NOT NULL. Case creation timestamp. | 2026-10-06 10:00:00 |
| resolved\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | Nullable. Admin resolution timestamp set by the application. Withdrawal currently leaves this NULL. | 2026-10-07 15:00:00 |


### **Notifications**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| notification\_id | Text | NTFNNNN | 8 | NOT NULL. Unique identifier of the notification (PK). | NTF1001 |
| recipient\_id\* | Text | UIDNNNN | 8 | NOT NULL. References Users.user\_id (FK). | UID1001 |
| event\_key | Text | \- | 100 | NOT NULL. Stable event identity. The recipient_id and event_key pair must not repeat. | ORDER\_COMPLETED:ORD1001 |
| message | Text | \- | 120 | NOT NULL. Notification body text. | Your order ORD1001 has been completed. |
| created\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | NOT NULL. Notification dispatch timestamp. | 2026-10-05 11:45:05 |
| read\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | Nullable. Read acknowledgement timestamp; NULL means unread. Mark read sets this timestamp. Card colour, alert badge and unread-first ordering are derived presentation rules, not additional fields. | NULL |


### **PlatformSettings**

| Field Name | Data Type | Data Format | Field Size | Description | Example |
| ----- | ----- | ----- | ----- | ----- | ----- |
| setting\_key | Text | \- | 100 | NOT NULL. Unique configuration parameter name (PK). | payment\_timeout\_seconds |
| setting\_value | Text | \- | 120 | NOT NULL. Serialized configuration value. | 1800 |
| value\_type | Text | \- | 50 | NOT NULL. Allowed values: INTEGER, DECIMAL, BOOLEAN. | INTEGER |
| description | Text | \- | 120 | NOT NULL. Purpose of the system configuration rule. | Payment deadline interval in seconds. |
| updated\_by\* | Text | UIDNNNN | 8 | NOT NULL. References Users.user\_id for Admin (FK). | UID1002 |
| updated\_at | Date / Time | YYYY-MM-DD HH:MM:SS | 19 | NOT NULL. Last modification timestamp. | 2026-10-01 08:00:00 |

## Integrity and application rules

### Declared database constraints

- Primary keys are identified in the field tables. `CartItems` and `OrderItems` use their own identifier primary keys; `OfferRedemptions.offer_id` is its primary key and a foreign key, limiting each offer to one redemption. These are not composite primary keys.
- Single-column uniqueness applies to `Users.email`, `Categories.category_name`, `Cart.user_id`, `OrderItems.source_cart_line_revision`, `Payments.order_id`, `Deliveries.order_id` and `Reviews.order_id`.
- Composite unique constraints apply to `Wishlist(user_id, product_id)`, `CartItems(cart_id, product_id)`, `OrderItems(order_id, product_id)`, `TrackingEvents(delivery_id, event_type)` and `Notifications(recipient_id, event_key)`.
- All 29 foreign keys declare ON DELETE RESTRICT and ON UPDATE NO ACTION. A reference alone does not validate the referenced user's role or business ownership.
- Product prices are positive; minimum offer price is between zero and price. Stock satisfies `0 <= reserved_qty <= on_hand_qty`. Offer prices, order-item quantities and snapshot unit prices are positive. Ratings range from 1 to 5.
- Offer and order deadlines must follow creation time. An order's buyer and seller must differ; CANCELLED orders require a cancellation reason.
- Payments require a positive amount and `0 <= refund_amount <= amount`. SUCCESS/REFUNDED require paid_at. REFUNDED requires a positive refund amount, refund reason and refunded_at; other payment states require zero refund amount and NULL refunded_at.
- A report/dispute has exactly one subject: reported_user_id for USER_REPORT, product_id for PRODUCT_REPORT, or order_id for ORDER_DISPUTE. The other two subject fields must be NULL. RESOLVED requires resolved_by and resolution_note.
- Delivery deadlines remain populated for SHIPPED, IN_TRANSIT and DELIVERED. receipt_confirmed_at may be populated only when DELIVERED. Required transition order is enforced by the application.

### Supplementary PostgreSQL indexes

The generated SQL additionally enforces at most one default address per user through a partial unique index and uniqueness of current `CartItems.line_revision` values. These supplement the DBML declarations.

### Application and presentation rules

- Seller location is collected as city/area and state, then stored in the single `Users.region` field as `City, State`. No separate city/state columns are introduced.
- Product photos are uploaded to Supabase Storage; `Products.image_url` stores the public URL only. Both publishing and saving require a photo, while editing may retain the existing photo. Historical NULL values remain permitted by the database. Upload receipts are not additional product columns.
- Inventory labels AVAILABLE, RESERVED, SOLD and UNAVAILABLE are derived from stock, reservations and listing_enabled; no product status column is added.
- Checkout snapshots remain historical values. Cross-table ownership, accepted-offer eligibility, revision reuse prevention, inventory transactions and valid status transitions are application rules, not guarantees supplied by foreign keys alone.
- Payment and refund processing is simulated. Seller shipment sets SHIPPED; the cooldown advances it to IN_TRANSIT. The buyer marks DELIVERED and subsequently confirms receipt, completing the order. There is no automatic courier integration or automatic DELIVERED transition.
- Notification read state is derived solely from `read_at`: NULL is unread; a timestamp is read. Unread cards appear first with a highlighted background and a red circular white-! badge; read cards appear light grey. Neither appearance nor placement requires a new database field.
- `ReportsDisputes.evidence_url` remains a nullable schema field; current case creation does not implement evidence upload. This must not be confused with implemented product-photo upload.
- Examples illustrate fields and are not a complete related dataset. Use `supabase/data_dictionary_samples.json` for the related fixture. Platform setting values remain text and are interpreted according to value_type; foreign keys and DB checks do not validate every setting's business range.

### Migration 007 — public discount and independent buyer offers

The baseline schema above is retained for seed/schema generator compatibility.
Migration `007_public_discount.sql` adds nullable `Products.original_price` (`decimal(10,2)`, NULL for no discount, otherwise >= `price`). `Products.price` is the actual public selling price used by checkout. `minimum_offer_price` is a legacy field, not a buyer-negotiation floor in the updated application. A new buyer offer must be positive, at least RM 0.01, and no greater than the current selling price; seller approval is still required. Existing orders retain their unit-price snapshots. With migration 006 and 007 applied, the runtime schema has 19 tables and 134 fields; the baseline remains 129 fields.

<!-- SL_DISCOUNT_ADMIN_DELIVERY_V1 -->
Admin may advance a paid simulated shipment one stage at a time (SHIPPED → IN_TRANSIT → DELIVERED). Tracking events record ADMIN SIMULATION; buyer receipt confirmation remains required for completion. No additional fields are introduced.
