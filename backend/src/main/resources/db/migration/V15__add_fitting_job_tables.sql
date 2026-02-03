-- 피팅 작업 테이블
CREATE TABLE fitting_job (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id INT UNSIGNED NOT NULL,
    avatar_url VARCHAR(500) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    result_url VARCHAR(500),
    error_message VARCHAR(500),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE
);

-- 피팅에 사용된 옷 중간 테이블
CREATE TABLE fitting_job_clothes (
    fitting_job_id BIGINT NOT NULL,
    clothes_id INT UNSIGNED NOT NULL,
    PRIMARY KEY (fitting_job_id, clothes_id),
    FOREIGN KEY (fitting_job_id) REFERENCES fitting_job (id) ON DELETE CASCADE,
    FOREIGN KEY (clothes_id) REFERENCES clothes (clothes_id) ON DELETE CASCADE
);

-- 인덱스
CREATE INDEX idx_fitting_job_user_id ON fitting_job (user_id);

CREATE INDEX idx_fitting_job_status ON fitting_job (status);