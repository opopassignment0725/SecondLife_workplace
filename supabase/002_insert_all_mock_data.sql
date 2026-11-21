-- Fictional historical Malaysia fixture; not live accounts or payment transactions.
-- Duplicate keys fail intentionally; the entire seed transaction rolls back.
BEGIN;
SET LOCAL search_path TO public;
SET LOCAL standard_conforming_strings TO on;
-- 01. Users: 7 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.Users (user_id, name, email, password_hash, role, account_status, created_at, reputation_score, review_count, is_trusted_seller) VALUES
('UID1001', 'Nurul Aisyah', 'nurul@example.test', '$2b$12$DEMO_HASH_1', 'BUYER', 'ACTIVE', '2026-10-01 00:00:00', NULL, 0, FALSE),
('UID1002', 'Ahmad Faiz', 'ahmad@example.test', '$2b$12$DEMO_HASH_2', 'BUYER', 'ACTIVE', '2026-10-01 00:00:00', NULL, 0, FALSE),
('UID1003', 'Lim Wei Sheng', 'weisheng@example.test', '$2b$12$DEMO_HASH_3', 'BUYER', 'ACTIVE', '2026-10-01 00:00:00', NULL, 0, FALSE),
('UID1004', 'Priya Nair', 'priya@example.test', '$2b$12$DEMO_HASH_4', 'BUYER', 'ACTIVE', '2026-10-01 00:00:00', NULL, 0, FALSE),
('UID1005', 'Tan Mei Ling', 'meiling@example.test', '$2b$12$DEMO_HASH_5', 'SELLER', 'ACTIVE', '2026-10-01 00:00:00', 4.50, 2, FALSE),
('UID1006', 'Siti Aminah', 'siti@example.test', '$2b$12$DEMO_HASH_6', 'ADMIN', 'ACTIVE', '2026-10-01 00:00:00', NULL, 0, FALSE),
('UID1007', 'Hafiz Rahman', 'hafiz@example.test', '$2b$12$DEMO_HASH_7', 'BUYER', 'ACTIVE', '2026-10-01 00:00:00', NULL, 0, FALSE);

-- 02. Addresses: 6 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.Addresses (address_id, user_id, recipient_name, phone, address_line, city, postcode, state, country, is_default) VALUES
('ADD1001', 'UID1001', 'Nurul Aisyah', '+60123456789', '12 Jalan Bukit Bintang', 'Kuala Lumpur', '55100', 'Wilayah Persekutuan', 'Malaysia', TRUE),
('ADD1002', 'UID1002', 'Ahmad Faiz', '+60198765432', '45 Jalan Ampang', 'Kuala Lumpur', '50450', 'Wilayah Persekutuan', 'Malaysia', TRUE),
('ADD1003', 'UID1003', 'Lim Wei Sheng', '+60112223344', '8 Jalan Gurney', 'George Town', '10250', 'Pulau Pinang', 'Malaysia', TRUE),
('ADD1004', 'UID1004', 'Priya Nair', '+60175556677', '22 Jalan SS2/24', 'Petaling Jaya', '47300', 'Selangor', 'Malaysia', TRUE),
('ADD1005', 'UID1005', 'Tan Mei Ling', '+60163334455', '3 Jalan Taman Melati', 'Kuala Lumpur', '53100', 'Wilayah Persekutuan', 'Malaysia', TRUE),
('ADD1007', 'UID1007', 'Hafiz Rahman', '+60185554433', '7 Jalan Tun Razak', 'Kuala Lumpur', '50400', 'Wilayah Persekutuan', 'Malaysia', TRUE);

-- 03. Categories: 5 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.Categories (category_id, category_name) VALUES
('CAT1001', 'Cameras'),
('CAT1002', 'Audio'),
('CAT1003', 'Computers'),
('CAT1004', 'Books'),
('CAT1005', 'Home & Living');

