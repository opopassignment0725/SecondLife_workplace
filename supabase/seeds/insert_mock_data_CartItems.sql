-- 08. CartItems: 5 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.CartItems (cart_item_id, cart_id, product_id, quantity, item_status, line_revision) VALUES
('CTI1001', 'CART1001', 'PROD1001', 1, 'ACTIVE', 'CLR1001'),
('CTI1002', 'CART1002', 'PROD1002', 1, 'SAVED_FOR_LATER', 'CLR1002'),
('CTI1003', 'CART1003', 'PROD1003', 1, 'ACTIVE', 'CLR1003'),
('CTI1004', 'CART1004', 'PROD1004', 1, 'SAVED_FOR_LATER', 'CLR1004'),
('CTI1005', 'CART1005', 'PROD1005', 1, 'SAVED_FOR_LATER', 'CLR1005');
