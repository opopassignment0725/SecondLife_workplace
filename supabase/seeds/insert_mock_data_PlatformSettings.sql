-- 19. PlatformSettings: 5 fictional rows. Insert once into an empty fixture database.
INSERT INTO public.PlatformSettings (setting_key, setting_value, value_type, description, updated_by, updated_at) VALUES
('payment_timeout_seconds', '1800', 'INTEGER', 'Payment deadline interval in seconds.', 'UID1006', '2026-10-01 00:00:00'),
('offer_expiration_seconds', '86400', 'INTEGER', 'Offer validity interval in seconds.', 'UID1006', '2026-10-01 00:00:00'),
('delivery_cooldown_seconds', '60', 'INTEGER', 'Shipment-to-transit demonstration interval in seconds.', 'UID1006', '2026-10-01 00:00:00'),
('trusted_seller_min_reviews', '10', 'INTEGER', 'Minimum active review count for trusted-seller badge.', 'UID1006', '2026-10-01 00:00:00'),
('trusted_seller_min_rating', '4.50', 'DECIMAL', 'Minimum mean rating for trusted-seller badge.', 'UID1006', '2026-10-01 00:00:00');