-- 04. ProductModels: 5 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.ProductModels (model_id, category_id, model_name, brand, item_type, model_description, created_at) VALUES
('MOD1001', 'CAT1001', 'Canon EOS 200D', 'Canon', 'Cameras', 'Entry-level DSLR, shared catalogue entry.', '2026-10-02 00:00:00'),
('MOD1002', 'CAT1002', 'Sony WH-1000XM4', 'Sony', 'Audio', 'Wireless noise-cancelling headphones.', '2026-10-02 00:00:00'),
('MOD1003', 'CAT1003', 'MacBook Air M1', 'Apple', 'Computers', '13-inch laptop, 8GB RAM, 256GB SSD.', '2026-10-02 00:00:00'),
('MOD1004', 'CAT1004', 'Clean Code', NULL, 'Books', 'Software engineering textbook.', '2026-10-02 00:00:00'),
('MOD1005', 'CAT1005', 'IKEA Table Lamp', 'IKEA', 'Home & Living', 'Adjustable desk lamp.', '2026-10-02 00:00:00');

-- 05. Products: 5 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.Products (product_id, model_id, seller_id, price, condition, appearance_note, minimum_offer_price, on_hand_qty, reserved_qty, listing_enabled, product_status, created_at) VALUES
('PROD1001', 'MOD1001', 'UID1005', 850.00, 'Good', 'Minor cosmetic marks', 750.00, 1, 0, TRUE, 'AVAILABLE', '2026-10-03 00:00:00'),
('PROD1002', 'MOD1002', 'UID1005', 320.00, 'Like New', 'No visible wear', 280.00, 1, 0, TRUE, 'AVAILABLE', '2026-10-03 00:00:00'),
('PROD1003', 'MOD1003', 'UID1005', 2200.00, 'Good', 'Light scratches on lid', 1900.00, 1, 0, TRUE, 'AVAILABLE', '2026-10-03 00:00:00'),
('PROD1004', 'MOD1004', 'UID1005', 45.00, 'Good', NULL, 35.00, 0, 0, TRUE, 'SOLD', '2026-10-03 00:00:00'),
('PROD1005', 'MOD1005', 'UID1005', 60.00, 'Fair', 'Small dent on base', 40.00, 1, 0, FALSE, 'UNAVAILABLE', '2026-10-03 00:00:00');

-- 06. Wishlist: 5 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.Wishlist (wishlist_id, user_id, product_id, note, created_at) VALUES
('WISH1001', 'UID1001', 'PROD1001', 'Want to compare with other listings', '2026-11-02 07:00:00'),
('WISH1002', 'UID1002', 'PROD1002', 'Waiting for offer to be accepted', '2026-11-03 07:00:00'),
('WISH1003', 'UID1003', 'PROD1003', 'Checking if price can be negotiated', '2026-11-04 07:00:00'),
('WISH1004', 'UID1004', 'PROD1004', NULL, '2026-11-05 07:00:00'),
('WISH1005', 'UID1001', 'PROD1005', 'For home office setup', '2026-11-06 07:00:00');

-- 07. Cart: 5 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.Cart (cart_id, user_id) VALUES
('CART1001', 'UID1001'),
('CART1002', 'UID1002'),
('CART1003', 'UID1003'),
('CART1004', 'UID1004'),
('CART1005', 'UID1007');

-- 08. CartItems: 5 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.CartItems (cart_item_id, cart_id, product_id, quantity, item_status, line_revision) VALUES
('CTI1001', 'CART1001', 'PROD1001', 1, 'ACTIVE', 'CLR1001'),
('CTI1002', 'CART1002', 'PROD1002', 1, 'SAVED_FOR_LATER', 'CLR1002'),
('CTI1003', 'CART1003', 'PROD1003', 1, 'ACTIVE', 'CLR1003'),
('CTI1004', 'CART1004', 'PROD1004', 1, 'SAVED_FOR_LATER', 'CLR1004'),
('CTI1005', 'CART1005', 'PROD1005', 1, 'SAVED_FOR_LATER', 'CLR1005');

-- 09. Offers: 5 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.Offers (offer_id, product_id, buyer_id, offer_price, offer_status, created_at, expires_at, decided_at) VALUES
('OFR1001', 'PROD1001', 'UID1001', 780.00, 'ACCEPTED', '2026-11-02 08:00:00', '2026-11-03 08:00:00', '2026-11-02 08:15:00'),
('OFR1002', 'PROD1002', 'UID1002', 290.00, 'REJECTED', '2026-11-03 08:00:00', '2026-11-04 08:00:00', '2026-11-03 09:00:00'),
('OFR1003', 'PROD1003', 'UID1003', 2000.00, 'EXPIRED', '2026-11-04 08:00:00', '2026-11-05 08:00:00', NULL),
('OFR1004', 'PROD1004', 'UID1004', 38.00, 'WITHDRAWN', '2026-11-05 08:00:00', '2026-11-06 08:00:00', NULL),
('OFR1005', 'PROD1005', 'UID1001', 50.00, 'EXPIRED', '2026-11-06 08:00:00', '2026-11-07 08:00:00', NULL);

