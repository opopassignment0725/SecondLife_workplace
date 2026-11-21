-- 09. Offers: 5 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.Offers (offer_id, product_id, buyer_id, offer_price, offer_status, created_at, expires_at, decided_at) VALUES
('OFR1001', 'PROD1001', 'UID1001', 780.00, 'ACCEPTED', '2026-11-02 08:00:00', '2026-11-03 08:00:00', '2026-11-02 08:15:00'),
('OFR1002', 'PROD1002', 'UID1002', 290.00, 'REJECTED', '2026-11-03 08:00:00', '2026-11-04 08:00:00', '2026-11-03 09:00:00'),
('OFR1003', 'PROD1003', 'UID1003', 2000.00, 'EXPIRED', '2026-11-04 08:00:00', '2026-11-05 08:00:00', NULL),
('OFR1004', 'PROD1004', 'UID1004', 38.00, 'WITHDRAWN', '2026-11-05 08:00:00', '2026-11-06 08:00:00', NULL),
('OFR1005', 'PROD1005', 'UID1001', 50.00, 'EXPIRED', '2026-11-06 08:00:00', '2026-11-07 08:00:00', NULL);
