-- 13. Payments; fresh install only. PostgreSQL unquoted names fold to lowercase.
SET search_path TO public;
CREATE TABLE Payments (
    payment_id varchar(8) NOT NULL,
    order_id varchar(8) NOT NULL REFERENCES Orders(order_id) ON DELETE RESTRICT ON UPDATE NO ACTION,
    amount decimal(10,2) NOT NULL,
    payment_method varchar(50) NOT NULL,
    payment_status varchar(50) DEFAULT 'PENDING' NOT NULL,
    paid_at timestamp,
    refund_status varchar(50) DEFAULT 'NONE' NOT NULL,
    refund_amount decimal(10,2) DEFAULT 0 NOT NULL,
    refund_reason text,
    refunded_at timestamp,
    transaction_ref varchar(100),
    CONSTRAINT pk_payments PRIMARY KEY (payment_id),
    CONSTRAINT uq_payments_1 UNIQUE (order_id),
    CONSTRAINT chk_payments_id_format CHECK (payment_id ~ '^PAY[0-9]{4}$'),
    CONSTRAINT chk_payments_1 CHECK (payment_status IN ('PENDING', 'SUCCESS', 'FAILED', 'REFUNDED')),
    CONSTRAINT chk_payments_2 CHECK (refund_status IN ('NONE', 'REFUNDED')),
    CONSTRAINT chk_payments_3 CHECK (amount > 0 AND refund_amount >= 0 AND refund_amount <= amount),
    CONSTRAINT chk_payments_4 CHECK (payment_status NOT IN ('SUCCESS','REFUNDED') OR paid_at IS NOT NULL),
    CONSTRAINT chk_payments_5 CHECK ((refund_status = 'NONE' AND refund_amount = 0 AND refunded_at IS NULL AND payment_status <> 'REFUNDED') OR (refund_status = 'REFUNDED' AND refund_amount > 0 AND refunded_at IS NOT NULL AND refund_reason IS NOT NULL AND payment_status = 'REFUNDED'))
);
