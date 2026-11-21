-- 04. ProductModels: 5 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.ProductModels (model_id, category_id, model_name, brand, item_type, model_description, created_at) VALUES
('MOD1001', 'CAT1001', 'Canon EOS 200D', 'Canon', 'Cameras', 'Entry-level DSLR, shared catalogue entry.', '2026-10-02 00:00:00'),
('MOD1002', 'CAT1002', 'Sony WH-1000XM4', 'Sony', 'Audio', 'Wireless noise-cancelling headphones.', '2026-10-02 00:00:00'),
('MOD1003', 'CAT1003', 'MacBook Air M1', 'Apple', 'Computers', '13-inch laptop, 8GB RAM, 256GB SSD.', '2026-10-02 00:00:00'),
('MOD1004', 'CAT1004', 'Clean Code', NULL, 'Books', 'Software engineering textbook.', '2026-10-02 00:00:00'),
('MOD1005', 'CAT1005', 'IKEA Table Lamp', 'IKEA', 'Home & Living', 'Adjustable desk lamp.', '2026-10-02 00:00:00');
