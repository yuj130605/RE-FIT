-- 알림 테이블 생성
CREATE TABLE notifications (
    notification_id BIGINT AUTO_INCREMENT PRIMARY KEY COMMENT '알림 ID',
    user_id INT UNSIGNED NOT NULL COMMENT '수신자 ID',
    type VARCHAR(50) NOT NULL COMMENT '알림 타입',
    title VARCHAR(100) NOT NULL COMMENT '알림 제목',
    message VARCHAR(500) NOT NULL COMMENT '알림 메시지',
    related_id INT COMMENT '관련 ID (clothesId, jobId, tradeId 등)',
    is_read BOOLEAN DEFAULT FALSE NOT NULL COMMENT '읽음 여부',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '생성 시각',
    
    INDEX idx_user_created (user_id, created_at DESC) COMMENT '사용자별 최신순 조회 인덱스',
    INDEX idx_user_read (user_id, is_read) COMMENT '읽지 않은 알림 조회 인덱스',
    
    CONSTRAINT fk_notification_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
) COMMENT '알림';
