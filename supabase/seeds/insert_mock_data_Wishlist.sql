-- 06. Wishlist: 5 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.Wishlist (wishlist_id, user_id, product_id, note, created_at) VALUES
('WISH1001', 'UID1001', 'PROD1001', 'Want to compare with other listings', '2026-11-02 07:00:00'),
('WISH1002', 'UID1002', 'PROD1002', 'Waiting for offer to be accepted', '2026-11-03 07:00:00'),
('WISH1003', 'UID1003', 'PROD1003', 'Checking if price can be negotiated', '2026-11-04 07:00:00'),
('WISH1004', 'UID1004', 'PROD1004', NULL, '2026-11-05 07:00:00'),
('WISH1005', 'UID1001', 'PROD1005', 'For home office setup', '2026-11-06 07:00:00');
