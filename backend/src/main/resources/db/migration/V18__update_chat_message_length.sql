-- 채팅 메시지 길이 제한 100자 -> 500자로 변경
ALTER TABLE `chat_messages` MODIFY COLUMN `message` VARCHAR(500);
