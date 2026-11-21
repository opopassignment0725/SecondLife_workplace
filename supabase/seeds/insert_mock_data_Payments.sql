-- 13. Payments: 5 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.Payments (payment_id, order_id, amount, payment_method, payment_status, paid_at, refund_status, refund_amount, refund_reason, refunded_at, transaction_ref) VALUES
('PAY1001', 'ORD1001', 780.00, 'FPX', 'SUCCESS', '2026-11-02 09:10:00', 'NONE', 0.00, NULL, NULL, 'SIM-PAY1001'),
('PAY1002', 'ORD1002', 320.00, 'FPX', 'SUCCESS', '2026-11-03 09:10:00', 'NONE', 0.00, NULL, NULL, 'SIM-PAY1002'),
('PAY1003', 'ORD1003', 2200.00, 'FPX', 'FAILED', NULL, 'NONE', 0.00, NULL, NULL, NULL),
('PAY1004', 'ORD1004', 45.00, 'FPX', 'SUCCESS', '2026-11-05 09:10:00', 'NONE', 0.00, NULL, NULL, 'SIM-PAY1004'),
('PAY1005', 'ORD1005', 2200.00, 'FPX', 'FAILED', NULL, 'NONE', 0.00, NULL, NULL, NULL);
