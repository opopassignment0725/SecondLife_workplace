-- 15. TrackingEvents; fresh install only. PostgreSQL unquoted names fold to lowercase.
SET search_path TO public;
CREATE TABLE TrackingEvents (
    event_id varchar(8) NOT NULL,
    delivery_id varchar(8) NOT NULL REFERENCES Deliveries(delivery_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    event_type varchar(50) NOT NULL,
    event_time timestamp NOT NULL,
    remarks varchar(120),
    CONSTRAINT pk_trackingevents PRIMARY KEY (event_id),
    CONSTRAINT uq_trackingevents_1 UNIQUE (delivery_id, event_type),
    CONSTRAINT chk_trackingevents_id_format CHECK (event_id ~ '^EVT[0-9]{4}$'),
    CONSTRAINT chk_trackingevents_1 CHECK (event_type IN ('SHIPPED', 'IN_TRANSIT', 'DELIVERED', 'RECEIPT_CONFIRMED', 'CANCELLED'))
);
