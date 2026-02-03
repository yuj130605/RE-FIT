-- ChatMessage message length limit (100)
ALTER TABLE `chat_messages` MODIFY COLUMN `message` VARCHAR(100);

-- SalesInfo description length limit (1000)
ALTER TABLE `sales_infos` MODIFY COLUMN `description` VARCHAR(1000);
