CREATE DATABASE IF NOT EXISTS warehouse_db;
USE warehouse_db;

-- 分类表
CREATE TABLE categories (
                            id INT PRIMARY KEY AUTO_INCREMENT,
                            name VARCHAR(50) NOT NULL,
                            description TEXT,
                            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 物品表
CREATE TABLE items (
                       id INT PRIMARY KEY AUTO_INCREMENT,
                       name VARCHAR(100) NOT NULL,
                       description TEXT,
                       category_id INT,
                       quantity INT DEFAULT 0,
                       min_stock INT DEFAULT 0,
                       location VARCHAR(50),
                       created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                       FOREIGN KEY (category_id) REFERENCES categories(id)
);

-- 出入库记录表
CREATE TABLE transactions (
                              id INT PRIMARY KEY AUTO_INCREMENT,
                              item_id INT,
                              type ENUM('IN','OUT') NOT NULL,
                              quantity INT NOT NULL,
                              operator VARCHAR(50),
                              notes TEXT,
                              created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                              FOREIGN KEY (item_id) REFERENCES items(id)
);

-- 库存预警记录表
CREATE TABLE stock_alerts (
                              id INT PRIMARY KEY AUTO_INCREMENT,
                              item_id INT,
                              alert_type ENUM('LOW_STOCK','OUT_OF_STOCK') NOT NULL,
                              current_quantity INT NOT NULL,
                              min_stock INT NOT NULL,
                              is_resolved BOOLEAN DEFAULT FALSE,
                              resolved_at TIMESTAMP NULL,
                              created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                              FOREIGN KEY (item_id) REFERENCES items(id)
);

-- 操作日志表
CREATE TABLE operation_logs (
                               id INT PRIMARY KEY AUTO_INCREMENT,
                               user_name VARCHAR(50) NOT NULL,
                               operation_type ENUM('CREATE','UPDATE','DELETE','BATCH_IMPORT','BATCH_TRANSACTION','LOGIN','LOGOUT') NOT NULL,
                               module VARCHAR(50) NOT NULL,
                               target_id INT,
                               target_name VARCHAR(100),
                               old_data JSON,
                               new_data JSON,
                               description TEXT,
                               ip_address VARCHAR(45),
                               user_agent TEXT,
                               created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                               INDEX idx_user_name (user_name),
                               INDEX idx_operation_type (operation_type),
                               INDEX idx_module (module),
                               INDEX idx_created_at (created_at)
);