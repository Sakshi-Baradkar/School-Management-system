-- ============================================================================
-- EduManage — Mini School Management System
-- MySQL Schema-Only DDL (matches Sequelize migrations 202612110001..0005)
--
-- Usage on a fresh database:
--   CREATE DATABASE IF NOT EXISTS school_management_system
--     CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
--   USE school_management_system;
--   SOURCE database/schema.sql;
--
-- Note: This file contains schema definitions only (no INSERTs or sample data).
-- ============================================================================

CREATE TABLE IF NOT EXISTS `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(120) NOT NULL,
  `email` varchar(160) NOT NULL,
  `passwordHash` varchar(255) NOT NULL,
  `role` enum('admin','teacher') NOT NULL DEFAULT 'admin',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `students` (
  `id` int NOT NULL AUTO_INCREMENT,
  `admissionNo` varchar(32) NOT NULL,
  `firstName` varchar(80) NOT NULL,
  `lastName` varchar(80) NOT NULL,
  `className` varchar(40) NOT NULL,
  `section` varchar(16) NOT NULL,
  `parentName` varchar(120) NOT NULL,
  `parentMobile` varchar(24) NOT NULL,
  `address` text NOT NULL,
  `admittedOn` date NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `admissionNo` (`admissionNo`),
  KEY `idx_students_class_section` (`className`,`section`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `teachers` (
  `id` int NOT NULL AUTO_INCREMENT,
  `employeeId` varchar(32) NOT NULL,
  `name` varchar(120) NOT NULL,
  `email` varchar(160) NOT NULL,
  `mobile` varchar(24) NOT NULL,
  `subject` varchar(80) NOT NULL,
  `joinedOn` date NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `employeeId` (`employeeId`),
  UNIQUE KEY `email` (`email`),
  KEY `idx_teachers_subject` (`subject`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `homework` (
  `id` int NOT NULL AUTO_INCREMENT,
  `title` varchar(200) NOT NULL,
  `description` text NOT NULL,
  `subject` varchar(80) NOT NULL,
  `className` varchar(40) NOT NULL,
  `dueDate` date NOT NULL,
  `status` enum('draft','published') NOT NULL DEFAULT 'draft',
  `teacherId` int DEFAULT NULL,
  `createdBy` int NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `teacherId` (`teacherId`),
  KEY `createdBy` (`createdBy`),
  KEY `idx_homework_status_class_subject` (`status`,`className`,`subject`),
  CONSTRAINT `homework_ibfk_1` FOREIGN KEY (`teacherId`) REFERENCES `teachers` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `homework_ibfk_2` FOREIGN KEY (`createdBy`) REFERENCES `users` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `homework_attachments` (
  `id` int NOT NULL AUTO_INCREMENT,
  `homeworkId` int NOT NULL,
  `originalName` varchar(255) NOT NULL,
  `storedName` varchar(255) NOT NULL,
  `mimeType` varchar(120) NOT NULL,
  `kind` enum('pdf','image','video') NOT NULL,
  `sizeBytes` int unsigned NOT NULL,
  `filePath` varchar(500) NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_homework_attachments_homework_id` (`homeworkId`),
  CONSTRAINT `homework_attachments_ibfk_1` FOREIGN KEY (`homeworkId`) REFERENCES `homework` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
