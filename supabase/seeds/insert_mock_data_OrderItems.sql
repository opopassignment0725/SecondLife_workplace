-- 11. OrderItems: 5 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.OrderItems (order_item_id, order_id, product_id, quantity, unit_price_snapshot, product_title_snapshot, product_condition_snapshot, source_cart_line_revision) VALUES
('OIT1001', 'ORD1001', 'PROD1001', 1, 780.00, 'Canon EOS 200D', 'Good', 'CLR1011'),
('OIT1002', 'ORD1002', 'PROD1002', 1, 320.00, 'Sony WH-1000XM4', 'Like New', 'CLR1012'),
('OIT1003', 'ORD1003', 'PROD1003', 1, 2200.00, 'MacBook Air M1', 'Good', 'CLR1013'),
('OIT1004', 'ORD1004', 'PROD1004', 1, 45.00, 'Clean Code', 'Good', 'CLR1014'),
('OIT1005', 'ORD1005', 'PROD1003', 1, 2200.00, 'MacBook Air M1', 'Good', 'CLR1015');
