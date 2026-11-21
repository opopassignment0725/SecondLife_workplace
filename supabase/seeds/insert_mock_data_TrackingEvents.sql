-- 15. TrackingEvents: 12 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.TrackingEvents (event_id, delivery_id, event_type, event_time, source, remarks) VALUES
('EVT1001', 'DLV1001', 'SHIPPED', '2026-11-02 10:00:00', 'SELLER', 'Demonstration milestone: SHIPPED'),
('EVT1002', 'DLV1001', 'IN_TRANSIT', '2026-11-02 10:01:00', 'SYSTEM', 'Demonstration milestone: IN_TRANSIT'),
('EVT1003', 'DLV1001', 'DELIVERED', '2026-11-02 11:00:00', 'BUYER', 'Demonstration milestone: DELIVERED'),
('EVT1004', 'DLV1001', 'RECEIPT_CONFIRMED', '2026-11-02 11:05:00', 'BUYER', 'Demonstration milestone: RECEIPT_CONFIRMED'),
('EVT1005', 'DLV1002', 'SHIPPED', '2026-11-03 10:00:00', 'SELLER', 'Demonstration milestone: SHIPPED'),
('EVT1006', 'DLV1002', 'IN_TRANSIT', '2026-11-03 10:01:00', 'SYSTEM', 'Demonstration milestone: IN_TRANSIT'),
('EVT1007', 'DLV1002', 'DELIVERED', '2026-11-03 11:00:00', 'BUYER', 'Demonstration milestone: DELIVERED'),
('EVT1008', 'DLV1002', 'RECEIPT_CONFIRMED', '2026-11-03 11:05:00', 'BUYER', 'Demonstration milestone: RECEIPT_CONFIRMED'),
('EVT1009', 'DLV1004', 'SHIPPED', '2026-11-05 10:00:00', 'SELLER', 'Demonstration milestone: SHIPPED'),
('EVT1010', 'DLV1004', 'IN_TRANSIT', '2026-11-05 10:01:00', 'SYSTEM', 'Demonstration milestone: IN_TRANSIT'),
('EVT1011', 'DLV1004', 'DELIVERED', '2026-11-05 11:00:00', 'BUYER', 'Demonstration milestone: DELIVERED'),
('EVT1012', 'DLV1004', 'RECEIPT_CONFIRMED', '2026-11-05 11:05:00', 'BUYER', 'Demonstration milestone: RECEIPT_CONFIRMED');
