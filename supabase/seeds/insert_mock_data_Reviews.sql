-- 16. Reviews: 3 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.Reviews (review_id, order_id, reviewer_id, rating, comment, created_at, removed_at) VALUES
('REV1001', 'ORD1001', 'UID1001', 5, 'Item matched the description. Fast delivery.', '2026-11-02 12:00:00', NULL),
('REV1002', 'ORD1002', 'UID1002', 4, 'Good condition, minor wear as stated.', '2026-11-03 12:00:00', NULL),
('REV1005', 'ORD1004', 'UID1004', 2, 'Initially had issue but resolved.', '2026-11-06 08:00:00', '2026-11-07 08:00:00');
