-- 18. Notifications: 7 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.Notifications (notification_id, recipient_id, event_key, message, created_at, read_at) VALUES
('NTF1001', 'UID1001', 'ORDER_COMPLETED:ORD1001', 'Pesanan anda telah selesai. Terima kasih!', '2026-11-02 11:05:00', NULL),
('NTF1002', 'UID1002', 'ORDER_COMPLETED:ORD1002', 'Pesanan anda telah selesai. Terima kasih!', '2026-11-03 11:05:00', '2026-11-03 11:10:00'),
('NTF1003', 'UID1003', 'ORDER_CANCELLED:ORD1003', 'Pesanan dibatalkan kerana tamat tempoh pembayaran.', '2026-11-04 09:31:00', NULL),
('NTF1004', 'UID1005', 'OFFER_ACCEPTED:OFR1001', 'Tawaran pembeli telah diterima.', '2026-11-02 08:15:00', '2026-11-02 08:20:00'),
('NTF1005', 'UID1006', 'CASE_SUBMITTED:CAS1001', 'Laporan pengguna baharu memerlukan semakan.', '2026-11-02 08:00:00', NULL),
('NTF1006', 'UID1004', 'ORDER_COMPLETED:ORD1004', 'Pesanan anda telah selesai. Terima kasih!', '2026-11-05 11:05:00', NULL),
('NTF1007', 'UID1001', 'ORDER_CANCELLED:ORD1005', 'Pesanan dibatalkan kerana tamat tempoh pembayaran.', '2026-11-06 09:31:00', NULL);
