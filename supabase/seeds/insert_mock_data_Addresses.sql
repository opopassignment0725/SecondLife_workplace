-- 02. Addresses: 6 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.Addresses (address_id, user_id, recipient_name, phone, address_line, city, postcode, state, country, is_default) VALUES
('ADD1001', 'UID1001', 'Nurul Aisyah', '+60123456789', '12 Jalan Bukit Bintang', 'Kuala Lumpur', '55100', 'Wilayah Persekutuan', 'Malaysia', TRUE),
('ADD1002', 'UID1002', 'Ahmad Faiz', '+60198765432', '45 Jalan Ampang', 'Kuala Lumpur', '50450', 'Wilayah Persekutuan', 'Malaysia', TRUE),
('ADD1003', 'UID1003', 'Lim Wei Sheng', '+60112223344', '8 Jalan Gurney', 'George Town', '10250', 'Pulau Pinang', 'Malaysia', TRUE),
('ADD1004', 'UID1004', 'Priya Nair', '+60175556677', '22 Jalan SS2/24', 'Petaling Jaya', '47300', 'Selangor', 'Malaysia', TRUE),
('ADD1005', 'UID1005', 'Tan Mei Ling', '+60163334455', '3 Jalan Taman Melati', 'Kuala Lumpur', '53100', 'Wilayah Persekutuan', 'Malaysia', TRUE),
('ADD1007', 'UID1007', 'Hafiz Rahman', '+60185554433', '7 Jalan Tun Razak', 'Kuala Lumpur', '50400', 'Wilayah Persekutuan', 'Malaysia', TRUE);
