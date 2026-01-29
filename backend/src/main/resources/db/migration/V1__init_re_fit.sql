-- MySQL dump 10.13  Distrib 8.0.33, for Win64 (x86_64)
--
-- Host: 127.0.0.1    Database: re_fit
-- ------------------------------------------------------
-- Server version	8.0.33

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `added_clothes_images`
--

DROP TABLE IF EXISTS `added_clothes_images`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `added_clothes_images` (
  `image_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `clothes_id` int unsigned NOT NULL,
  `image_url` varchar(2048) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  PRIMARY KEY (`image_id`),
  KEY `fk_added_images_to_clothes_id_idx` (`clothes_id`),
  CONSTRAINT `fk_added_images_to_clothes_id` FOREIGN KEY (`clothes_id`) REFERENCES `clothes` (`clothes_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `added_clothes_images`
--

LOCK TABLES `added_clothes_images` WRITE;
/*!40000 ALTER TABLE `added_clothes_images` DISABLE KEYS */;
/*!40000 ALTER TABLE `added_clothes_images` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `bids`
--

DROP TABLE IF EXISTS `bids`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `bids` (
  `bid_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `sales_info_id` int unsigned NOT NULL,
  `bidder_id` int unsigned NOT NULL,
  `bid_price` int unsigned NOT NULL,
  `created_at` timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`bid_id`),
  KEY `fk_bids_to_user_id_idx` (`bidder_id`),
  KEY `fk_bids_to_sales_info_id_idx` (`sales_info_id`),
  CONSTRAINT `fk_bids_to_sales_info_id` FOREIGN KEY (`sales_info_id`) REFERENCES `sales_infos` (`sales_info_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_bids_to_user_id` FOREIGN KEY (`bidder_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `bids`
--

LOCK TABLES `bids` WRITE;
/*!40000 ALTER TABLE `bids` DISABLE KEYS */;
/*!40000 ALTER TABLE `bids` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `body_types`
--

DROP TABLE IF EXISTS `body_types`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `body_types` (
  `body_type_id` tinyint unsigned NOT NULL AUTO_INCREMENT,
  `body_type` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  PRIMARY KEY (`body_type_id`),
  UNIQUE KEY `body_type_UNIQUE` (`body_type`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `body_types`
--

LOCK TABLES `body_types` WRITE;
/*!40000 ALTER TABLE `body_types` DISABLE KEYS */;
INSERT INTO `body_types` VALUES (3,'근육질 체형'),(1,'마른 체형'),(2,'보통 체형'),(5,'비만 체형'),(4,'통통한 체형');
/*!40000 ALTER TABLE `body_types` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `categories`
--

DROP TABLE IF EXISTS `categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `categories` (
  `category_id` tinyint unsigned NOT NULL AUTO_INCREMENT,
  `category` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `parent_id` tinyint unsigned DEFAULT NULL,
  PRIMARY KEY (`category_id`),
  UNIQUE KEY `category_UNIQUE` (`category`),
  KEY `fk_categories_idx` (`parent_id`),
  CONSTRAINT `fk_categories_to_category_id` FOREIGN KEY (`parent_id`) REFERENCES `categories` (`category_id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `categories`
--

LOCK TABLES `categories` WRITE;
/*!40000 ALTER TABLE `categories` DISABLE KEYS */;
/*!40000 ALTER TABLE `categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `chat_messages`
--

DROP TABLE IF EXISTS `chat_messages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `chat_messages` (
  `message_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `room_id` int unsigned NOT NULL,
  `sender_id` int unsigned NOT NULL,
  `message` text CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci,
  `is_read` tinyint(1) NOT NULL DEFAULT '0',
  `sent_at` timestamp(3) NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`message_id`),
  KEY `fk_chat_messages_to_room_id` (`room_id`),
  KEY `fk_chat_messages_to_user_id` (`sender_id`),
  CONSTRAINT `fk_chat_messages_to_room_id` FOREIGN KEY (`room_id`) REFERENCES `chat_rooms` (`room_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_chat_messages_to_user_id` FOREIGN KEY (`sender_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `chat_messages`
--

LOCK TABLES `chat_messages` WRITE;
/*!40000 ALTER TABLE `chat_messages` DISABLE KEYS */;
/*!40000 ALTER TABLE `chat_messages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `chat_rooms`
--

DROP TABLE IF EXISTS `chat_rooms`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `chat_rooms` (
  `room_id` int unsigned NOT NULL AUTO_INCREMENT,
  `user1_id` int unsigned NOT NULL,
  `user2_id` int unsigned NOT NULL,
  `leave_status` tinyint NOT NULL DEFAULT '0' COMMENT '0(모두 참여 상태), 1(1번 유저 나간 상태), 2(2번 유저 나간 상태), 3(모두 나간 상태)',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`room_id`),
  UNIQUE KEY `uk_users` (`user1_id`,`user2_id`),
  KEY `fk_user2_id_to_user_id` (`user2_id`),
  CONSTRAINT `fk_user1_id_to_user_id` FOREIGN KEY (`user1_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_user2_id_to_user_id` FOREIGN KEY (`user2_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `chat_rooms`
--

LOCK TABLES `chat_rooms` WRITE;
/*!40000 ALTER TABLE `chat_rooms` DISABLE KEYS */;
/*!40000 ALTER TABLE `chat_rooms` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `clothes`
--

DROP TABLE IF EXISTS `clothes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `clothes` (
  `clothes_id` int unsigned NOT NULL AUTO_INCREMENT,
  `owner_id` int unsigned NOT NULL,
  `product_name` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci DEFAULT NULL,
  `category_id` tinyint unsigned NOT NULL,
  `size` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci DEFAULT NULL,
  `purchase_price` int unsigned DEFAULT NULL,
  `purchased_at` timestamp NULL DEFAULT NULL,
  `image_url` varchar(2048) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `wishlist_count` int unsigned NOT NULL DEFAULT '0',
  `is_private` tinyint(1) NOT NULL DEFAULT '0' COMMENT '0: 공개, 1: 비공개',
  `embedding` json DEFAULT NULL COMMENT '유저 이미지 벡터 데이터',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`clothes_id`),
  KEY `fk_user_id_idx` (`owner_id`),
  KEY `fk_clothes_to_category_id_idx` (`category_id`),
  KEY `idx_is_private` (`is_private`),
  CONSTRAINT `fk_clothes_to_category_id` FOREIGN KEY (`category_id`) REFERENCES `categories` (`category_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_clothes_to_user_id` FOREIGN KEY (`owner_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `clothes`
--

LOCK TABLES `clothes` WRITE;
/*!40000 ALTER TABLE `clothes` DISABLE KEYS */;
/*!40000 ALTER TABLE `clothes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `clothes_musinsa_matches`
--

DROP TABLE IF EXISTS `clothes_musinsa_matches`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `clothes_musinsa_matches` (
  `clothes_id` int unsigned NOT NULL,
  `musinsa_product_id` int unsigned NOT NULL,
  `similarity_score` float DEFAULT NULL COMMENT '유사도 점수 (예: 0.95)',
  `rank` tinyint unsigned DEFAULT NULL,
  PRIMARY KEY (`clothes_id`,`musinsa_product_id`),
  KEY `fk_match_musinsa_idx` (`musinsa_product_id`),
  CONSTRAINT `fk_match_to_clothes` FOREIGN KEY (`clothes_id`) REFERENCES `clothes` (`clothes_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_match_to_musinsa` FOREIGN KEY (`musinsa_product_id`) REFERENCES `musinsa_products` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `clothes_musinsa_matches`
--

LOCK TABLES `clothes_musinsa_matches` WRITE;
/*!40000 ALTER TABLE `clothes_musinsa_matches` DISABLE KEYS */;
/*!40000 ALTER TABLE `clothes_musinsa_matches` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `clothes_styles`
--

DROP TABLE IF EXISTS `clothes_styles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `clothes_styles` (
  `clothes_id` int unsigned NOT NULL,
  `style_id` tinyint unsigned NOT NULL,
  PRIMARY KEY (`clothes_id`,`style_id`),
  KEY `fk_clothes_styles_to_style_id_idx` (`style_id`),
  CONSTRAINT `fk_clothes_styles_to_clothes_id` FOREIGN KEY (`clothes_id`) REFERENCES `clothes` (`clothes_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_clothes_styles_to_style_id` FOREIGN KEY (`style_id`) REFERENCES `styles` (`style_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `clothes_styles`
--

LOCK TABLES `clothes_styles` WRITE;
/*!40000 ALTER TABLE `clothes_styles` DISABLE KEYS */;
/*!40000 ALTER TABLE `clothes_styles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `musinsa_products`
--

DROP TABLE IF EXISTS `musinsa_products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `musinsa_products` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `goods_no` int NOT NULL COMMENT '무신사 고유 상품 ID',
  `product_name` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `brand` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `price` int unsigned NOT NULL,
  `category_id` tinyint unsigned DEFAULT NULL,
  `image_url` varchar(2048) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL COMMENT '무신사 대표 이미지',
  `embedding` json DEFAULT NULL COMMENT 'AI 검색용 벡터 데이터 (Chroma DB 백업용)',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_goods_no` (`goods_no`),
  KEY `fk_musinsa_products_category_idx` (`category_id`),
  CONSTRAINT `fk_musinsa_products_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`category_id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `musinsa_products`
--

LOCK TABLES `musinsa_products` WRITE;
/*!40000 ALTER TABLE `musinsa_products` DISABLE KEYS */;
/*!40000 ALTER TABLE `musinsa_products` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `musinsa_snaps`
--

DROP TABLE IF EXISTS `musinsa_snaps`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `musinsa_snaps` (
  `snap_id` bigint unsigned NOT NULL,
  `url` varchar(2048) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `gender` enum('MEN','WOMEN') CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `height` int unsigned DEFAULT NULL,
  `weight` int unsigned DEFAULT NULL,
  `model_spec` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL COMMENT '모델 스펙 텍스트 원본',
  `tags` json DEFAULT NULL COMMENT '스타일 태그 리스트 (JSON)',
  `image_urls` json DEFAULT NULL COMMENT '스냅 상세 이미지 리스트 (JSON)',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`snap_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `musinsa_snaps`
--

LOCK TABLES `musinsa_snaps` WRITE;
/*!40000 ALTER TABLE `musinsa_snaps` DISABLE KEYS */;
/*!40000 ALTER TABLE `musinsa_snaps` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `purchase_requests`
--

DROP TABLE IF EXISTS `purchase_requests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `purchase_requests` (
  `request_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `clothes_id` int unsigned NOT NULL,
  `offer_id` int unsigned NOT NULL,
  `offer_price` int unsigned NOT NULL COMMENT '제안 가격',
  PRIMARY KEY (`request_id`),
  KEY `fk_purchase_requests_to_clothes_id_idx` (`clothes_id`),
  KEY `fk_purchase_requests_to_user_id_idx` (`offer_id`),
  CONSTRAINT `fk_purchase_requests_to_clothes_id` FOREIGN KEY (`clothes_id`) REFERENCES `clothes` (`clothes_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_purchase_requests_to_user_id` FOREIGN KEY (`offer_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='구매 희망 요청 테이블';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `purchase_requests`
--

LOCK TABLES `purchase_requests` WRITE;
/*!40000 ALTER TABLE `purchase_requests` DISABLE KEYS */;
/*!40000 ALTER TABLE `purchase_requests` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sales_infos`
--

DROP TABLE IF EXISTS `sales_infos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sales_infos` (
  `sales_info_id` int unsigned NOT NULL AUTO_INCREMENT,
  `clothes_id` int unsigned NOT NULL,
  `price` int unsigned DEFAULT NULL COMMENT '보유자가 설정하는 판매 희망 가격',
  `description` text CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci,
  `is_bidding` tinyint NOT NULL DEFAULT '0',
  `current_bid` int unsigned DEFAULT NULL,
  `minimum_bid` int unsigned DEFAULT NULL,
  `bid_count` int unsigned DEFAULT NULL,
  `auction_end_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`sales_info_id`),
  KEY `fk_sales_infos_to_clothes_id_idx` (`clothes_id`),
  CONSTRAINT `fk_sales_infos_to_clothes_id` FOREIGN KEY (`clothes_id`) REFERENCES `clothes` (`clothes_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sales_infos`
--

LOCK TABLES `sales_infos` WRITE;
/*!40000 ALTER TABLE `sales_infos` DISABLE KEYS */;
/*!40000 ALTER TABLE `sales_infos` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `snap_items_map`
--

DROP TABLE IF EXISTS `snap_items_map`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `snap_items_map` (
  `snap_id` bigint unsigned NOT NULL,
  `musinsa_product_id` int unsigned NOT NULL,
  PRIMARY KEY (`snap_id`,`musinsa_product_id`),
  KEY `fk_map_musinsa_product_idx` (`musinsa_product_id`),
  CONSTRAINT `fk_map_to_product` FOREIGN KEY (`musinsa_product_id`) REFERENCES `musinsa_products` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_map_to_snap` FOREIGN KEY (`snap_id`) REFERENCES `musinsa_snaps` (`snap_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `snap_items_map`
--

LOCK TABLES `snap_items_map` WRITE;
/*!40000 ALTER TABLE `snap_items_map` DISABLE KEYS */;
/*!40000 ALTER TABLE `snap_items_map` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `styles`
--

DROP TABLE IF EXISTS `styles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `styles` (
  `style_id` tinyint unsigned NOT NULL AUTO_INCREMENT,
  `style` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  PRIMARY KEY (`style_id`),
  UNIQUE KEY `style_name_UNIQUE` (`style`)
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `styles`
--

LOCK TABLES `styles` WRITE;
/*!40000 ALTER TABLE `styles` DISABLE KEYS */;
INSERT INTO `styles` VALUES (4,'걸리시'),(11,'고프코어'),(12,'레트로'),(6,'로맨틱'),(14,'리조트'),(3,'미니멀'),(2,'스트릿'),(5,'스포티'),(8,'시크'),(10,'시티보이'),(15,'에스닉'),(9,'워크웨어'),(1,'캐주얼'),(7,'클래식'),(13,'프레피');
/*!40000 ALTER TABLE `styles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `trades`
--

DROP TABLE IF EXISTS `trades`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `trades` (
  `trade_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `seller_id` int unsigned DEFAULT NULL,
  `buyer_id` int unsigned DEFAULT NULL,
  `seller_confirm` tinyint NOT NULL DEFAULT '0' COMMENT '판매자측 거래 완료 컨펌',
  `buyer_confirm` tinyint NOT NULL DEFAULT '0' COMMENT '구매자측 거래 완료 컨펌',
  `price` int unsigned NOT NULL,
  `trade_type` enum('FIXED','AUCTION') CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL COMMENT 'FIXED(즉시 구매)\nAUCTION(경매)',
  `status` enum('TRADING','CONFIRMED','CANCELED') CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'TRADING' COMMENT 'TRADING(거래 진행 중)\nCONFIRMED(거래 완료, 양측 거래 컨펌 확인된 상태)\nCANCELED(거래 취소)',
  `trade_confirmed_at` timestamp NULL DEFAULT NULL,
  `image_url` varchar(2048) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `product_name` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `size` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  PRIMARY KEY (`trade_id`),
  KEY `fk_seller_id_to_user_id_idx` (`seller_id`),
  KEY `fk_buyer_id_to_user_id_idx` (`buyer_id`),
  CONSTRAINT `fk_buyer_id_to_user_id` FOREIGN KEY (`buyer_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_seller_id_to_user_id` FOREIGN KEY (`seller_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `trades`
--

LOCK TABLES `trades` WRITE;
/*!40000 ALTER TABLE `trades` DISABLE KEYS */;
/*!40000 ALTER TABLE `trades` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50003 TRIGGER `trg_trades_confirm_check` BEFORE UPDATE ON `trades` FOR EACH ROW BEGIN
    -- 판매자와 구매자 모두 confirm 값이 1인 경우 확인
    IF NEW.seller_confirm = 1 AND NEW.buyer_confirm = 1 THEN
        SET NEW.status = 'CONFIRMED';
        SET NEW.trade_confirmed_at = NOW();
    END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `user_preference_styles`
--

DROP TABLE IF EXISTS `user_preference_styles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_preference_styles` (
  `user_id` int unsigned NOT NULL,
  `style_id` tinyint unsigned NOT NULL,
  PRIMARY KEY (`user_id`,`style_id`),
  KEY `fk_style_id_idx` (`style_id`),
  CONSTRAINT `fk_user_preference_style_to_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_user_preference_styles_to_style_id` FOREIGN KEY (`style_id`) REFERENCES `styles` (`style_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_preference_styles`
--

LOCK TABLES `user_preference_styles` WRITE;
/*!40000 ALTER TABLE `user_preference_styles` DISABLE KEYS */;
/*!40000 ALTER TABLE `user_preference_styles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `user_id` int unsigned NOT NULL AUTO_INCREMENT,
  `email` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `password` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `nickname` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL,
  `gender` enum('M','F') CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `height` float unsigned DEFAULT NULL,
  `weight` float unsigned DEFAULT NULL,
  `body_type_id` tinyint unsigned DEFAULT NULL,
  `avatar_url` varchar(2048) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'https://refit-image-bucket.s3.ap-northeast-2.amazonaws.com/refit/image/avatars/M2.png',
  `role` enum('ROLE_USER','ROLE_ADMIN') CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL DEFAULT 'ROLE_USER',
  `provider` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `provider_id` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `email_UNIQUE` (`email`),
  UNIQUE KEY `nickname_UNIQUE` (`nickname`),
  UNIQUE KEY `provider_id_UNIQUE` (`provider_id`),
  KEY `fk_body_type_id_idx` (`body_type_id`),
  CONSTRAINT `fk_users_to_body_type_id` FOREIGN KEY (`body_type_id`) REFERENCES `body_types` (`body_type_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `wishlists`
--

DROP TABLE IF EXISTS `wishlists`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `wishlists` (
  `wishlist_id` int unsigned NOT NULL AUTO_INCREMENT,
  `user_id` int unsigned NOT NULL,
  `clothes_id` int unsigned NOT NULL,
  PRIMARY KEY (`wishlist_id`),
  UNIQUE KEY `uk_user_clothes` (`user_id`,`clothes_id`),
  KEY `fk_wishlists_to_clothes_id` (`clothes_id`),
  CONSTRAINT `fk_wishlists_to_clothes_id` FOREIGN KEY (`clothes_id`) REFERENCES `clothes` (`clothes_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_wishlists_to_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `wishlists`
--

LOCK TABLES `wishlists` WRITE;
/*!40000 ALTER TABLE `wishlists` DISABLE KEYS */;
/*!40000 ALTER TABLE `wishlists` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping events for database 're_fit'
--
/*!50106 SET @save_time_zone= @@TIME_ZONE */ ;
/*!50106 DROP EVENT IF EXISTS `auto_close_auction` */;
DELIMITER ;;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;;
/*!50003 SET character_set_client  = utf8mb4 */ ;;
/*!50003 SET character_set_results = utf8mb4 */ ;;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;;
/*!50003 SET @saved_time_zone      = @@time_zone */ ;;
/*!50003 SET time_zone             = 'SYSTEM' */ ;;
/*!50106 CREATE*/ /*!50106 EVENT `auto_close_auction` ON SCHEDULE EVERY 1 MINUTE STARTS '2026-01-23 20:52:23' ON COMPLETION NOT PRESERVE ENABLE DO UPDATE sales_infos
  SET is_bidding = 0
  WHERE auction_end_at < NOW() AND is_bidding = 1 */ ;;
/*!50003 SET time_zone             = @saved_time_zone */ ;;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;;
/*!50003 SET character_set_client  = @saved_cs_client */ ;;
/*!50003 SET character_set_results = @saved_cs_results */ ;;
/*!50003 SET collation_connection  = @saved_col_connection */ ;;
DELIMITER ;
/*!50106 SET TIME_ZONE= @save_time_zone */ ;

--
-- Dumping routines for database 're_fit'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-01-24  0:50:41
