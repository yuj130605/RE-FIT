ALTER TABLE notifications
MODIFY COLUMN related_id BIGINT DEFAULT NULL COMMENT '관련 ID (clothesId, jobId, tradeId 등)';