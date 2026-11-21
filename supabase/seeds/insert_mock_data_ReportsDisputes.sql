-- 17. ReportsDisputes: 5 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.ReportsDisputes (case_id, order_id, reporter_id, reported_user_id, product_id, case_type, description, case_status, resolved_by, resolution_note, evidence_url, created_at, resolved_at) VALUES
('CAS1001', NULL, 'UID1001', 'UID1005', NULL, 'USER_REPORT', 'Seller did not respond to messages.', 'OPEN', NULL, NULL, NULL, '2026-11-02 08:00:00', NULL),
('CAS1002', NULL, 'UID1002', NULL, 'PROD1002', 'PRODUCT_REPORT', 'Listing photo does not match item.', 'RESOLVED', 'UID1006', 'Listing updated after review.', NULL, '2026-11-03 08:00:00', '2026-11-04 08:00:00'),
('CAS1003', 'ORD1003', 'UID1003', NULL, NULL, 'ORDER_DISPUTE', 'Requested clarification on cancellation.', 'RESOLVED', 'UID1006', 'Cancellation was due to payment timeout.', NULL, '2026-11-04 08:00:00', '2026-11-05 08:00:00'),
('CAS1004', NULL, 'UID1004', 'UID1005', NULL, 'USER_REPORT', 'Duplicate report.', 'WITHDRAWN', NULL, NULL, NULL, '2026-11-05 08:00:00', NULL),
('CAS1005', NULL, 'UID1001', NULL, 'PROD1005', 'PRODUCT_REPORT', 'Item description unclear.', 'OPEN', NULL, NULL, NULL, '2026-11-06 08:00:00', NULL);
