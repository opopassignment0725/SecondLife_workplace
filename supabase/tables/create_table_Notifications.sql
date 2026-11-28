-- 18. Notifications; fresh install only. PostgreSQL unquoted names fold to lowercase.
SET search_path TO public;
CREATE TABLE Notifications (
    notification_id varchar(8) NOT NULL,
    recipient_id varchar(8) NOT NULL REFERENCES Users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    event_key varchar(100) NOT NULL,
    message varchar(120) NOT NULL,
    created_at timestamp NOT NULL,
    read_at timestamp,
    CONSTRAINT pk_notifications PRIMARY KEY (notification_id),
    CONSTRAINT uq_notifications_1 UNIQUE (recipient_id, event_key),
    CONSTRAINT chk_notifications_id_format CHECK (notification_id ~ '^NTF[0-9]{4}$')
);