-- 10. Orders: 5 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.Orders (order_id, buyer_id, seller_id, address_id, order_status, created_at, expires_at, cancellation_reason, recipient_name_snapshot, phone_snapshot, address_line_snapshot, city_snapshot, postcode_snapshot, state_snapshot, country_snapshot) VALUES
('ORD1001', 'UID1001', 'UID1005', 'ADD1001', 'COMPLETED', '2026-11-02 09:00:00', '2026-11-02 09:30:00', NULL, 'Nurul Aisyah', '+60123456789', '12 Jalan Bukit Bintang', 'Kuala Lumpur', '55100', 'Wilayah Persekutuan', 'Malaysia'),
('ORD1002', 'UID1002', 'UID1005', 'ADD1002', 'COMPLETED', '2026-11-03 09:00:00', '2026-11-03 09:30:00', NULL, 'Ahmad Faiz', '+60198765432', '45 Jalan Ampang', 'Kuala Lumpur', '50450', 'Wilayah Persekutuan', 'Malaysia'),
('ORD1003', 'UID1003', 'UID1005', 'ADD1003', 'CANCELLED', '2026-11-04 09:00:00', '2026-11-04 09:30:00', 'Payment timeout', 'Lim Wei Sheng', '+60112223344', '8 Jalan Gurney', 'George Town', '10250', 'Pulau Pinang', 'Malaysia'),
('ORD1004', 'UID1004', 'UID1005', 'ADD1004', 'COMPLETED', '2026-11-05 09:00:00', '2026-11-05 09:30:00', NULL, 'Priya Nair', '+60175556677', '22 Jalan SS2/24', 'Petaling Jaya', '47300', 'Selangor', 'Malaysia'),
('ORD1005', 'UID1001', 'UID1005', 'ADD1001', 'CANCELLED', '2026-11-06 09:00:00', '2026-11-06 09:30:00', 'Payment timeout', 'Nurul Aisyah', '+60123456789', '12 Jalan Bukit Bintang', 'Kuala Lumpur', '55100', 'Wilayah Persekutuan', 'Malaysia');

-- 11. OrderItems: 5 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.OrderItems (order_item_id, order_id, product_id, quantity, unit_price_snapshot, product_title_snapshot, product_condition_snapshot, source_cart_line_revision) VALUES
('OIT1001', 'ORD1001', 'PROD1001', 1, 780.00, 'Canon EOS 200D', 'Good', 'CLR1011'),
('OIT1002', 'ORD1002', 'PROD1002', 1, 320.00, 'Sony WH-1000XM4', 'Like New', 'CLR1012'),
('OIT1003', 'ORD1003', 'PROD1003', 1, 2200.00, 'MacBook Air M1', 'Good', 'CLR1013'),
('OIT1004', 'ORD1004', 'PROD1004', 1, 45.00, 'Clean Code', 'Good', 'CLR1014'),
('OIT1005', 'ORD1005', 'PROD1003', 1, 2200.00, 'MacBook Air M1', 'Good', 'CLR1015');

-- 12. OfferRedemptions: 1 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.OfferRedemptions (order_item_id, offer_id) VALUES
('OIT1001', 'OFR1001');

-- 13. Payments: 5 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.Payments (payment_id, order_id, amount, payment_method, payment_status, paid_at, refund_status, refund_amount, refund_reason, refunded_at, transaction_ref) VALUES
('PAY1001', 'ORD1001', 780.00, 'FPX', 'SUCCESS', '2026-11-02 09:10:00', 'NONE', 0.00, NULL, NULL, 'SIM-PAY1001'),
('PAY1002', 'ORD1002', 320.00, 'FPX', 'SUCCESS', '2026-11-03 09:10:00', 'NONE', 0.00, NULL, NULL, 'SIM-PAY1002'),
('PAY1003', 'ORD1003', 2200.00, 'FPX', 'FAILED', NULL, 'NONE', 0.00, NULL, NULL, NULL),
('PAY1004', 'ORD1004', 45.00, 'FPX', 'SUCCESS', '2026-11-05 09:10:00', 'NONE', 0.00, NULL, NULL, 'SIM-PAY1004'),
('PAY1005', 'ORD1005', 2200.00, 'FPX', 'FAILED', NULL, 'NONE', 0.00, NULL, NULL, NULL);

