-- MySQL dump 10.13  Distrib 8.0.19, for Win64 (x86_64)
--
-- Host: localhost    Database: cottonallday
-- ------------------------------------------------------
-- Server version	8.4.4

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `categories`
--

DROP TABLE IF EXISTS `categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `categories` (
  `CategoryID` int NOT NULL AUTO_INCREMENT,
  `CategoryName` varchar(100) NOT NULL,
  `Description` text,
  PRIMARY KEY (`CategoryID`),
  UNIQUE KEY `CategoryName` (`CategoryName`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `categories`
--

LOCK TABLES `categories` WRITE;
/*!40000 ALTER TABLE `categories` DISABLE KEYS */;
INSERT INTO `categories` VALUES (1,'Apparel','เสื้อผ้าและเครื่องแต่งกาย'),(2,'Bags & Accessories','กระเป๋าและเครื่องประดับต่างๆ รวมถึงหมวกและเครื่องประดับผม');
/*!40000 ALTER TABLE `categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `customers`
--

DROP TABLE IF EXISTS `customers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `customers` (
  `CustomerID` int NOT NULL AUTO_INCREMENT,
  `CustomerName` varchar(255) NOT NULL,
  `ContactPerson` varchar(100) DEFAULT NULL,
  `PhoneNumber` varchar(20) DEFAULT NULL,
  `Email` varchar(100) DEFAULT NULL,
  `Address` text,
  `IsActive` tinyint(1) DEFAULT '1',
  `UpdatedAt` datetime DEFAULT NULL,
  PRIMARY KEY (`CustomerID`),
  UNIQUE KEY `Email` (`Email`)
) ENGINE=InnoDB AUTO_INCREMENT=23 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `customers`
--

LOCK TABLES `customers` WRITE;
/*!40000 ALTER TABLE `customers` DISABLE KEYS */;
INSERT INTO `customers` VALUES (1,'ไก่',NULL,'0988277188',NULL,NULL,0,'2025-10-29 14:28:25'),(2,'คุณอยากขาย',NULL,'0638713126','aa@gmail.com',NULL,1,'2025-10-27 07:15:22'),(3,'บริษัทอัปเดต','คุณสมศรี ใหม่ดี','0819998888','update.company@example.com','99/9 อาคารใหม่เอี่ยม ถนนวิวัฒนา เขตคลองเตย กรุงเทพฯ 10110',0,'2025-10-19 17:05:38'),(4,'dd',NULL,'03654123','dd@gmail.com',NULL,0,'2025-10-27 15:12:59'),(5,'jomjam suh',NULL,'0638713127','jj@gmail.com',NULL,0,'2025-10-28 16:38:31'),(6,'jomjam suh',NULL,'0638713128','ss@gmail.com',NULL,0,'2025-10-29 14:22:17'),(7,'aa',NULL,'0638713129','al@gmail.com',NULL,0,'2025-10-27 16:55:58'),(8,'G5 รุ้งฟ้า วิลัยทอง',NULL,'0638713120','gr@gmail.com',NULL,0,'2025-10-29 14:14:16'),(9,'admin',NULL,'0938713126','ad@gmail.com',NULL,1,'2025-10-27 07:18:38'),(10,'orathai wilaithong',NULL,'0638713726','ar@gmail.com',NULL,0,'2025-10-27 16:48:45'),(11,'mn',NULL,'0638713176','mn@gmail.com',NULL,0,'2025-10-29 14:04:31'),(12,'jah',NULL,'0638013126','jah@gmail.com',NULL,0,'2025-10-29 14:23:24'),(13,'yu',NULL,'0630713126','yu@gmail.com',NULL,0,'2025-10-29 14:27:26'),(14,'บริษัท',NULL,'06387131111','newcompany.company@example.com','99/9 อาคารใหม่เอี่ยม ถนนวิวัฒนา เขตคลองเตย กรุงเทพฯ 10110',1,'2025-10-27 10:06:41'),(15,'dolly',NULL,'09858888','dol@gmail.com',NULL,0,'2025-10-29 14:28:39'),(16,'jomjam suh',NULL,'0666986574','jom@gmail.com',NULL,0,'2025-10-29 14:21:19'),(17,'jomjam suh',NULL,'0987456','oo@gmail.com',NULL,1,'2025-10-29 07:40:28'),(19,'dol',NULL,'065412398','doll@gmail.com',NULL,1,'2025-10-29 07:41:00'),(20,'fon',NULL,'06354987','fon@gmail.com',NULL,1,'2025-10-29 08:28:56'),(21,'joy',NULL,'06354','joy@gmail.com',NULL,1,'2025-10-29 08:29:50'),(22,'Test Customer Fixed 1234','-','0812345678','test.customer.fixed.1234@example.com','-',1,'2025-10-29 21:31:34');
/*!40000 ALTER TABLE `customers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inventory`
--

DROP TABLE IF EXISTS `inventory`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inventory` (
  `InventoryID` int NOT NULL AUTO_INCREMENT,
  `VariantID` int NOT NULL,
  `QuantityOnHand` int NOT NULL DEFAULT '0',
  `LocationID` int DEFAULT NULL,
  `LastUpdated` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`InventoryID`),
  UNIQUE KEY `VariantID` (`VariantID`,`LocationID`),
  KEY `LocationID` (`LocationID`),
  CONSTRAINT `inventory_ibfk_1` FOREIGN KEY (`VariantID`) REFERENCES `productvariants` (`VariantID`),
  CONSTRAINT `inventory_ibfk_2` FOREIGN KEY (`LocationID`) REFERENCES `locations` (`LocationID`)
) ENGINE=InnoDB AUTO_INCREMENT=116 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inventory`
--

LOCK TABLES `inventory` WRITE;
/*!40000 ALTER TABLE `inventory` DISABLE KEYS */;
INSERT INTO `inventory` VALUES (1,1,100,2,'2025-10-30 14:23:19'),(2,2,109,2,'2025-10-28 21:37:50'),(3,3,80,2,'2025-10-29 20:44:55'),(4,4,104,2,'2025-10-29 05:05:38'),(5,5,50,2,'2025-10-28 17:39:58'),(6,6,93,2,'2025-10-30 01:48:35'),(7,7,88,2,'2025-10-30 01:40:30'),(8,8,90,2,'2025-10-28 16:19:49'),(9,9,98,2,'2025-10-30 01:40:56'),(10,10,100,2,'2025-09-16 22:48:15'),(11,11,98,2,'2025-10-28 16:48:28'),(12,12,100,2,'2025-09-16 22:48:15'),(13,13,98,2,'2025-10-29 20:43:46'),(14,14,100,2,'2025-09-16 22:48:15'),(15,15,76,2,'2025-10-29 05:31:57'),(16,16,100,2,'2025-09-16 22:48:15'),(17,17,100,2,'2025-09-16 22:48:15'),(18,18,100,2,'2025-09-16 22:48:15'),(19,19,95,2,'2025-10-28 22:30:51'),(20,20,100,2,'2025-09-16 22:48:15'),(21,21,100,2,'2025-09-16 22:48:15'),(22,22,100,2,'2025-09-16 22:48:15'),(23,23,100,2,'2025-09-16 22:48:15'),(24,24,100,2,'2025-09-16 22:48:15'),(25,25,97,2,'2025-10-29 04:04:13'),(26,26,100,2,'2025-09-16 22:48:15'),(27,27,100,2,'2025-09-16 22:48:15'),(28,28,100,2,'2025-09-16 22:48:15'),(29,29,0,2,'2025-10-28 17:36:57'),(30,30,100,2,'2025-09-16 22:48:15'),(31,31,100,2,'2025-09-16 22:48:15'),(32,32,100,2,'2025-09-16 22:48:15'),(33,33,108,2,'2025-10-28 16:47:31'),(34,34,99,2,'2025-10-28 16:47:31'),(35,35,99,2,'2025-10-28 16:47:31'),(38,38,60,2,'2025-07-31 22:22:46'),(41,41,60,2,'2025-09-16 22:48:15'),(43,43,95,2,'2025-10-28 19:37:41'),(44,128,74,2,'2025-10-28 17:45:47'),(45,127,100,2,'2025-10-28 17:46:21'),(46,129,90,2,'2025-10-30 15:11:26'),(47,130,50,2,'2025-10-30 17:03:06'),(48,131,50,2,'2025-10-30 17:05:56'),(49,132,50,2,'2025-10-30 17:08:36'),(50,133,50,2,'2025-10-30 17:11:22'),(51,134,50,2,'2025-10-31 02:01:01'),(52,135,50,2,'2025-10-31 02:18:44'),(53,136,50,2,'2025-10-31 02:23:49'),(54,137,50,2,'2025-10-31 02:30:11'),(55,138,50,2,'2025-10-31 02:49:15'),(56,139,50,2,'2025-10-31 02:58:04'),(57,140,50,2,'2025-10-31 04:01:08'),(58,141,50,2,'2025-10-31 04:11:55'),(59,142,50,2,'2025-10-31 05:14:17'),(60,143,50,2,'2025-10-31 05:21:44'),(61,144,50,2,'2025-10-31 06:07:15'),(62,145,50,2,'2025-10-31 07:10:33'),(63,146,50,2,'2025-10-31 07:13:21'),(64,147,50,2,'2025-10-31 07:22:12'),(65,148,50,2,'2025-10-31 07:34:03'),(66,149,50,2,'2025-10-31 07:56:12'),(67,150,50,2,'2025-10-31 08:12:12'),(68,151,50,2,'2025-10-31 08:13:10'),(69,152,50,2,'2025-10-31 08:15:07'),(70,153,50,2,'2025-10-31 08:24:33'),(71,154,50,2,'2025-10-31 08:38:43'),(72,155,50,2,'2025-10-31 12:26:57'),(73,156,50,2,'2025-10-31 13:00:15'),(74,157,50,2,'2025-10-31 14:16:16'),(75,158,50,2,'2025-10-31 14:17:23'),(76,159,50,2,'2025-10-31 14:18:24'),(77,160,50,2,'2025-10-31 14:22:24'),(78,161,50,2,'2025-10-31 14:29:26'),(79,162,50,2,'2025-10-31 14:30:47'),(80,163,50,2,'2025-10-31 14:39:29'),(81,164,50,2,'2025-10-31 14:48:57'),(82,165,50,2,'2025-10-31 15:22:49'),(83,166,50,2,'2025-10-31 15:35:20'),(84,167,50,2,'2025-10-31 16:01:44'),(85,168,50,2,'2025-10-31 16:08:50'),(86,169,50,2,'2025-10-31 16:10:29'),(87,170,50,2,'2025-10-31 16:15:20'),(88,171,50,2,'2025-10-31 16:28:34'),(89,172,50,2,'2025-10-31 16:50:11'),(90,173,50,2,'2025-10-31 16:51:02'),(91,174,50,2,'2025-10-31 16:52:08'),(92,175,50,2,'2025-10-31 16:52:44'),(93,176,50,2,'2025-10-31 16:58:50'),(94,177,50,2,'2025-10-31 17:00:31'),(95,178,50,2,'2025-10-31 17:05:42'),(96,179,50,2,'2025-10-31 17:05:44'),(97,180,50,2,'2025-10-31 17:08:28'),(98,181,50,2,'2025-10-31 17:08:41'),(99,182,50,2,'2025-10-31 17:13:44'),(100,183,50,2,'2025-10-31 17:13:58'),(101,184,50,2,'2025-10-31 17:22:44'),(102,185,50,2,'2025-10-31 17:22:57'),(103,186,50,2,'2025-10-31 17:28:28'),(104,187,50,2,'2025-10-31 17:28:31'),(105,188,50,2,'2025-10-31 17:28:43'),(106,189,50,2,'2025-10-31 17:30:31'),(107,190,50,2,'2025-10-31 17:30:44'),(108,191,50,2,'2025-10-31 17:35:57'),(109,192,50,2,'2025-10-31 17:36:06'),(110,193,50,2,'2025-10-31 17:37:20'),(111,194,50,2,'2025-10-31 17:37:28'),(112,195,50,2,'2025-10-31 17:37:58'),(113,196,50,2,'2025-10-31 17:38:00'),(114,197,50,2,'2025-10-31 17:42:23'),(115,198,50,2,'2025-10-31 17:42:26');
/*!40000 ALTER TABLE `inventory` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `locations`
--

DROP TABLE IF EXISTS `locations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `locations` (
  `LocationID` int NOT NULL AUTO_INCREMENT,
  `LocationName` varchar(100) NOT NULL,
  `Description` text,
  PRIMARY KEY (`LocationID`),
  UNIQUE KEY `LocationName` (`LocationName`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `locations`
--

LOCK TABLES `locations` WRITE;
/*!40000 ALTER TABLE `locations` DISABLE KEYS */;
INSERT INTO `locations` VALUES (1,'Main Warehouse','คลังสินค้าหลัก'),(2,'ภมูิแพผ้าไทย','ปราจีนบุรี');
/*!40000 ALTER TABLE `locations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `products`
--

DROP TABLE IF EXISTS `products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `products` (
  `ProductID` int NOT NULL AUTO_INCREMENT,
  `ProductName` varchar(255) NOT NULL,
  `Description` text,
  `CategoryID` int DEFAULT NULL,
  `SupplierID` int DEFAULT NULL,
  `IsActive` tinyint(1) DEFAULT '1',
  PRIMARY KEY (`ProductID`),
  KEY `CategoryID` (`CategoryID`),
  KEY `SupplierID` (`SupplierID`),
  CONSTRAINT `products_ibfk_1` FOREIGN KEY (`CategoryID`) REFERENCES `categories` (`CategoryID`),
  CONSTRAINT `products_ibfk_2` FOREIGN KEY (`SupplierID`) REFERENCES `suppliers` (`SupplierID`)
) ENGINE=InnoDB AUTO_INCREMENT=199 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `products`
--

LOCK TABLES `products` WRITE;
/*!40000 ALTER TABLE `products` DISABLE KEYS */;
INSERT INTO `products` VALUES (1,'กางเกงต่อปลายขา(แก้ไข04)','เสื้อยืดคอกลมสีแดง ทำจากผ้าฝ้าย001',1,1,0),(2,'กางเกงสม็อคหลัง','กางเกงที่ใส่สบายด้วยยางยืดด้านหลัง',1,2,0),(3,'กางเกงขาจั๊มครึ่ง','กางเกงขาจั๊มสไตล์ครึ่งข้อ',1,2,1),(4,'กระโปรงผ้าต่อ','กระโปรงดีไซน์ผ้าต่อ',1,2,0),(5,'เสื้อผ้าต่อคอตั้ง','เสื้อคอตั้งดีไซน์ผ้าต่อ',1,2,1),(6,'เสื้อผ้าต่อคอกลม','เสื้อคอกลมดีไซน์ผ้าต่อ',1,2,1),(7,'เสื้อฮู้ด','เสื้อฮู้ดแฟชั่น',1,2,1),(8,'เดรสสายเดี่ยว','เดรสสายเดี่ยวสวมใส่สบาย',1,2,1),(9,'เดรสเอี๊ยม','เดรสเอี๊ยมดีไซน์น่ารัก',1,2,1),(10,'กระเป๋าสะพายสายเชือก','กระเป๋าสะพายพร้อมสายเชือก',2,1,1),(11,'กระเป๋าโทรศัพท์','กระเป๋าสำหรับใส่โทรศัพท์',2,1,1),(12,'กระเป๋าโทรศัพท์คล้องคอ','กระเป๋าโทรศัพท์พร้อมสายคล้องคอ',2,1,1),(13,'กระเป๋ารุ่น tote ผ้าต่อ','กระเป๋าโท้ทดีไซน์ผ้าต่อ',2,1,1),(14,'กระเป๋าย่ามทูโทน','กระเป๋าย่ามดีไซน์ทูโทน',2,1,1),(15,'กระเป๋าแว่น','กระเป๋าสำหรับใส่แว่น',2,1,1),(16,'Key cover','ที่หุ้มกุญแจ',2,1,1),(17,'กระเป๋าจิ๋ว','กระเป๋าขนาดเล็ก',2,1,1),(18,'กระเป๋ารุ่น CD','กระเป๋าดีไซน์ซีดี',2,1,1),(19,'กระเป๋าคล้องแขนกระดุมเหล็ก','กระเป๋าคล้องแขนพร้อมกระดุมเหล็ก',2,1,1),(20,'กระเป๋าใส่โทรศัพท์รุ่นซิป','กระเป๋าโทรศัพท์มีซิป',2,1,1),(21,'กระเป๋าย่ามเล็ก ปัก กขค','กระเป๋าย่ามขนาดเล็กปักลาย กขค',2,1,1),(22,'กระเป๋าย่ามยาว ปัก กขค','กระเป๋าย่ามขนาดยาวปักลาย กขค',2,1,1),(23,'กระเป๋าเหรียญ ปัก กขค','กระเป๋าใส่เหรียญปักลาย กขค',2,1,1),(24,'คล้องไหล่ปักดอกไม้','กระเป๋าสะพายไหล่ปักลายดอกไม้',2,1,1),(25,'หูหิ้วปักดอกไม้','กระเป๋าหูหิ้วปักลายดอกไม้',2,1,1),(26,'กระเป๋าสามเหลี่ยม','กระเป๋าดีไซน์สามเหลี่ยม',2,1,1),(27,'กระเป๋าหูรูด','กระเป๋าดีไซน์หูรูด',2,1,1),(28,'กระเป๋าผ้าอินเดียเล็ก','กระเป๋าผ้าลายอินเดียขนาดเล็ก',2,1,1),(29,'กระเป๋าผ้าอินเดียใหญ่','กระเป๋าผ้าลายอินเดียขนาดใหญ่',2,1,1),(30,'กระเป๋าน้องไข่','กระเป๋ารูปทรงน้องไข่',2,1,1),(31,'กระเป๋าผ้าทอ','กระเป๋าที่ทำจากผ้าทอ',2,1,1),(32,'หมวกผ้าต่อ','หมวกดีไซน์ผ้าต่อ',2,1,1),(33,'ยางรัดผม','ยางรัดผมแฟชั่น',2,2,1),(34,'คาดผมผ้าทอ','ที่คาดผมผ้าทอ',2,2,1),(35,'กิ้ฟติดผม','กิ้ฟติดผมแฟชั่น',2,2,1),(36,'กางเกงต่อปลายขา','เสื้อยืดคอกลมสีแดง ทำจากผ้าฝ้าย 100%',1,1,1),(37,'กางเกงต่อปลายขา','เสื้อยืดคอกลมสีแดง ทำจากผ้าฝ้าย 100%',1,1,1),(41,'กางเกงต่อปลายขาแก้ไข05','เสื้อยืดคอกลมสีแดง ทำจากผ้าฝ้าย 100%',1,2,1),(42,'กางเกงต่อปลายขาแก้ไข05','เสื้อยืดคอกลมสีแดง ทำจากผ้าฝ้าย 100%',1,2,1),(44,'กางเกงต่อปลายขา(3xl)','กางเกง ทำจากผ้าฝ้าย 100%',1,1,0),(46,'เคส','',2,1,1),(127,'127','',1,2,1),(128,'เสื้อตุ๊กตา','',1,2,0),(129,'เคสไอแพด','',2,2,1),(130,'สินค้าใหม่_13208','',1,NULL,1),(131,'สินค้าแก้ไขแล้ว_73407','',1,NULL,1),(132,'สินค้าแก้ไขแล้ว_66163','',1,NULL,1),(133,'สินค้าแก้ไขแล้ว_86166','',1,NULL,1),(134,'สินค้าแก้ไขแล้ว_83880','',1,NULL,0),(135,'สินค้าแก้ไขแล้ว_22324','',1,NULL,0),(136,'สินค้าแก้ไขแล้ว_90134','',1,NULL,0),(137,'สินค้าแก้ไขแล้ว_29105','',1,NULL,0),(138,'สินค้าแก้ไขแล้ว_86337','',1,NULL,0),(139,'สินค้าแก้ไขแล้ว_55083','',1,NULL,0),(140,'สินค้าแก้ไขแล้ว_52420','',1,NULL,0),(141,'สินค้าแก้ไขแล้ว_34564','',1,NULL,0),(142,'สินค้าแก้ไขแล้ว_47547','',1,NULL,0),(143,'สินค้าแก้ไขแล้ว_93341','',1,NULL,0),(144,'สินค้าแก้ไขแล้ว_25619','',1,NULL,0),(145,'สินค้าแก้ไขแล้ว_13825','',1,NULL,0),(146,'สินค้าแก้ไขแล้ว_84820','',1,NULL,0),(147,'สินค้าแก้ไขแล้ว_92410','',1,NULL,0),(148,'สินค้าแก้ไขแล้ว_62329','',1,NULL,0),(149,'สินค้าแก้ไขแล้ว_51123','',1,NULL,0),(150,'สินค้าแก้ไขแล้ว_77196','',1,NULL,0),(151,'สินค้าแก้ไขแล้ว_87097','',1,NULL,0),(152,'สินค้าแก้ไขแล้ว_85061','',1,NULL,0),(153,'สินค้าแก้ไขแล้ว_70775','',1,NULL,0),(154,'สินค้าแก้ไขแล้ว_28455','',1,NULL,0),(155,'สินค้าแก้ไขแล้ว_78586','',1,NULL,0),(156,'สินค้าแก้ไขแล้ว_46766','',1,NULL,0),(157,'สินค้าแก้ไขแล้ว_23928','',1,NULL,0),(158,'สินค้าแก้ไขแล้ว_88867','',1,NULL,0),(159,'สินค้าแก้ไขแล้ว_44176','',1,NULL,0),(160,'สินค้าแก้ไขแล้ว_20428','',1,NULL,0),(161,'สินค้าแก้ไขแล้ว_82341','',1,NULL,0),(162,'สินค้าแก้ไขแล้ว_43343','',1,NULL,0),(163,'สินค้าแก้ไขแล้ว_55686','',1,NULL,0),(164,'สินค้าแก้ไขแล้ว_16908','',1,NULL,0),(165,'สินค้าแก้ไขแล้ว_82991','',1,NULL,0),(166,'สินค้าใหม่_91083','',1,NULL,1),(167,'สินค้าใหม่_84446','',1,NULL,1),(168,'สินค้าใหม่_91383','',1,NULL,1),(169,'สินค้าใหม่_60742','',1,NULL,1),(170,'สินค้าใหม่_31105','',1,NULL,1),(171,'สินค้าใหม่_27152','',1,NULL,1),(172,'สินค้าแก้ไขแล้ว_35019','',1,NULL,0),(173,'สินค้าแก้ไขแล้ว_63852','',1,NULL,0),(174,'สินค้าแก้ไขแล้ว_30234','',1,NULL,0),(175,'สินค้าแก้ไขแล้ว_78065','',1,NULL,0),(176,'สินค้าแก้ไขแล้ว_19565','',1,NULL,0),(177,'สินค้าแก้ไขแล้ว_91028','',1,NULL,0),(178,'สินค้าแก้ไขแล้ว_13001','',1,NULL,0),(179,'กระเป๋าใหม่_7024','',2,NULL,1),(180,'สินค้าแก้ไขแล้ว_15177','',1,NULL,0),(181,'กระเป๋าใหม่_1533','',2,NULL,1),(182,'สินค้าแก้ไขแล้ว_80294','',1,NULL,0),(183,'กระเป๋าใหม่_1223','',2,NULL,1),(184,'สินค้าแก้ไขแล้ว_69195','',1,NULL,0),(185,'กระเป๋าใหม่_6385','',2,NULL,1),(186,'สินค้าแก้ไขแล้ว_99797','',1,NULL,0),(187,'สินค้าใหม่_99797','',1,NULL,1),(188,'กระเป๋าใหม่_9410','',2,NULL,1),(189,'สินค้าแก้ไขแล้ว_78272','',1,NULL,0),(190,'กระเป๋าใหม่_6453','',2,NULL,1),(191,'สินค้าแก้ไขแล้ว_39718','',1,NULL,0),(192,'กระเป๋าใหม่_1413','',2,NULL,1),(193,'สินค้าแก้ไขแล้ว_47850','',1,NULL,0),(194,'กระเป๋าใหม่_9539','',2,NULL,1),(195,'สินค้าแก้ไขแล้ว_86434','',1,NULL,0),(196,'กระเป๋าใหม่_5727','',2,NULL,1),(197,'สินค้าแก้ไขแล้ว_84618','',1,NULL,0),(198,'กระเป๋าใหม่_5487','',2,NULL,1);
/*!40000 ALTER TABLE `products` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `productvariants`
--

DROP TABLE IF EXISTS `productvariants`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `productvariants` (
  `VariantID` int NOT NULL AUTO_INCREMENT,
  `ProductID` int NOT NULL,
  `SKU` varchar(50) NOT NULL,
  `Color` varchar(50) DEFAULT NULL,
  `Size` varchar(20) DEFAULT NULL,
  `Material` varchar(100) DEFAULT NULL,
  `CostPrice` decimal(10,2) NOT NULL,
  `SalePrice` decimal(10,2) DEFAULT NULL,
  `ReorderPoint` int DEFAULT NULL,
  `UnitOfMeasure` varchar(50) DEFAULT 'Pcs',
  `IsActive` tinyint(1) DEFAULT '1',
  PRIMARY KEY (`VariantID`),
  UNIQUE KEY `SKU` (`SKU`),
  UNIQUE KEY `ProductID` (`ProductID`,`Color`,`Size`),
  CONSTRAINT `productvariants_ibfk_1` FOREIGN KEY (`ProductID`) REFERENCES `products` (`ProductID`)
) ENGINE=InnoDB AUTO_INCREMENT=44 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `productvariants`
--

LOCK TABLES `productvariants` WRITE;
/*!40000 ALTER TABLE `productvariants` DISABLE KEYS */;
INSERT INTO `productvariants` VALUES (1,1,'KG-TOPL-S','แดง','S','Cotton',350.00,490.00,25,'ตัว',1),(2,2,'KG-SMOK-M','คราม-ขาว','M','Cotton',350.00,490.00,50,'ชิ้น',1),(3,3,'KG-JUMC-XL','คราม-ขาว','XL','Cotton',350.00,490.00,50,'ชิ้น',1),(4,4,'SK-FABR-XL','คราม-ขาว','XL','Cotton',400.00,590.00,50,'ชิ้น',1),(5,5,'SH-COLST-XL','คราม-ขาว','XL','Cotton',320.00,490.00,50,'ชิ้น',1),(6,6,'SH-COLR-XL','ฟ้า-ขาว','XL','Cotton',320.00,490.00,50,'ชิ้น',1),(7,7,'HOODIE-XL','ฟ้า-ขาว','XL','Cotton',350.00,590.00,50,'ชิ้น',1),(8,8,'DRESS-STRAP-XL','คราม-ขาว','XL','Cotton',400.00,690.00,50,'ชิ้น',1),(9,9,'DRESS-OVR-XL','คราม-ขาว','XL','Cotton',400.00,690.00,50,'ชิ้น',1),(10,10,'BAG-ROPE','ฟ้า-ขาว','N/A','Cotton',140.00,200.00,20,'ใบ',1),(11,11,'BAG-PHONE','คราม-ขาว','N/A','Cotton',140.00,200.00,20,'ใบ',1),(12,12,'BAG-PHONE-NK','ฟ้า-ขาว','N/A','Cotton',175.00,250.00,20,'ใบ',1),(13,13,'BAG-TOTE-FABR','ฟ้า-ขาว','N/A','Cotton',100.00,200.00,20,'ใบ',1),(14,14,'BAG-DUAL','ฟ้า-ขาว','N/A','Cotton',315.00,490.00,20,'ใบ',1),(15,15,'BAG-GLASS','ฟ้า-ขาว','N/A','Cotton',50.00,100.00,10,'ใบ',1),(16,16,'ACC-KEYCOV','ฟ้า-ขาว','N/A','Cotton',70.00,100.00,10,'ชิ้น',1),(17,17,'BAG-MINI','ฟ้า-ขาว','N/A','Cotton',35.00,69.00,10,'ใบ',1),(18,18,'BAG-CD','ฟ้า-ขาว','N/A','Cotton',90.00,150.00,10,'ใบ',1),(19,19,'BAG-ARM-BTN','ฟ้า-ขาว','N/A','Cotton',200.00,350.00,20,'ใบ',1),(20,20,'BAG-PHONE-ZIP','ฟ้า-ขาว','N/A','Cotton',150.00,250.00,20,'ใบ',1),(21,21,'BAG-MINI-ABC','ฟ้า-ขาว','N/A','Cotton',300.00,450.00,20,'ใบ',1),(22,22,'BAG-LONG-ABC','ฟ้า-ขาว','N/A','Cotton',350.00,500.00,20,'ใบ',1),(23,23,'BAG-COIN-ABC','ฟ้า-ขาว','N/A','Cotton',120.00,190.00,10,'ใบ',1),(24,24,'BAG-SHOULDER-FLOW','ฟ้า-ขาว','N/A','Cotton',400.00,690.00,20,'ใบ',1),(25,25,'BAG-HANDLE-FLOW','ฟ้า-ขาว','N/A','Cotton',400.00,750.00,20,'ใบ',1),(26,26,'BAG-TRI','ฟ้า-ขาว','N/A','Cotton',80.00,139.00,10,'ใบ',1),(27,27,'BAG-DRAW','ฟ้า-ขาว','N/A','Cotton',60.00,99.00,10,'ใบ',1),(28,28,'BAG-INDIA-S','ฟ้า-ขาว','N/A','Cotton',120.00,250.00,10,'ใบ',1),(29,29,'BAG-INDIA-L','ฟ้า-ขาว','N/A','Cotton',200.00,350.00,20,'ใบ',1),(30,30,'BAG-EGG','ฟ้า-ขาว','N/A','Cotton',100.00,180.00,10,'ใบ',1),(31,31,'BAG-WEAVE','ฟ้า-ขาว','N/A','Cotton',280.00,390.00,20,'ใบ',1),(32,32,'HAT-PATCH','ฟ้า-ขาว','N/A','Cotton',100.00,200.00,10,'ใบ',1),(33,33,'ACC-HAIR-TIE','ฟ้า-ขาว','N/A','Cotton',20.00,39.00,5,'ชิ้น',1),(34,34,'ACC-HEAD-WEAVE','ฟ้า-ขาว','N/A','Cotton',150.00,250.00,10,'ชิ้น',1),(35,35,'ACC-HAIR-CLIP','ฟ้า-ขาว','N/A','Cotton',70.00,139.00,10,'ชิ้น',1),(38,41,'KG-TOPL-XL','ฟ้า-ขาว','XL','Cotton',350.00,490.00,25,'ตัว',1),(41,44,'KG-TOPL-L','ฟ้า-ขาว','L','Cotton',350.00,490.00,25,'ตัว',1),(43,46,'TSHIRT-BLK-XL','สีน้ำเงินเข้ม','XL','Cotton',150.75,299.00,20,'ตัว',0);
/*!40000 ALTER TABLE `productvariants` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `purchaseorderitems`
--

DROP TABLE IF EXISTS `purchaseorderitems`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `purchaseorderitems` (
  `PurchaseOrderItemID` int NOT NULL AUTO_INCREMENT,
  `PurchaseOrderID` int NOT NULL,
  `VariantID` int NOT NULL,
  `QuantityOrdered` int NOT NULL,
  `UnitPrice` decimal(10,2) NOT NULL,
  `ReceivedQuantity` int DEFAULT '0',
  `DiscountPerUnit` decimal(10,2) DEFAULT '0.00',
  `DiscountPerItem` decimal(10,2) DEFAULT '0.00',
  PRIMARY KEY (`PurchaseOrderItemID`),
  KEY `VariantID` (`VariantID`),
  KEY `FK_PurchaseOrderID` (`PurchaseOrderID`),
  CONSTRAINT `FK_PurchaseOrderID` FOREIGN KEY (`PurchaseOrderID`) REFERENCES `purchaseorders` (`PurchaseOrderID`),
  CONSTRAINT `purchaseorderitems_ibfk_2` FOREIGN KEY (`VariantID`) REFERENCES `productvariants` (`VariantID`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `purchaseorderitems`
--

LOCK TABLES `purchaseorderitems` WRITE;
/*!40000 ALTER TABLE `purchaseorderitems` DISABLE KEYS */;
INSERT INTO `purchaseorderitems` VALUES (1,1,1,10,350.00,9,0.00,0.00),(3,2,1,10,350.00,15,0.00,150.00),(5,3,1,10,350.00,10,0.00,150.00),(6,3,2,1,350.00,1,0.00,0.00),(7,4,1,2,350.00,2,0.00,0.00),(8,5,4,2,400.00,2,5.00,0.00),(9,6,4,2,400.00,2,5.00,0.00);
/*!40000 ALTER TABLE `purchaseorderitems` ENABLE KEYS */;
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
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_AfterInsertPurchaseOrderItem_UpdateInventory` AFTER INSERT ON `purchaseorderitems` FOR EACH ROW BEGIN

    -- Only update inventory if the ReceivedQuantity is greater than 0

    IF NEW.ReceivedQuantity > 0 THEN

        -- Update the QuantityOnHand in the Inventory table for the specific variant

        -- Assuming received goods are added to the 'Main Warehouse' (LocationID = 1)

        UPDATE Inventory

        SET QuantityOnHand = QuantityOnHand + NEW.ReceivedQuantity,

            LastUpdated = CURRENT_TIMESTAMP

        WHERE VariantID = NEW.VariantID

          AND LocationID = (SELECT LocationID FROM Locations WHERE LocationName = 'Main Warehouse' LIMIT 1);

    END IF;

END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `purchaseorders`
--

DROP TABLE IF EXISTS `purchaseorders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `purchaseorders` (
  `PurchaseOrderID` int NOT NULL AUTO_INCREMENT,
  `SupplierID` int NOT NULL,
  `OrderDate` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `ExpectedDeliveryDate` datetime DEFAULT NULL,
  `Status` varchar(50) NOT NULL,
  `TotalAmount` decimal(10,2) DEFAULT NULL,
  `UserID` int DEFAULT NULL,
  PRIMARY KEY (`PurchaseOrderID`),
  KEY `SupplierID` (`SupplierID`),
  KEY `UserID` (`UserID`),
  CONSTRAINT `purchaseorders_ibfk_1` FOREIGN KEY (`SupplierID`) REFERENCES `suppliers` (`SupplierID`),
  CONSTRAINT `purchaseorders_ibfk_2` FOREIGN KEY (`UserID`) REFERENCES `users` (`UserID`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `purchaseorders`
--

LOCK TABLES `purchaseorders` WRITE;
/*!40000 ALTER TABLE `purchaseorders` DISABLE KEYS */;
INSERT INTO `purchaseorders` VALUES (1,2,'2025-09-09 14:31:22','2025-09-06 21:32:27','Completed',3150.00,1),(2,2,'2025-09-09 14:28:51','2025-09-07 12:04:30','Cancelled',5100.00,1),(3,2,'2025-09-07 13:14:41','2025-09-07 13:14:41','Cancelled',3700.00,1),(4,2,'2025-10-28 15:35:22','2025-10-28 15:35:22','Completed',700.00,1),(5,1,'2025-10-28 05:05:37','2025-10-28 05:05:37','Completed',800.00,1),(6,1,'2025-10-28 05:05:38','2025-10-28 05:05:38','Completed',800.00,1);
/*!40000 ALTER TABLE `purchaseorders` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `salesorderitems`
--

DROP TABLE IF EXISTS `salesorderitems`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `salesorderitems` (
  `SalesOrderItemID` int NOT NULL AUTO_INCREMENT,
  `SaleOrderID` int NOT NULL,
  `VariantID` int NOT NULL,
  `QuantitySold` int NOT NULL,
  `UnitPrice` decimal(10,2) NOT NULL,
  `DiscountPerUnit` decimal(10,2) DEFAULT '0.00',
  `DiscountPerItem` decimal(10,2) DEFAULT '0.00',
  PRIMARY KEY (`SalesOrderItemID`),
  KEY `SaleOrderID` (`SaleOrderID`),
  KEY `VariantID` (`VariantID`),
  CONSTRAINT `salesorderitems_ibfk_1` FOREIGN KEY (`SaleOrderID`) REFERENCES `salesorders` (`SaleOrderID`),
  CONSTRAINT `salesorderitems_ibfk_2` FOREIGN KEY (`VariantID`) REFERENCES `productvariants` (`VariantID`)
) ENGINE=InnoDB AUTO_INCREMENT=67 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `salesorderitems`
--

LOCK TABLES `salesorderitems` WRITE;
/*!40000 ALTER TABLE `salesorderitems` DISABLE KEYS */;
INSERT INTO `salesorderitems` VALUES (1,1,7,10,590.00,0.00,0.00),(2,2,15,5,100.00,0.00,0.00),(3,3,1,1,490.00,0.00,0.00),(4,4,15,5,100.00,0.00,0.00),(7,30,1,10,490.00,15.00,0.00),(8,30,2,5,490.00,0.00,100.00),(9,31,1,10,490.00,0.00,0.00),(13,35,1,10,490.00,0.00,200.00),(14,36,1,10,490.00,0.00,0.00),(18,33,1,15,490.00,0.00,0.00),(19,34,1,10,490.00,0.00,0.00),(20,37,1,5,490.00,0.00,0.00),(21,38,1,2,490.00,0.00,0.00),(22,39,1,2,490.00,0.00,0.00),(23,40,1,1,490.00,0.00,0.00),(24,41,1,5,490.00,0.00,0.00),(25,42,2,10,490.00,0.00,0.00),(26,43,3,2,490.00,0.00,0.00),(27,44,43,1,390.00,0.00,0.00),(28,46,1,50,490.00,0.00,0.00),(29,47,43,1,390.00,0.00,0.00),(30,49,1,2,490.00,0.00,0.00),(31,50,1,1,490.00,0.00,0.00),(32,51,7,1,590.00,0.00,0.00),(33,52,8,10,690.00,10.00,0.00),(34,53,43,1,390.00,0.00,0.00),(35,53,33,2,39.00,0.00,0.00),(36,53,35,1,139.00,0.00,0.00),(37,53,34,1,250.00,0.00,0.00),(38,54,9,1,690.00,0.00,0.00),(39,54,13,1,200.00,0.00,0.00),(40,54,11,2,200.00,0.00,0.00),(41,55,25,3,750.00,0.00,0.00),(42,57,29,100,350.00,7.00,0.00),(43,58,5,50,490.00,7.00,0.00),(44,59,3,8,490.00,2.00,0.00),(45,60,3,1,490.00,0.00,0.00),(46,61,3,1,490.00,0.00,0.00),(47,62,1,1,490.00,0.00,0.00),(48,63,43,1,390.00,0.00,0.00),(49,64,43,1,390.00,0.00,0.00),(50,65,19,5,350.00,127.00,0.00),(51,66,1,1,490.00,0.00,0.00),(52,67,25,3,750.00,0.00,0.00),(53,68,1,10,490.00,0.00,120.00),(54,69,1,2,490.00,0.00,0.00),(55,70,6,1,490.00,0.00,0.00),(56,71,15,12,100.00,0.00,0.00),(57,72,3,1,490.00,0.00,20.00),(58,72,3,5,490.00,3.00,0.00),(59,73,3,1,490.00,0.00,0.00),(60,74,1,1,490.00,0.00,0.00),(61,81,13,1,200.00,0.00,0.00),(62,82,3,1,490.00,0.00,0.00),(63,83,6,5,490.00,0.00,0.00),(64,84,7,2,590.00,0.00,0.00),(65,85,9,1,690.00,0.00,0.00),(66,86,6,1,490.00,0.00,0.00);
/*!40000 ALTER TABLE `salesorderitems` ENABLE KEYS */;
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
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_AfterInsertSalesOrderItem_UpdateInventory` AFTER INSERT ON `salesorderitems` FOR EACH ROW BEGIN

    -- Update the QuantityOnHand in the Inventory table for the specific variant

    -- Assuming sales reduce stock from the 'Main Warehouse' (LocationID = 1)

    UPDATE Inventory

    SET QuantityOnHand = QuantityOnHand - NEW.QuantitySold,

        LastUpdated = CURRENT_TIMESTAMP

    WHERE VariantID = NEW.VariantID

      AND LocationID = (SELECT LocationID FROM Locations WHERE LocationName = 'Main Warehouse' LIMIT 1);

END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `salesorders`
--

DROP TABLE IF EXISTS `salesorders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `salesorders` (
  `SaleOrderID` int NOT NULL AUTO_INCREMENT,
  `CustomerID` int DEFAULT NULL,
  `OrderDate` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `Status` varchar(50) NOT NULL,
  `TotalAmount` decimal(10,2) DEFAULT NULL,
  `UserID` int DEFAULT NULL,
  PRIMARY KEY (`SaleOrderID`),
  KEY `CustomerID` (`CustomerID`),
  KEY `UserID` (`UserID`),
  CONSTRAINT `salesorders_ibfk_1` FOREIGN KEY (`CustomerID`) REFERENCES `customers` (`CustomerID`),
  CONSTRAINT `salesorders_ibfk_2` FOREIGN KEY (`UserID`) REFERENCES `users` (`UserID`)
) ENGINE=InnoDB AUTO_INCREMENT=87 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `salesorders`
--

LOCK TABLES `salesorders` WRITE;
/*!40000 ALTER TABLE `salesorders` DISABLE KEYS */;
INSERT INTO `salesorders` VALUES (1,NULL,'2025-07-18 18:26:35','Completed',5900.00,1),(2,NULL,'2025-07-20 19:26:35','Completed',500.00,2),(3,NULL,'2025-07-24 23:17:38','Completed',490.00,1),(4,NULL,'2025-07-24 23:17:40','Completed',500.00,1),(30,1,'2025-09-11 18:28:30','Completed',7100.00,1),(31,1,'2025-09-11 18:30:14','Completed',4900.00,1),(33,1,'2025-09-23 00:00:00','Completed',7350.00,1),(34,1,'2025-09-23 00:00:00','Cancelled',4900.00,1),(35,1,'2025-09-23 13:15:06','Completed',4700.00,1),(36,2,'2025-09-12 13:34:15','Completed',4900.00,1),(37,1,'2025-09-23 14:06:21','Completed',2450.00,1),(38,1,'2025-09-30 16:22:43','Completed',980.00,1),(39,1,'2025-09-30 00:00:00','Completed',980.00,1),(40,1,'2025-09-30 16:43:32','Completed',490.00,1),(41,1,'2025-09-30 16:47:18','Completed',2450.00,4),(42,2,'2025-10-17 17:48:52','Completed',4900.00,4),(43,2,'2025-10-17 17:49:11','Completed',980.00,4),(44,2,'2025-10-27 16:10:05','Completed',390.00,1),(46,2,'2025-10-26 23:49:30','Completed',24500.00,1),(47,2,'2025-10-28 03:12:56','Completed',390.00,1),(49,2,'2025-10-28 03:26:50','Completed',980.00,1),(50,2,'2025-10-28 15:00:02','Completed',490.00,1),(51,2,'2025-10-28 15:16:59','Cancelled',590.00,1),(52,9,'2025-10-28 16:19:49','Completed',6900.00,1),(53,2,'2025-10-28 16:47:31','Completed',857.00,1),(54,2,'2025-10-28 16:48:28','Completed',1290.00,1),(55,2,'2025-10-28 16:48:52','Cancelled',2250.00,1),(57,9,'2025-10-27 17:36:57','Completed',35000.00,1),(58,3,'2025-10-27 17:39:58','Completed',24500.00,1),(59,14,'2025-10-27 19:19:40','Completed',3920.00,1),(60,2,'2025-10-27 19:20:47','Completed',490.00,1),(61,2,'2025-10-27 19:21:57','Completed',490.00,1),(62,2,'2025-10-27 19:23:06','Completed',490.00,1),(63,2,'2025-10-27 19:24:40','Completed',390.00,1),(64,2,'2025-10-27 19:37:41','Completed',390.00,1),(65,12,'2025-10-27 22:30:51','Completed',1750.00,1),(66,2,'2025-10-27 23:50:52','Completed',490.00,1),(67,2,'2025-10-29 04:04:13','Completed',2250.00,1),(68,12,'2025-10-29 04:28:33','Completed',4780.00,1),(69,15,'2025-10-29 04:43:01','Completed',980.00,1),(70,1,'2025-10-29 05:27:33','Completed',490.00,1),(71,13,'2025-10-28 05:31:57','Completed',1200.00,1),(72,8,'2025-10-29 07:38:56','Completed',2920.00,1),(73,12,'2025-10-29 08:32:22','Completed',490.00,1),(74,2,'2025-10-29 16:18:08','Completed',490.00,1),(81,2,'2025-10-28 20:43:46','Completed',200.00,1),(82,2,'2025-10-28 20:44:55','Completed',490.00,1),(83,2,'2025-10-30 01:39:58','Completed',2450.00,1),(84,2,'2025-10-30 01:40:30','Completed',1180.00,1),(85,2,'2025-10-30 01:40:56','Completed',690.00,1),(86,2,'2025-10-30 01:48:35','Completed',490.00,1);
/*!40000 ALTER TABLE `salesorders` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `suppliers`
--

DROP TABLE IF EXISTS `suppliers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `suppliers` (
  `SupplierID` int NOT NULL AUTO_INCREMENT,
  `SupplierName` varchar(255) NOT NULL,
  `ContactPerson` varchar(100) DEFAULT NULL,
  `PhoneNumber` varchar(20) DEFAULT NULL,
  `Email` varchar(100) DEFAULT NULL,
  `Address` text,
  PRIMARY KEY (`SupplierID`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `suppliers`
--

LOCK TABLES `suppliers` WRITE;
/*!40000 ALTER TABLE `suppliers` DISABLE KEYS */;
INSERT INTO `suppliers` VALUES (1,'รินลญา','พิไลพร','02-111-2222','info@textilemill.com','123 Fabric Rd, Industrial Estate, Samut Prakan'),(2,'KitimaShop','สุชิน','089-333-4444','sales@accessoryimport.net','456 Gemstone Alley, Bangkok');
/*!40000 ALTER TABLE `suppliers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `transactions`
--

DROP TABLE IF EXISTS `transactions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `transactions` (
  `TransactionID` int NOT NULL AUTO_INCREMENT,
  `VariantID` int NOT NULL,
  `TransactionType` varchar(20) NOT NULL,
  `Quantity` int NOT NULL,
  `TransactionDate` datetime DEFAULT CURRENT_TIMESTAMP,
  `SourceTarget` varchar(100) DEFAULT NULL,
  `ReferenceID` int DEFAULT NULL,
  `UserID` int DEFAULT NULL,
  `Notes` text,
  PRIMARY KEY (`TransactionID`),
  KEY `VariantID` (`VariantID`),
  KEY `UserID` (`UserID`),
  CONSTRAINT `transactions_ibfk_1` FOREIGN KEY (`VariantID`) REFERENCES `productvariants` (`VariantID`),
  CONSTRAINT `transactions_ibfk_2` FOREIGN KEY (`UserID`) REFERENCES `users` (`UserID`)
) ENGINE=InnoDB AUTO_INCREMENT=98 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `transactions`
--

LOCK TABLES `transactions` WRITE;
/*!40000 ALTER TABLE `transactions` DISABLE KEYS */;
INSERT INTO `transactions` VALUES (1,33,'ADJUSTMENT',5,'2025-07-18 18:28:16','Physical Count',NULL,1,'พบเพิ่มจากการตรวจนับ'),(2,33,'เอกสารรับ',5,'2025-07-18 18:33:49','Physical Count',NULL,1,'รับเข้า'),(3,15,'ADJUSTMENT',-2,'2025-07-18 18:34:29','Damage',NULL,1,'เบิก'),(6,1,'IN',5,'2025-09-05 14:08:15','Goods Receipt',3,1,'Received via GRN 3'),(7,2,'IN',5,'2025-09-05 14:08:15','Goods Receipt',3,1,'Received via GRN 3'),(8,1,'IN',5,'2025-09-05 14:12:51','Goods Receipt',4,1,'Received via GRN 4'),(9,2,'IN',1,'2025-09-05 14:12:51','Goods Receipt',4,1,'Received via GRN 4'),(10,1,'IN',5,'2025-09-05 14:16:04','Goods Receipt',5,1,'Received via GRN 5'),(11,2,'IN',1,'2025-09-05 14:16:04','Goods Receipt',5,1,'Received via GRN 5'),(12,1,'IN',5,'2025-09-05 14:19:28','Goods Receipt',6,1,'Received via GRN 6'),(13,2,'IN',3,'2025-09-05 14:19:28','Goods Receipt',6,1,'Received via GRN 6'),(14,1,'IN',15,'2025-09-05 14:19:57','Goods Receipt',7,1,'Received via GRN 7'),(15,2,'IN',3,'2025-09-05 14:19:57','Goods Receipt',7,1,'Received via GRN 7'),(16,1,'IN',1,'2025-09-06 17:05:31','Goods Receipt',8,1,'Received via GRN 8'),(17,2,'IN',1,'2025-09-06 17:05:31','Goods Receipt',8,1,'Received via GRN 8'),(22,1,'IN',15,'2025-09-09 14:28:51','Goods Receipt',2,1,'Updated via GRN 2'),(23,1,'IN',9,'2025-09-09 14:31:22','Goods Receipt',1,1,'Updated via GRN 1'),(25,1,'OUT',15,'2025-09-09 14:52:51','GRN Cancellation',2,1,'Cancelled GRN 2'),(26,1,'IN',10,'2025-09-14 13:14:41','Goods Receipt',3,1,'Received via GRN 3'),(27,2,'IN',1,'2025-09-14 13:14:41','Goods Receipt',3,1,'Received via GRN 3'),(30,1,'OUT',10,'2025-09-17 18:28:30','Sales Order',30,1,'Sold via Sales Order'),(31,2,'OUT',5,'2025-09-17 18:28:30','Sales Order',30,1,'Sold via Sales Order'),(32,1,'OUT',10,'2025-09-17 18:30:14','Sales Order',31,1,'Sold via Sales Order'),(33,1,'OUT',10,'2025-09-23 13:00:44','Delivery Note',33,1,'Issued via Delivery Note'),(34,2,'OUT',10,'2025-09-23 13:00:44','Delivery Note',33,1,'Issued via Delivery Note'),(35,1,'OUT',10,'2025-09-23 13:11:20','Delivery Note',34,1,'Issued via Delivery Note'),(36,1,'OUT',10,'2025-09-23 13:15:06','Delivery Note',35,1,'Issued via Delivery Note'),(37,1,'OUT',10,'2025-09-23 13:34:15','Sales Order',36,1,'Sold via Sales Order'),(41,1,'OUT',15,'2025-09-23 21:13:36','Sales Order',33,1,'Updated via Sales Order 33'),(42,1,'OUT',10,'2025-09-23 21:14:00','Sales Order',34,1,'Updated via Sales Order 34'),(43,1,'IN',10,'2025-09-23 21:26:17','Sales Order Cancellation',34,1,'Cancelled Sales Order 34'),(44,1,'OUT',5,'2025-09-29 14:06:21','Delivery Note',37,1,'Issued via Delivery Note'),(45,1,'OUT',2,'2025-09-30 16:22:43','Delivery Note',38,1,'Issued via Delivery Note'),(46,1,'OUT',2,'2025-09-30 16:42:52','Delivery Note',39,1,'Issued via Delivery Note'),(47,1,'OUT',1,'2025-09-30 16:43:32','Delivery Note',40,1,'Issued via Delivery Note'),(48,1,'OUT',5,'2025-09-30 16:47:18','Delivery Note',41,4,'Issued via Delivery Note'),(49,2,'OUT',10,'2025-10-18 17:48:52','Sales Order',42,4,'Sold via Sales Order'),(50,3,'OUT',2,'2025-10-18 17:49:11','Sales Order',43,4,'Sold via Sales Order'),(51,43,'OUT',1,'2025-10-27 16:10:05','Sales Order',44,1,'Sold via Sales Order'),(52,1,'OUT',50,'2025-10-27 23:49:30','Sales Order',46,1,'Sold via Sales Order'),(53,43,'OUT',1,'2025-10-28 03:12:56','Sales Order',47,1,'Sold via Sales Order'),(54,1,'OUT',2,'2025-10-28 03:26:50','Sales Order',49,1,'Sold via Sales Order'),(55,1,'OUT',1,'2025-10-28 15:00:02','Sales Order',50,1,'Sold via Sales Order'),(56,7,'OUT',1,'2025-10-28 15:16:59','Sales Order',51,1,'Sold via Sales Order'),(57,1,'IN',2,'2025-10-28 15:35:22','Goods Receipt',4,1,'Received via GRN 4'),(58,7,'IN',1,'2025-10-28 16:18:50','Sales Order Cancellation',51,1,'Cancelled Sales Order 51'),(59,8,'OUT',10,'2025-10-28 16:19:49','Delivery Note',52,1,'Issued via Delivery Note'),(60,43,'OUT',1,'2025-10-28 16:47:31','Sales Order',53,1,'Sold via Sales Order'),(61,33,'OUT',2,'2025-10-28 16:47:31','Sales Order',53,1,'Sold via Sales Order'),(62,35,'OUT',1,'2025-10-28 16:47:31','Sales Order',53,1,'Sold via Sales Order'),(63,34,'OUT',1,'2025-10-28 16:47:31','Sales Order',53,1,'Sold via Sales Order'),(64,9,'OUT',1,'2025-10-28 16:48:28','Sales Order',54,1,'Sold via Sales Order'),(65,13,'OUT',1,'2025-10-28 16:48:28','Sales Order',54,1,'Sold via Sales Order'),(66,11,'OUT',2,'2025-10-28 16:48:28','Sales Order',54,1,'Sold via Sales Order'),(67,25,'OUT',3,'2025-10-28 16:48:52','Sales Order',55,1,'Sold via Sales Order'),(68,29,'OUT',100,'2025-10-28 17:36:57','Delivery Note',57,1,'Issued via Delivery Note'),(69,5,'OUT',50,'2025-10-28 17:39:58','Delivery Note',58,1,'Issued via Delivery Note'),(70,3,'OUT',8,'2025-10-28 19:19:40','Delivery Note',59,1,'Issued via Delivery Note'),(71,3,'OUT',1,'2025-10-28 19:20:47','Sales Order',60,1,'Sold via Sales Order'),(72,3,'OUT',1,'2025-10-28 19:21:57','Sales Order',61,1,'Sold via Sales Order'),(73,1,'OUT',1,'2025-10-28 19:23:06','Sales Order',62,1,'Sold via Sales Order'),(74,43,'OUT',1,'2025-10-28 19:24:40','Sales Order',63,1,'Sold via Sales Order'),(75,43,'OUT',1,'2025-10-28 19:37:41','Sales Order',64,1,'Sold via Sales Order'),(76,1,'OUT',10,'2025-10-28 21:37:50','GRN Cancellation',3,1,'Cancelled GRN 3'),(77,2,'OUT',1,'2025-10-28 21:37:50','GRN Cancellation',3,1,'Cancelled GRN 3'),(78,25,'IN',3,'2025-10-28 21:53:30','Sales Order Cancellation',55,1,'Cancelled Sales Order 55'),(79,19,'OUT',5,'2025-10-28 22:30:51','Delivery Note',65,1,'Issued via Delivery Note'),(80,1,'OUT',1,'2025-10-28 23:50:52','Sales Order',66,1,'Sold via Sales Order'),(81,25,'OUT',3,'2025-10-29 04:04:13','Sales Order',67,1,'Sold via Sales Order'),(82,1,'OUT',10,'2025-10-29 04:28:33','Delivery Note',68,1,'Issued via Delivery Note'),(83,1,'OUT',2,'2025-10-29 04:43:01','Delivery Note',69,1,'Issued via Delivery Note'),(84,4,'IN',2,'2025-10-29 05:05:37','Goods Receipt',5,1,'Received via GRN 5'),(85,4,'IN',2,'2025-10-29 05:05:38','Goods Receipt',6,1,'Received via GRN 6'),(86,6,'OUT',1,'2025-10-29 05:27:33','Delivery Note',70,1,'Issued via Delivery Note'),(87,15,'OUT',12,'2025-10-29 05:31:57','Delivery Note',71,1,'Issued via Delivery Note'),(88,3,'OUT',1,'2025-10-29 07:38:56','Delivery Note',72,1,'Issued via Delivery Note'),(89,3,'OUT',5,'2025-10-29 07:38:56','Delivery Note',72,1,'Issued via Delivery Note'),(90,3,'OUT',1,'2025-10-29 08:32:22','Delivery Note',73,1,'Issued via Delivery Note'),(91,1,'OUT',1,'2025-10-29 16:18:08','Sales Order',74,1,'Sold via Sales Order'),(92,13,'OUT',1,'2025-10-29 20:43:46','Sales Order',81,1,'Sold via Sales Order'),(93,3,'OUT',1,'2025-10-29 20:44:55','Sales Order',82,1,'Sold via Sales Order'),(94,6,'OUT',5,'2025-10-30 01:39:58','Sales Order',83,1,'Sold via Sales Order'),(95,7,'OUT',2,'2025-10-30 01:40:30','Sales Order',84,1,'Sold via Sales Order'),(96,9,'OUT',1,'2025-10-30 01:40:56','Sales Order',85,1,'Sold via Sales Order'),(97,6,'OUT',1,'2025-10-30 01:48:35','Sales Order',86,1,'Sold via Sales Order');
/*!40000 ALTER TABLE `transactions` ENABLE KEYS */;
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
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `trg_AfterInsertTransaction_UpdateInventory` AFTER INSERT ON `transactions` FOR EACH ROW BEGIN

    -- Get the default location (e.g., Main Warehouse) for transactions.

    -- If your Transactions table were to include LocationID, you would use NEW.LocationID directly.

    DECLARE default_location_id INT;

    SET default_location_id = (SELECT LocationID FROM Locations WHERE LocationName = 'Main Warehouse' LIMIT 1);



    IF NEW.TransactionType = 'IN' THEN

        -- Increase stock for 'IN' transactions (e.g., manual stock in)

        UPDATE Inventory

        SET QuantityOnHand = QuantityOnHand + NEW.Quantity,

            LastUpdated = CURRENT_TIMESTAMP

        WHERE VariantID = NEW.VariantID AND LocationID = default_location_id;

    ELSEIF NEW.TransactionType = 'OUT' THEN

        -- Decrease stock for 'OUT' transactions (e.g., manual stock out, breakage)

        UPDATE Inventory

        SET QuantityOnHand = QuantityOnHand - NEW.Quantity,

            LastUpdated = CURRENT_TIMESTAMP

        WHERE VariantID = NEW.VariantID AND LocationID = default_location_id;

    ELSEIF NEW.TransactionType = 'ADJUSTMENT' THEN

        -- Adjust stock based on the Quantity value (positive for increase, negative for decrease)

        UPDATE Inventory

        SET QuantityOnHand = QuantityOnHand + NEW.Quantity,

            LastUpdated = CURRENT_TIMESTAMP

        WHERE VariantID = NEW.VariantID AND LocationID = default_location_id;

    END IF;

END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `UserID` int NOT NULL AUTO_INCREMENT,
  `Username` varchar(50) NOT NULL,
  `PasswordHash` varchar(255) NOT NULL,
  `UserRole` varchar(50) NOT NULL,
  `IsActive` tinyint(1) DEFAULT '1',
  `FirstName` varchar(25) DEFAULT NULL,
  `LastName` varchar(25) DEFAULT NULL,
  `Email` varchar(50) NOT NULL,
  `OTP` varchar(10) DEFAULT NULL,
  `OTPCreatedAt` datetime DEFAULT NULL,
  `LocationID` int DEFAULT NULL,
  `UpdatedAt` datetime DEFAULT NULL,
  PRIMARY KEY (`UserID`),
  UNIQUE KEY `Username` (`Username`),
  UNIQUE KEY `Email` (`Email`),
  KEY `location_id` (`LocationID`),
  CONSTRAINT `users_ibfk_1` FOREIGN KEY (`LocationID`) REFERENCES `locations` (`LocationID`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'admin','$2b$10$nJ6eZDcW9Un40dqYkXm9kuUvxMw3VaQ9Y8J5mUFnhXRaxE8C4ANfK','Admin',1,'รัชฎาภรณ์','ทอง','orathai.wi@ku.th',NULL,NULL,2,NULL),(2,'staff1','$2b$10$JQY0EBgwrtvKuwh3lJEuKO2goKTFlyWnRIyNS6aUaWq7ehXiwr12S','Staff',1,'ธิดา','ทอง','orathaijah2809@gmail.com @gmail.com',NULL,NULL,2,NULL),(3,'Joko03','$2b$10$tiFHGRL7CiEvyejycT1fVOpX.4WRQNaSt.j7xw/tMRB3aUg5oYNe2','Staff',0,'สมหญิง','ปรีชา','aorathaivilai@gmail.com',NULL,NULL,2,'2025-10-19 17:36:13'),(4,'joko02','$2b$10$.WkzcxLB4MwMlErHicmJWuR9ZOlTqdwPpaqoDEnVxPfDjVLcsjwmy','Admin',0,'สมชาย','ใจดี','somchaii.j@example.com',NULL,NULL,2,'2025-10-29 14:04:23'),(5,'staff','$2b$10$FtdMvz3rI28YVStnSJSLAOREsC0Xz4xUpFE1IpblrukCWCRgMzRBa','Staff',0,'kan(update)','Kluai','Ka123456@gmail.com',NULL,NULL,2,'2025-10-29 14:23:35'),(6,'Kluai','$2b$10$hPR6QkhFYRvybaMnINII5O2lVZFRTUu..BlXaOFtn1eW8.gn2uC0W','Admin',1,'kan','Kluaii','kankiuaii@gmail.com',NULL,NULL,2,NULL),(7,'somjid','$2b$10$uTY3eaxilD4Us1Qsk9LOjumRoYA5b2HXhMhBge7m4wzO3yNIhDEUe','Staff',1,'jid','rid','jidrid@gmail.com','F04B5F','2025-10-29 08:52:13',2,NULL),(8,'ka','$2b$10$5Wbd4zaVBB5v/HfgogGi0OnQEQyuex9rZhrkHMxo6wciMaVYR1sA2','Staff',1,'kan(update)','Kluai','kankiuaai@gmail.com',NULL,NULL,2,NULL),(9,'test_emp_fixed_1234','$2b$10$aH.c4HjHMS8vyskArn3/QOxhOuVdb1x3uafqPqwGUSs7vcwbfNgoq','Staff',0,'TestEmpFirst','TestEmpLast','test_emp_fixed_1234@example.com',NULL,NULL,2,'2025-10-30 04:37:22'),(10,'user3396','$2b$10$rqgnCgM/5m3LjllMlkl5YufqHiIcmEX89xzbTREzCQYR2EgUTF/X2','Staff',1,'TEst','Emp','test.employee.3396@gmail.com',NULL,NULL,2,NULL),(11,'user9674','$2b$10$zT.eq3SK6Vzz2XlgYdLxR.3dnqnwhDvKVL57bUpbIqrXIQhjp6lKG','Staff',1,'TEst','Emp','test.employee.9674@gmail.com',NULL,NULL,2,NULL);
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping routines for database 'cottonallday'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2025-10-31 18:19:42
