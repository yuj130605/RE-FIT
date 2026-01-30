-- MySQL Event 비활성화
-- Spring Scheduler로 경매 자동 종료 처리를 대체합니다.

-- 기존 Event 비활성화
ALTER EVENT auto_close_auction DISABLE;
