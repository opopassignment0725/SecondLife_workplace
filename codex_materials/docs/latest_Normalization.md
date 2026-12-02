## 2.3.2 3rd Normal Form (3NF)

**1NF**

**Users_1NF**(<u>user_id</u>, name, region, email, password_encoded, role, account_status, created_at)

**Addresses_1NF**(<u>address_id</u>, user_id\*, recipient_name, phone, full_address, is_default)

**Categories_1NF**(<u>category_id</u>, category_name)

**ProductModels_1NF**(<u>model_id</u>, category_id\*, model_name, brand, model_description, created_at, category_name)

**ProductCatalogue_1NF**(<u>product_id</u>, model_id\*, seller_id\*, price, condition, appearance_note, image_url, minimum_offer_price, on_hand_qty, reserved_qty, listing_enabled, product_created_at, category_id\*, model_name, brand, model_description, model_created_at, category_name)

**Wishlist_1NF**(<u>wishlist_id</u>, user_id\*, product_id\*, note, created_at)

**Cart_1NF**(<u>cart_id</u>, user_id\*)

**CartItems_1NF**(<u>cart_item_id</u>, cart_id\*, product_id\*, quantity, item_status, line_revision)

**Offers_1NF**(<u>offer_id</u>, product_id\*, buyer_id\*, offer_price, offer_status, created_at, expires_at, decided_at)

**OrderTransactions_1NF**(<u>order_id</u>, <u>product_id</u>\*, order_item_id, buyer_id\*, order_seller_id\*, order_status, created_at, expires_at, cancellation_reason, recipient_name_snapshot, phone_snapshot, shipping_address_snapshot, quantity, unit_price_snapshot, product_title_snapshot, product_condition_snapshot, source_cart_line_revision)

**OfferRedemptions_1NF**(order_item_id\*, <u>offer_id</u>\*)

**Payments_1NF**(<u>payment_id</u>, order_id, amount, payment_method, payment_status, paid_at, refund_amount, refund_reason, refunded_at, transaction_ref)

**Deliveries_1NF**(<u>delivery_id</u>, order_id, courier_name, tracking_number, delivery_status, next_auto_advance_at, receipt_confirmed_at)

**TrackingEvents_1NF**(<u>event_id</u>, delivery_id\*, event_type, event_time, remarks)

**Reviews_1NF**(<u>review_id</u>, order_id, reviewer_id\*, rating, comment, created_at, removed_at)

**ReportsDisputes_1NF**(<u>case_id</u>, order_id, reporter_id\*, reported_user_id\*, product_id\*, case_type, description, case_status, resolved_by\*, resolution_note, evidence_url, created_at, resolved_at)

**Notifications_1NF**(<u>notification_id</u>, recipient_id\*, event_key, message, created_at, read_at)

**PlatformSettings_1NF**(<u>setting_key</u>, setting_value, value_type, description, updated_by\*, updated_at)

**2NF**

**Users_2NF**(<u>user_id</u>, name, region, email, password_encoded, role, account_status, created_at)

**Addresses_2NF**(<u>address_id</u>, user_id\*, recipient_name, phone, full_address, is_default)

**Categories_2NF**(<u>category_id</u>, category_name)

**ProductModels_2NF**(<u>model_id</u>, category_id\*, model_name, brand, model_description, created_at, category_name)

**ProductCatalogue_2NF**(<u>product_id</u>, model_id\*, seller_id\*, price, condition, appearance_note, image_url, minimum_offer_price, on_hand_qty, reserved_qty, listing_enabled, product_created_at, category_id\*, model_name, brand, model_description, model_created_at, category_name)

**Wishlist_2NF**(<u>wishlist_id</u>, user_id\*, product_id\*, note, created_at)

**Cart_2NF**(<u>cart_id</u>, user_id\*)

**CartItems_2NF**(<u>cart_item_id</u>, cart_id\*, product_id\*, quantity, item_status, line_revision)

**Offers_2NF**(<u>offer_id</u>, product_id\*, buyer_id\*, offer_price, offer_status, created_at, expires_at, decided_at)