-- 14. Deliveries: 3 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.Deliveries (delivery_id, order_id, courier_name, tracking_number, delivery_status, shipped_at, delivered_at, next_auto_advance_at, in_transit_at, receipt_confirmed_at) VALUES
('DLV1001', 'ORD1001', 'Pos Malaysia', 'MY-POS-0001', 'DELIVERED', '2026-11-02 10:00:00', '2026-11-02 11:00:00', '2026-11-02 10:01:00', '2026-11-02 10:01:00', '2026-11-02 11:05:00'),
('DLV1002', 'ORD1002', 'J&T Express', 'MY-JT-0002', 'DELIVERED', '2026-11-03 10:00:00', '2026-11-03 11:00:00', '2026-11-03 10:01:00', '2026-11-03 10:01:00', '2026-11-03 11:05:00'),
('DLV1004', 'ORD1004', 'Ninja Van', 'MY-NINJA-0004', 'DELIVERED', '2026-11-05 10:00:00', '2026-11-05 11:00:00', '2026-11-05 10:01:00', '2026-11-05 10:01:00', '2026-11-05 11:05:00');

-- 15. TrackingEvents: 12 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.TrackingEvents (event_id, delivery_id, event_type, event_time, source, remarks) VALUES
('EVT1001', 'DLV1001', 'SHIPPED', '2026-11-02 10:00:00', 'SELLER', 'Demonstration milestone: SHIPPED'),
('EVT1002', 'DLV1001', 'IN_TRANSIT', '2026-11-02 10:01:00', 'SYSTEM', 'Demonstration milestone: IN_TRANSIT'),
('EVT1003', 'DLV1001', 'DELIVERED', '2026-11-02 11:00:00', 'BUYER', 'Demonstration milestone: DELIVERED'),
('EVT1004', 'DLV1001', 'RECEIPT_CONFIRMED', '2026-11-02 11:05:00', 'BUYER', 'Demonstration milestone: RECEIPT_CONFIRMED'),
('EVT1005', 'DLV1002', 'SHIPPED', '2026-11-03 10:00:00', 'SELLER', 'Demonstration milestone: SHIPPED'),
('EVT1006', 'DLV1002', 'IN_TRANSIT', '2026-11-03 10:01:00', 'SYSTEM', 'Demonstration milestone: IN_TRANSIT'),
('EVT1007', 'DLV1002', 'DELIVERED', '2026-11-03 11:00:00', 'BUYER', 'Demonstration milestone: DELIVERED'),
('EVT1008', 'DLV1002', 'RECEIPT_CONFIRMED', '2026-11-03 11:05:00', 'BUYER', 'Demonstration milestone: RECEIPT_CONFIRMED'),
('EVT1009', 'DLV1004', 'SHIPPED', '2026-11-05 10:00:00', 'SELLER', 'Demonstration milestone: SHIPPED'),
('EVT1010', 'DLV1004', 'IN_TRANSIT', '2026-11-05 10:01:00', 'SYSTEM', 'Demonstration milestone: IN_TRANSIT'),
('EVT1011', 'DLV1004', 'DELIVERED', '2026-11-05 11:00:00', 'BUYER', 'Demonstration milestone: DELIVERED'),
('EVT1012', 'DLV1004', 'RECEIPT_CONFIRMED', '2026-11-05 11:05:00', 'BUYER', 'Demonstration milestone: RECEIPT_CONFIRMED');

-- 16. Reviews: 3 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.Reviews (review_id, order_id, reviewer_id, rating, comment, created_at, removed_at) VALUES
('REV1001', 'ORD1001', 'UID1001', 5, 'Item matched the description. Fast delivery.', '2026-11-02 12:00:00', NULL),
('REV1002', 'ORD1002', 'UID1002', 4, 'Good condition, minor wear as stated.', '2026-11-03 12:00:00', NULL),
('REV1005', 'ORD1004', 'UID1004', 2, 'Initially had issue but resolved.', '2026-11-06 08:00:00', '2026-11-07 08:00:00');

