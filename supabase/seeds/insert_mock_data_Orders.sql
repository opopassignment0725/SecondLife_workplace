-- 10. Orders: 5 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.Orders (order_id, buyer_id, seller_id, order_status, created_at, expires_at, cancellation_reason, recipient_name_snapshot, phone_snapshot, shipping_address_snapshot) VALUES
('ORD1001', 'UID1001', 'UID1005', 'COMPLETED', '2026-11-02 09:00:00', '2026-11-02 09:30:00', NULL, 'Nurul Aisyah', '+60123456789', '12 Jalan Bukit Bintang, Kuala Lumpur, 55100, Wilayah Persekutuan, Malaysia'),
('ORD1002', 'UID1002', 'UID1005', 'COMPLETED', '2026-11-03 09:00:00', '2026-11-03 09:30:00', NULL, 'Ahmad Faiz', '+60198765432', '45 Jalan Ampang, Kuala Lumpur, 50450, Wilayah Persekutuan, Malaysia'),
('ORD1003', 'UID1003', 'UID1005', 'CANCELLED', '2026-11-04 09:00:00', '2026-11-04 09:30:00', 'Payment timeout', 'Lim Wei Sheng', '+60112223344', '8 Jalan Gurney, George Town, 10250, Pulau Pinang, Malaysia'),
('ORD1004', 'UID1004', 'UID1005', 'COMPLETED', '2026-11-05 09:00:00', '2026-11-05 09:30:00', NULL, 'Priya Nair', '+60175556677', '22 Jalan SS2/24, Petaling Jaya, 47300, Selangor, Malaysia'),
('ORD1005', 'UID1001', 'UID1005', 'CANCELLED', '2026-11-06 09:00:00', '2026-11-06 09:30:00', 'Payment timeout', 'Nurul Aisyah', '+60123456789', '12 Jalan Bukit Bintang, Kuala Lumpur, 55100, Wilayah Persekutuan, Malaysia');
