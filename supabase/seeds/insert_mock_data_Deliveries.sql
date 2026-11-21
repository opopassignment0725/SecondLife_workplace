-- 14. Deliveries: 3 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.Deliveries (delivery_id, order_id, courier_name, tracking_number, delivery_status, shipped_at, delivered_at, next_auto_advance_at, in_transit_at, receipt_confirmed_at) VALUES
('DLV1001', 'ORD1001', 'Pos Malaysia', 'MY-POS-0001', 'DELIVERED', '2026-11-02 10:00:00', '2026-11-02 11:00:00', '2026-11-02 10:01:00', '2026-11-02 10:01:00', '2026-11-02 11:05:00'),
('DLV1002', 'ORD1002', 'J&T Express', 'MY-JT-0002', 'DELIVERED', '2026-11-03 10:00:00', '2026-11-03 11:00:00', '2026-11-03 10:01:00', '2026-11-03 10:01:00', '2026-11-03 11:05:00'),
('DLV1004', 'ORD1004', 'Ninja Van', 'MY-NINJA-0004', 'DELIVERED', '2026-11-05 10:00:00', '2026-11-05 11:00:00', '2026-11-05 10:01:00', '2026-11-05 10:01:00', '2026-11-05 11:05:00');
