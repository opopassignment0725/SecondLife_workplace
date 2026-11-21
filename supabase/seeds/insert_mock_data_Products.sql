-- 05. Products: 5 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.Products (product_id, model_id, seller_id, price, condition, appearance_note, minimum_offer_price, on_hand_qty, reserved_qty, listing_enabled, product_status, created_at) VALUES
('PROD1001', 'MOD1001', 'UID1005', 850.00, 'Good', 'Minor cosmetic marks', 750.00, 1, 0, TRUE, 'AVAILABLE', '2026-10-03 00:00:00'),
('PROD1002', 'MOD1002', 'UID1005', 320.00, 'Like New', 'No visible wear', 280.00, 1, 0, TRUE, 'AVAILABLE', '2026-10-03 00:00:00'),
('PROD1003', 'MOD1003', 'UID1005', 2200.00, 'Good', 'Light scratches on lid', 1900.00, 1, 0, TRUE, 'AVAILABLE', '2026-10-03 00:00:00'),
('PROD1004', 'MOD1004', 'UID1005', 45.00, 'Good', NULL, 35.00, 0, 0, TRUE, 'SOLD', '2026-10-03 00:00:00'),
('PROD1005', 'MOD1005', 'UID1005', 60.00, 'Fair', 'Small dent on base', 40.00, 1, 0, FALSE, 'UNAVAILABLE', '2026-10-03 00:00:00');