**Orders_2NF**(<u>order_id</u>, buyer_id\*, seller_id\*, order_status, created_at, expires_at, cancellation_reason, recipient_name_snapshot, phone_snapshot, shipping_address_snapshot)

**OrderItems_2NF**(<u>order_item_id</u>, order_id\*, product_id\*, quantity, unit_price_snapshot, product_title_snapshot, product_condition_snapshot, source_cart_line_revision)

**OfferRedemptions_2NF**(order_item_id\*, <u>offer_id</u>\*)

**Payments_2NF**(<u>payment_id</u>, order_id\*, amount, payment_method, payment_status, paid_at, refund_amount, refund_reason, refunded_at, transaction_ref)

**Deliveries_2NF**(<u>delivery_id</u>, order_id\*, courier_name, tracking_number, delivery_status, next_auto_advance_at, receipt_confirmed_at)

**TrackingEvents_2NF**(<u>event_id</u>, delivery_id\*, event_type, event_time, remarks)

**Reviews_2NF**(<u>review_id</u>, order_id\*, reviewer_id\*, rating, comment, created_at, removed_at)

**ReportsDisputes_2NF**(<u>case_id</u>, order_id\*, reporter_id\*, reported_user_id\*, product_id\*, case_type, description, case_status, resolved_by\*, resolution_note, evidence_url, created_at, resolved_at)

**Notifications_2NF**(<u>notification_id</u>, recipient_id\*, event_key, message, created_at, read_at)

**PlatformSettings_2NF**(<u>setting_key</u>, setting_value, value_type, description, updated_by\*, updated_at)

**3NF**

**Users**(<u>user_id</u>, name, region, email, password_encoded, role, account_status, created_at)

**Addresses**(<u>address_id</u>, user_id\*, recipient_name, phone, full_address, is_default)

**Categories**(<u>category_id</u>, category_name)

**ProductModels**(<u>model_id</u>, category_id\*, model_name, brand, model_description, created_at)

**Products**(<u>product_id</u>, model_id\*, seller_id\*, price, condition, appearance_note, image_url, minimum_offer_price, on_hand_qty, reserved_qty, listing_enabled, created_at)

**Wishlist**(<u>wishlist_id</u>, user_id\*, product_id\*, note, created_at)

**Cart**(<u>cart_id</u>, user_id\*)

**CartItems**(<u>cart_item_id</u>, cart_id\*, product_id\*, quantity, item_status, line_revision)

**Offers**(<u>offer_id</u>, product_id\*, buyer_id\*, offer_price, offer_status, created_at, expires_at, decided_at)

**Orders**(<u>order_id</u>, buyer_id\*, seller_id\*, order_status, created_at, expires_at, cancellation_reason, recipient_name_snapshot, phone_snapshot, shipping_address_snapshot)

**OrderItems**(<u>order_item_id</u>, order_id\*, product_id\*, quantity, unit_price_snapshot, product_title_snapshot, product_condition_snapshot, source_cart_line_revision)

**OfferRedemptions**(order_item_id\*, <u>offer_id</u>\*)

**Payments**(<u>payment_id</u>, order_id\*, amount, payment_method, payment_status, paid_at, refund_amount, refund_reason, refunded_at, transaction_ref)

**Deliveries**(<u>delivery_id</u>, order_id\*, courier_name, tracking_number, delivery_status, next_auto_advance_at, receipt_confirmed_at)

**TrackingEvents**(<u>event_id</u>, delivery_id\*, event_type, event_time, remarks)

**Reviews**(<u>review_id</u>, order_id\*, reviewer_id\*, rating, comment, created_at, removed_at)

**ReportsDisputes**(<u>case_id</u>, order_id\*, reporter_id\*, reported_user_id\*, product_id\*, case_type, description, case_status, resolved_by\*, resolution_note, evidence_url, created_at, resolved_at)

**Notifications**(<u>notification_id</u>, recipient_id\*, event_key, message, created_at, read_at)

**PlatformSettings**(<u>setting_key</u>, setting_value, value_type, description, updated_by\*, updated_at)


### Functional dependencies and constraints

