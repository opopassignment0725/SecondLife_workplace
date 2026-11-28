-- 17. ReportsDisputes; fresh install only. PostgreSQL unquoted names fold to lowercase.
SET search_path TO public;
CREATE TABLE ReportsDisputes (
    case_id varchar(8) NOT NULL,
    order_id varchar(8) REFERENCES Orders(order_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    reporter_id varchar(8) NOT NULL REFERENCES Users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    reported_user_id varchar(8) REFERENCES Users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    product_id varchar(8) REFERENCES Products(product_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    case_type varchar(50) NOT NULL,
    description varchar(120) NOT NULL,
    case_status varchar(50) DEFAULT 'OPEN' NOT NULL,
    resolved_by varchar(8) REFERENCES Users(user_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    resolution_note varchar(120),
    evidence_url varchar(120),
    created_at timestamp NOT NULL,
    resolved_at timestamp,
    CONSTRAINT pk_reportsdisputes PRIMARY KEY (case_id),
    CONSTRAINT chk_reportsdisputes_id_format CHECK (case_id ~ '^CAS[0-9]{4}$'),
    CONSTRAINT chk_reportsdisputes_1 CHECK (case_type IN ('USER_REPORT', 'PRODUCT_REPORT', 'ORDER_DISPUTE')),
    CONSTRAINT chk_reportsdisputes_2 CHECK (case_status IN ('OPEN', 'RESOLVED', 'WITHDRAWN')),
    CONSTRAINT chk_reportsdisputes_3 CHECK ((case_type = 'USER_REPORT' AND reported_user_id IS NOT NULL AND product_id IS NULL AND order_id IS NULL) OR (case_type = 'PRODUCT_REPORT' AND product_id IS NOT NULL AND reported_user_id IS NULL AND order_id IS NULL) OR (case_type = 'ORDER_DISPUTE' AND order_id IS NOT NULL AND reported_user_id IS NULL AND product_id IS NULL)),
    CONSTRAINT chk_reportsdisputes_4 CHECK (case_status <> 'RESOLVED' OR (resolved_by IS NOT NULL AND resolution_note IS NOT NULL))
);
