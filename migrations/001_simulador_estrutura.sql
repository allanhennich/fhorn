-- F.Horn — Gestão do Simulador: estrutura.
-- Só cria tabelas novas; não altera nem apaga nenhuma tabela existente.
-- Aplicar com `npm run migrate` (registra em schema_migrations) ou pelo phpMyAdmin.

CREATE TABLE IF NOT EXISTS schema_migrations (
  version VARCHAR(100) NOT NULL PRIMARY KEY,
  applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Imagens no banco: o site e o dashboard são duas cópias do app, com discos separados.
CREATE TABLE IF NOT EXISTS sim_media (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  mime VARCHAR(50) NOT NULL,
  data MEDIUMBLOB NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sim_categories (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  slug VARCHAR(120) NOT NULL UNIQUE,
  name VARCHAR(80) NOT NULL,
  description VARCHAR(500) NOT NULL DEFAULT '',
  icon VARCHAR(40) NOT NULL DEFAULT '',
  image_id VARCHAR(36) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_sim_categories_media FOREIGN KEY (image_id) REFERENCES sim_media (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sim_items (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  slug VARCHAR(160) NOT NULL UNIQUE,
  category_id VARCHAR(36) NOT NULL,
  name VARCHAR(120) NOT NULL,
  description VARCHAR(500) NOT NULL DEFAULT '',
  guidance TEXT NULL,
  icon VARCHAR(40) NOT NULL DEFAULT '',
  image_id VARCHAR(36) NULL,
  shape ENUM('retangular','cilindrico','irregular') NOT NULL DEFAULT 'retangular',
  width_cm DECIMAL(7,2) NULL,
  height_cm DECIMAL(7,2) NULL,
  depth_cm DECIMAL(7,2) NULL,
  diameter_cm DECIMAL(7,2) NULL,
  storage_volume_m3 DECIMAL(9,4) NULL,
  stackable TINYINT(1) NOT NULL DEFAULT 0,
  keep_upright TINYINT(1) NOT NULL DEFAULT 0,
  can_disassemble TINYINT(1) NOT NULL DEFAULT 0,
  separate_pieces TINYINT(1) NOT NULL DEFAULT 0,
  dis_width_cm DECIMAL(7,2) NULL,
  dis_height_cm DECIMAL(7,2) NULL,
  dis_depth_cm DECIMAL(7,2) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_sim_items_category (category_id, sort_order),
  CONSTRAINT fk_sim_items_category FOREIGN KEY (category_id) REFERENCES sim_categories (id),
  CONSTRAINT fk_sim_items_media FOREIGN KEY (image_id) REFERENCES sim_media (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sim_item_components (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  item_id VARCHAR(36) NOT NULL,
  name VARCHAR(120) NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  shape ENUM('retangular','cilindrico','irregular') NOT NULL DEFAULT 'retangular',
  width_cm DECIMAL(7,2) NULL,
  height_cm DECIMAL(7,2) NULL,
  depth_cm DECIMAL(7,2) NULL,
  diameter_cm DECIMAL(7,2) NULL,
  storage_volume_m3 DECIMAL(9,4) NULL,
  stackable TINYINT(1) NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0,
  KEY idx_sim_components_item (item_id, sort_order),
  CONSTRAINT fk_sim_components_item FOREIGN KEY (item_id) REFERENCES sim_items (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sim_settings (
  setting_key VARCHAR(60) NOT NULL PRIMARY KEY,
  setting_value DECIMAL(10,2) NOT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Regras por box. As medidas, o preço e o status continuam em admin_boxes.
CREATE TABLE IF NOT EXISTS sim_box_rules (
  box_id VARCHAR(36) NOT NULL PRIMARY KEY,
  recommend TINYINT(1) NOT NULL DEFAULT 1,
  usable_height_cm DECIMAL(7,2) NULL,
  door_width_cm DECIMAL(7,2) NULL,
  door_height_cm DECIMAL(7,2) NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO schema_migrations (version) VALUES ('001_simulador_estrutura');
