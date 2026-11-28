-- 01. Users: 7 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.Users (user_id, name, email, password_encoded, role, account_status, created_at) VALUES
('UID1001', 'Nurul Aisyah', 'nurul@example.test', 'aaaaaaaaaaaaaaaaaaaaaaaa', 'BUYER', 'ACTIVE', '2026-10-01 00:00:00'),
('UID1002', 'Ahmad Faiz', 'ahmad@example.test', 'aaaaaaaaaaaaaaaaaaaaaaaa', 'BUYER', 'ACTIVE', '2026-10-01 00:00:00'),
('UID1003', 'Lim Wei Sheng', 'weisheng@example.test', 'aaaaaaaaaaaaaaaaaaaaaaaa', 'BUYER', 'ACTIVE', '2026-10-01 00:00:00'),
('UID1004', 'Priya Nair', 'priya@example.test', 'aaaaaaaaaaaaaaaaaaaaaaaa', 'BUYER', 'ACTIVE', '2026-10-01 00:00:00'),
('UID1005', 'Tan Mei Ling', 'meiling@example.test', 'aaaaaaaaaaaaaaaaaaaaaaaa', 'SELLER', 'ACTIVE', '2026-10-01 00:00:00'),
('UID1006', 'Siti Aminah', 'siti@example.test', 'aaaaaaaaaaaaaaaaaaaaaaaa', 'ADMIN', 'ACTIVE', '2026-10-01 00:00:00'),
('UID1007', 'Hafiz Rahman', 'hafiz@example.test', 'aaaaaaaaaaaaaaaaaaaaaaaa', 'BUYER', 'ACTIVE', '2026-10-01 00:00:00');
