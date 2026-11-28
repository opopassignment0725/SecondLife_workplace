-- 19. PlatformSettings; fresh install only. PostgreSQL unquoted names fold to lowercase.
SET search_path TO public;
CREATE TABLE PlatformSettings (
    setting_key varchar(100) NOT NULL,
    setting_value varchar(120) NOT NULL,
    value_type varchar(50) NOT NULL,
    description varchar(120) NOT NULL,
    updated_by varchar(8) NOT NULL REFERENCES Users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    updated_at timestamp NOT NULL,
    CONSTRAINT pk_platformsettings PRIMARY KEY (setting_key),
    CONSTRAINT chk_platformsettings_1 CHECK (value_type IN ('INTEGER', 'DECIMAL', 'BOOLEAN'))
);
