-- V12: 테스터 계정 시딩 및 기존 clothes의 owner_id 분배
-- 기존 V7에서 시딩된 clothes 데이터의 owner_id를 업데이트
-- snap의 gender 정보를 활용하여 성별 기반 분류
-- 카테고리 필터링: 상의(parent_id=3), 하의(parent_id=2)만 포함

-- 1. 테스터 계정 생성
INSERT IGNORE INTO users (email, password, nickname, gender, role, created_at) 
VALUES ('test1@test1', '$2a$10$ObHOJbsk884Zyix0FYLcxOcfvNG.97mfoopjbGo9qYo3R1Nj9rBcG', '최인국 컨설턴트님', 'M', 'ROLE_USER', NOW());

INSERT IGNORE INTO users (email, password, nickname, gender, role, created_at) 
VALUES ('test2@test2', '$2a$10$ObHOJbsk884Zyix0FYLcxOcfvNG.97mfoopjbGo9qYo3R1Nj9rBcG', '이웅희 실습코치님', 'M', 'ROLE_USER', NOW());

INSERT IGNORE INTO users (email, password, nickname, gender, role, created_at) 
VALUES ('test3@test3', '$2a$10$ObHOJbsk884Zyix0FYLcxOcfvNG.97mfoopjbGo9qYo3R1Nj9rBcG', '전아현 실습코치님', 'F', 'ROLE_USER', NOW());

-- 2. 테스터 계정 ID 변수 설정
SET @test1_id = (SELECT user_id FROM users WHERE email = 'test1@test1');
SET @test2_id = (SELECT user_id FROM users WHERE email = 'test2@test2');
SET @test3_id = (SELECT user_id FROM users WHERE email = 'test3@test3');

-- 3. 임시 테이블 생성: 분배 대상 clothes_id 미리 계산
-- 남성 상/하의 clothes (ROW_NUMBER로 순위 부여)
CREATE TEMPORARY TABLE temp_men_clothes AS
SELECT clothes_id, rn
FROM (
    SELECT c.clothes_id, 
           ROW_NUMBER() OVER (ORDER BY c.clothes_id) as rn
    FROM clothes c
    JOIN musinsa_products mp ON c.clothes_id = mp.goods_no
    JOIN snap_items_map sim ON mp.id = sim.musinsa_product_id
    JOIN musinsa_snaps ms ON sim.snap_id = ms.snap_id
    JOIN categories cat ON mp.category_id = cat.category_id
    WHERE c.owner_id = 1 
    AND ms.gender = 'MEN'
    AND cat.parent_id IN (2, 3)
    GROUP BY c.clothes_id
) ranked
WHERE rn <= 100;

-- 여성 상/하의 clothes
CREATE TEMPORARY TABLE temp_women_clothes AS
SELECT clothes_id, rn
FROM (
    SELECT c.clothes_id, 
           ROW_NUMBER() OVER (ORDER BY c.clothes_id) as rn
    FROM clothes c
    JOIN musinsa_products mp ON c.clothes_id = mp.goods_no
    JOIN snap_items_map sim ON mp.id = sim.musinsa_product_id
    JOIN musinsa_snaps ms ON sim.snap_id = ms.snap_id
    JOIN categories cat ON mp.category_id = cat.category_id
    WHERE c.owner_id = 1 
    AND ms.gender = 'WOMEN'
    AND cat.parent_id IN (2, 3)
    GROUP BY c.clothes_id
) ranked
WHERE rn <= 50;

-- 4. UPDATE 실행 (임시 테이블 기반)

-- test1 (남성): 1~50번째
UPDATE clothes c
JOIN temp_men_clothes t ON c.clothes_id = t.clothes_id
SET c.owner_id = @test1_id, c.is_private = 1
WHERE t.rn BETWEEN 1 AND 50;

-- test2 (남성): 51~100번째
UPDATE clothes c
JOIN temp_men_clothes t ON c.clothes_id = t.clothes_id
SET c.owner_id = @test2_id, c.is_private = 1
WHERE t.rn BETWEEN 51 AND 100;

-- test3 (여성): 1~50번째
UPDATE clothes c
JOIN temp_women_clothes t ON c.clothes_id = t.clothes_id
SET c.owner_id = @test3_id, c.is_private = 1
WHERE t.rn BETWEEN 1 AND 50;

-- 5. 임시 테이블 삭제
DROP TEMPORARY TABLE IF EXISTS temp_men_clothes;
DROP TEMPORARY TABLE IF EXISTS temp_women_clothes;

--- 실행 결과
-- +----------+------+
-- | owner_id | cnt  |
-- +----------+------+
-- |        1 | 3036 |
-- |        2 |   50 |
-- |        3 |   35 |
-- |        4 |   50 |
-- +----------+------+
---