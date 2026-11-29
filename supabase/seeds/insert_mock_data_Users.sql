-- 01. Users: 7 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.Users (user_id, name, region, email, password_encoded, role, account_status, created_at) VALUES
('UID1001', 'Nurul Aisyah', NULL, 'nurul@example.test', 'aaaaaaaaaaaaaaaaaaaaaaaa', 'BUYER', 'ACTIVE', '2026-10-01 00:00:00'),
('UID1002', 'Ahmad Faiz', NULL, 'ahmad@example.test', 'aaaaaaaaaaaaaaaaaaaaaaaa', 'BUYER', 'ACTIVE', '2026-10-01 00:00:00'),
('UID1003', 'Lim Wei Sheng', NULL, 'weisheng@example.test', 'aaaaaaaaaaaaaaaaaaaaaaaa', 'BUYER', 'ACTIVE', '2026-10-01 00:00:00'),
('UID1004', 'Priya Nair', NULL, 'priya@example.test', 'aaaaaaaaaaaaaaaaaaaaaaaa', 'BUYER', 'ACTIVE', '2026-10-01 00:00:00'),
('UID1005', 'Tan Mei Ling', NULL, 'meiling@example.test', 'aaaaaaaaaaaaaaaaaaaaaaaa', 'SELLER', 'ACTIVE', '2026-10-01 00:00:00'),
('UID1006', 'Siti Aminah', NULL, 'siti@example.test', 'aaaaaaaaaaaaaaaaaaaaaaaa', 'ADMIN', 'ACTIVE', '2026-10-01 00:00:00'),
('UID1007', 'Hafiz Rahman', NULL, 'hafiz@example.test', 'aaaaaaaaaaaaaaaaaaaaaaaa', 'BUYER', 'ACTIVE', '2026-10-01 00:00:00');
