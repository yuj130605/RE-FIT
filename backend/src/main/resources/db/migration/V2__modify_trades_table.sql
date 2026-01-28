-- 거래(trades) 테이블 구조 변경
-- 1. created_at 컬럼 추가
-- 2. trade_type 컬럼 삭제
-- 3. size, product_name 컬럼 Null 허용으로 변경

ALTER TABLE trades DROP COLUMN trade_type;

ALTER TABLE trades MODIFY COLUMN size VARCHAR(30) NULL;

ALTER TABLE trades MODIFY COLUMN product_name VARCHAR(100) NULL;

ALTER TABLE trades ADD COLUMN `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP AFTER `size`;
