-- V4__add_clothes_analysis_status.sql
-- 옷 테이블에 AI 분석 상태 컬럼 추가

ALTER TABLE clothes
ADD COLUMN analysis_status VARCHAR(20) DEFAULT 'PENDING' AFTER embedding;

-- 기존 데이터를 COMPLETED로 업데이트 (이미 임베딩이 있는 경우)
UPDATE clothes SET analysis_status = 'COMPLETED' WHERE embedding IS NOT NULL;