PKs are underlined; FK columns carry a literal trailing asterisk. UNIQUE constraints are stated in prose rather than using extra DBDL symbols.

**1NF to 2NF.** OrderTransactions uses (order_id, product_id) as its composite business key. order_item_id and the unique source revision are alternative line identifiers. order_id determines buyer_id, order_seller_id, order_status, created_at, expires_at, cancellation_reason and the recipient/phone/address snapshots. These order-header facts depend on part of the composite key. Split them into Orders and keep line facts in OrderItems; rename order_seller_id to seller_id. The shared order_id is Orders' key, making this split lossless for the original line records. The surrogate identifier does not remove partial dependencies relative to the other candidate key.

Before this split, order_id in Payments, Deliveries, Reviews and ReportsDisputes identifies an order group but cannot reference a unique Orders row; it is therefore not marked FK at 1NF. OfferRedemptions_1NF.order_item_id references the unique alternative identifier in OrderTransactions_1NF.

**2NF to 3NF.** ProductCatalogue contains product_id → model_id → category_id, model_name, brand, model_description, model_created_at, and category_id → category_name. Keep listing facts in Products, model facts in ProductModels, and the category label in Categories. Remove category_name from ProductModels. product_created_at becomes Products.created_at; model_created_at identifies ProductModels.created_at. The joins on the master keys model_id and category_id are lossless for the stated dependencies.

The independent model and category source relations preserve models without listings and categories without models. Overlapping projections use the same master tables, not additional tables. Other business relations remain explicitly present in every stage; they need not be artificially denormalized to demonstrate the order split.

**Key and workflow rules.**

- OrderItems has UNIQUE(order_id, product_id) and NOT NULL UNIQUE(source_cart_line_revision). Each source revision creates at most one order item. Duplicate submission returns the existing result. Editing a cart line creates a new revision; a cancelled checkout requires a fresh revision before creating a new order item.
- Reviews.order_id is NOT NULL and UNIQUE. Only the order's buyer may review it: reviewer_id must equal Orders.buyer_id. Editing and restoring update the same row, including after soft removal; they never create a second review for that order. Completion is required before review submission.
- OfferRedemptions.offer_id is the sole PK and an FK; order_item_id is an FK. A redeemed offer must match the order item's product and the order's buyer and must have been accepted before checkout.
- Cart.user_id, Payments.order_id and Deliveries.order_id are unique. Users.email and Categories.category_name are unique.
- Business uniqueness also applies to Wishlist(user_id, product_id), CartItems(cart_id, product_id), Notifications(recipient_id, event_key) and TrackingEvents(delivery_id, event_type). Required candidate keys are NOT NULL.
- Category information is retrieved through the model's category_id; no separate item-type field is maintained.
- Orders stores immutable shipping snapshots without an address_id. Checkout validates the selected address before copying its text.
- ReportsDisputes selects exactly one subject: order_id for ORDER_DISPUTE, product_id for PRODUCT_REPORT, or reported_user_id for USER_REPORT. Other subject references are NULL.
- PK, FK, UNIQUE and NOT NULL belong in database constraints. Buyer ownership, offer eligibility, retry handling, state transitions and cross-table checks require application/transaction enforcement.
- The source revision is a candidate key of OrderItems and order_id is a candidate key of Reviews; their determination of other attributes does not violate 3NF. Orders no longer has the address-owner transitive dependency. OfferRedemptions uses the minimal offer_id PK.
- Snapshots are purchase-time facts, not copies that should track current account or catalogue values. Address merging and text length limits are design choices, not normalization decompositions.
- The password field retains the agreed reversible simulated-encoding scheme; it is not a cryptographic password hash.

| Stage | Relations | Attribute occurrences |
|---|---:|---:|
| 1NF | 18 | 133 |
| 2NF | 19 | 134 |
| 3NF / Data Dictionary | 19 | 129 |

Counts include repeated linking keys. These are documentation requirements; this revision does not migrate the physical database, diagrams or running application.



Experimental extension: Users.region (Text, 120) is a public seller state/city, functionally dependent only on user_id. The schema now has 19 tables and 129 fields. Seller registration/profile updates require region; legacy rows may be NULL.