-- 17. ReportsDisputes: 5 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.ReportsDisputes (case_id, order_id, reporter_id, reported_user_id, product_id, case_type, description, case_status, resolved_by, resolution_note, evidence_url, created_at, resolved_at) VALUES
('CAS1001', NULL, 'UID1001', 'UID1005', NULL, 'USER_REPORT', 'Seller did not respond to messages.', 'OPEN', NULL, NULL, NULL, '2026-11-02 08:00:00', NULL),
('CAS1002', NULL, 'UID1002', NULL, 'PROD1002', 'PRODUCT_REPORT', 'Listing photo does not match item.', 'RESOLVED', 'UID1006', 'Listing updated after review.', NULL, '2026-11-03 08:00:00', '2026-11-04 08:00:00'),
('CAS1003', 'ORD1003', 'UID1003', NULL, NULL, 'ORDER_DISPUTE', 'Requested clarification on cancellation.', 'RESOLVED', 'UID1006', 'Cancellation was due to payment timeout.', NULL, '2026-11-04 08:00:00', '2026-11-05 08:00:00'),
('CAS1004', NULL, 'UID1004', 'UID1005', NULL, 'USER_REPORT', 'Duplicate report.', 'WITHDRAWN', NULL, NULL, NULL, '2026-11-05 08:00:00', NULL),
('CAS1005', NULL, 'UID1001', NULL, 'PROD1005', 'PRODUCT_REPORT', 'Item description unclear.', 'OPEN', NULL, NULL, NULL, '2026-11-06 08:00:00', NULL);

-- 18. Notifications: 7 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.Notifications (notification_id, recipient_id, event_key, message, created_at, read_at) VALUES
('NTF1001', 'UID1001', 'ORDER_COMPLETED:ORD1001', 'Pesanan anda telah selesai. Terima kasih!', '2026-11-02 11:05:00', NULL),
('NTF1002', 'UID1002', 'ORDER_COMPLETED:ORD1002', 'Pesanan anda telah selesai. Terima kasih!', '2026-11-03 11:05:00', '2026-11-03 11:10:00'),
('NTF1003', 'UID1003', 'ORDER_CANCELLED:ORD1003', 'Pesanan dibatalkan kerana tamat tempoh pembayaran.', '2026-11-04 09:31:00', NULL),
('NTF1004', 'UID1005', 'OFFER_ACCEPTED:OFR1001', 'Tawaran pembeli telah diterima.', '2026-11-02 08:15:00', '2026-11-02 08:20:00'),
('NTF1005', 'UID1006', 'CASE_SUBMITTED:CAS1001', 'Laporan pengguna baharu memerlukan semakan.', '2026-11-02 08:00:00', NULL),
('NTF1006', 'UID1004', 'ORDER_COMPLETED:ORD1004', 'Pesanan anda telah selesai. Terima kasih!', '2026-11-05 11:05:00', NULL),
('NTF1007', 'UID1001', 'ORDER_CANCELLED:ORD1005', 'Pesanan dibatalkan kerana tamat tempoh pembayaran.', '2026-11-06 09:31:00', NULL);

-- 19. PlatformSettings: 5 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.PlatformSettings (setting_key, setting_value, value_type, description, updated_by, updated_at) VALUES
('payment_timeout_seconds', '1800', 'INTEGER', 'Payment deadline interval in seconds.', 'UID1006', '2026-10-01 00:00:00'),
('offer_expiration_seconds', '86400', 'INTEGER', 'Offer validity interval in seconds.', 'UID1006', '2026-10-01 00:00:00'),
('delivery_cooldown_seconds', '60', 'INTEGER', 'Shipment-to-transit demonstration interval in seconds.', 'UID1006', '2026-10-01 00:00:00'),
('trusted_seller_min_reviews', '10', 'INTEGER', 'Minimum active review count for trusted-seller badge.', 'UID1006', '2026-10-01 00:00:00'),
('trusted_seller_min_rating', '4.50', 'DECIMAL', 'Minimum mean rating for trusted-seller badge.', 'UID1006', '2026-10-01 00:00:00');

COMMIT;
