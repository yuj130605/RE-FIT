-- Trade 테이블에 clothes_id 컬럼 추가
-- 거래 확정 시 소유권 이전을 위해 필요

ALTER TABLE trades
ADD COLUMN clothes_id INT AFTER trade_confirmed_at;