-- 닉네임 길이 10자로 제한
ALTER TABLE `users` MODIFY COLUMN `nickname` VARCHAR(10) NULL;
