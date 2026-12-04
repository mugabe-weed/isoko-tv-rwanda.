-- ISOKO TV RWANDA LTD — Corporate Media Production Platform Additive Schema (003)
-- Non-destructive migration: creates corporate tables while preserving all existing YouTube, community, user, and analytics tables.

CREATE TABLE IF NOT EXISTS company_profile_sections (
  id VARCHAR(64) PRIMARY KEY,
  section_key VARCHAR(80) NOT NULL UNIQUE,
  title VARCHAR(255) NOT NULL,
  subtitle VARCHAR(500) NULL,
  content LONGTEXT NOT NULL,
  metadata_json JSON NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  updated_by VARCHAR(64) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_company_section_sort (sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS services (
  id VARCHAR(64) PRIMARY KEY,
  slug VARCHAR(100) NOT NULL UNIQUE,
  title VARCHAR(200) NOT NULL,
  subtitle VARCHAR(300) NOT NULL,
  summary TEXT NOT NULL,
  description LONGTEXT NOT NULL,
  deliverables_json JSON NOT NULL,
  category_label VARCHAR(120) NOT NULL,
  hero_image_url VARCHAR(512) NOT NULL,
  icon_name VARCHAR(64) NOT NULL DEFAULT 'Film',
  sort_order INT NOT NULL DEFAULT 0,
  is_featured TINYINT(1) NOT NULL DEFAULT 1,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_services_sort (sort_order, is_published)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS portfolio_projects (
  id VARCHAR(64) PRIMARY KEY,
  slug VARCHAR(120) NOT NULL UNIQUE,
  title VARCHAR(255) NOT NULL,
  category_slug VARCHAR(100) NOT NULL,
  client_name VARCHAR(200) NULL,
  summary TEXT NOT NULL,
  description LONGTEXT NOT NULL,
  credits_json JSON NOT NULL,
  video_url VARCHAR(512) NULL,
  youtube_id VARCHAR(32) NULL,
  cover_image_url VARCHAR(512) NOT NULL,
  gallery_json JSON NOT NULL,
  production_date VARCHAR(64) NULL,
  location VARCHAR(160) NOT NULL DEFAULT 'Kigali, Rwanda',
  is_placeholder TINYINT(1) NOT NULL DEFAULT 0,
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_portfolio_category (category_slug, is_published),
  INDEX idx_portfolio_featured (is_featured, created_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS news_articles (
  id VARCHAR(64) PRIMARY KEY,
  slug VARCHAR(140) NOT NULL UNIQUE,
  title VARCHAR(255) NOT NULL,
  excerpt TEXT NOT NULL,
  content LONGTEXT NOT NULL,
  category VARCHAR(100) NOT NULL,
  tags_json JSON NOT NULL,
  article_type ENUM('news', 'behind_the_scenes') NOT NULL DEFAULT 'news',
  cover_image_url VARCHAR(512) NOT NULL,
  gallery_json JSON NOT NULL,
  author_name VARCHAR(160) NOT NULL,
  author_role VARCHAR(160) NOT NULL DEFAULT 'Editorial Desk',
  is_placeholder TINYINT(1) NOT NULL DEFAULT 0,
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  status ENUM('published', 'draft') NOT NULL DEFAULT 'published',
  published_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_news_type_status (article_type, status, published_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS casting_opportunities (
  id VARCHAR(64) PRIMARY KEY,
  slug VARCHAR(140) NOT NULL UNIQUE,
  title VARCHAR(255) NOT NULL,
  role_type ENUM('actor', 'model', 'photographer', 'filmmaker', 'voice_talent', 'crew') NOT NULL,
  category VARCHAR(120) NOT NULL,
  location VARCHAR(160) NOT NULL DEFAULT 'Kigali, Rwanda',
  deadline VARCHAR(64) NULL,
  description LONGTEXT NOT NULL,
  requirements_json JSON NOT NULL,
  compensation_info VARCHAR(255) NULL,
  is_placeholder TINYINT(1) NOT NULL DEFAULT 0,
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  status ENUM('open', 'closed', 'draft') NOT NULL DEFAULT 'open',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_casting_status (status, created_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS talent_profiles (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NULL,
  full_name VARCHAR(160) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(60) NOT NULL,
  location VARCHAR(160) NOT NULL DEFAULT 'Kigali, Rwanda',
  specialty ENUM('actor', 'model', 'photographer', 'filmmaker', 'editor', 'animator', 'voice_talent') NOT NULL,
  bio TEXT NOT NULL,
  skills_json JSON NOT NULL,
  portfolio_url VARCHAR(512) NULL,
  avatar_url VARCHAR(512) NULL,
  cv_file_path VARCHAR(512) NULL,
  portfolio_file_path VARCHAR(512) NULL,
  status ENUM('pending', 'approved', 'archived') NOT NULL DEFAULT 'pending',
  is_public_showcase TINYINT(1) NOT NULL DEFAULT 0,
  is_placeholder TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_talent_status_specialty (status, specialty, is_public_showcase)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS casting_applications (
  id VARCHAR(64) PRIMARY KEY,
  opportunity_id VARCHAR(64) NOT NULL,
  user_id VARCHAR(64) NULL,
  applicant_name VARCHAR(160) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(60) NOT NULL,
  location VARCHAR(160) NOT NULL DEFAULT 'Kigali, Rwanda',
  cover_note TEXT NOT NULL,
  portfolio_url VARCHAR(512) NULL,
  cv_file_path VARCHAR(512) NULL,
  portfolio_file_path VARCHAR(512) NULL,
  tracking_code VARCHAR(32) NOT NULL UNIQUE,
  status ENUM('submitted', 'shortlisted', 'audition', 'selected', 'rejected') NOT NULL DEFAULT 'submitted',
  reviewer_notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_ca_opp FOREIGN KEY (opportunity_id) REFERENCES casting_opportunities(id) ON DELETE CASCADE,
  INDEX idx_ca_opp_status (opportunity_id, status),
  INDEX idx_ca_tracking (tracking_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS team_members (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  role_title VARCHAR(180) NOT NULL,
  department VARCHAR(120) NOT NULL,
  bio TEXT NOT NULL,
  photo_url VARCHAR(512) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_placeholder TINYINT(1) NOT NULL DEFAULT 0,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_team_sort (sort_order, is_published)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS clients_partners (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  sector VARCHAR(120) NOT NULL,
  website_url VARCHAR(512) NULL,
  logo_url VARCHAR(512) NULL,
  description TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_placeholder TINYINT(1) NOT NULL DEFAULT 0,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_clients_sort (sort_order, is_published)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS media_assets (
  id VARCHAR(64) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  stored_name VARCHAR(255) NOT NULL UNIQUE,
  mime_type VARCHAR(120) NOT NULL,
  size_bytes INT NOT NULL,
  category VARCHAR(80) NOT NULL DEFAULT 'general',
  url_path VARCHAR(512) NOT NULL,
  alt_text VARCHAR(255) NULL,
  uploaded_by VARCHAR(64) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_media_category (category, created_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS contact_message_details (
  message_id VARCHAR(64) PRIMARY KEY,
  inquiry_type ENUM('general', 'project', 'service', 'partnership') NOT NULL DEFAULT 'general',
  phone VARCHAR(60) NULL,
  organization VARCHAR(200) NULL,
  service_slug VARCHAR(100) NULL,
  budget_range VARCHAR(120) NULL,
  timeline VARCHAR(120) NULL,
  CONSTRAINT fk_cmd_msg FOREIGN KEY (message_id) REFERENCES contact_messages(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
