-- 01. Users: 7 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.Users (user_id, name, email, password_hash, role, account_status, created_at, reputation_score, review_count, is_trusted_seller) VALUES
('UID1001', 'Nurul Aisyah', 'nurul@example.test', '$2b$12$DEMO_HASH_1', 'BUYER', 'ACTIVE', '2026-10-01 00:00:00', NULL, 0, FALSE),
('UID1002', 'Ahmad Faiz', 'ahmad@example.test', '$2b$12$DEMO_HASH_2', 'BUYER', 'ACTIVE', '2026-10-01 00:00:00', NULL, 0, FALSE),
('UID1003', 'Lim Wei Sheng', 'weisheng@example.test', '$2b$12$DEMO_HASH_3', 'BUYER', 'ACTIVE', '2026-10-01 00:00:00', NULL, 0, FALSE),
('UID1004', 'Priya Nair', 'priya@example.test', '$2b$12$DEMO_HASH_4', 'BUYER', 'ACTIVE', '2026-10-01 00:00:00', NULL, 0, FALSE),
('UID1005', 'Tan Mei Ling', 'meiling@example.test', '$2b$12$DEMO_HASH_5', 'SELLER', 'ACTIVE', '2026-10-01 00:00:00', 4.50, 2, FALSE),
('UID1006', 'Siti Aminah', 'siti@example.test', '$2b$12$DEMO_HASH_6', 'ADMIN', 'ACTIVE', '2026-10-01 00:00:00', NULL, 0, FALSE),
('UID1007', 'Hafiz Rahman', 'hafiz@example.test', '$2b$12$DEMO_HASH_7', 'BUYER', 'ACTIVE', '2026-10-01 00:00:00', NULL, 0, FALSE);
