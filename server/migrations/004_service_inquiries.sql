-- Non-destructive migration for service-specific HIRE ISOKO TV inquiries, private attachments, and status history
CREATE TABLE IF NOT EXISTS service_inquiries (
  id VARCHAR(64) PRIMARY KEY,
  reference_code VARCHAR(32) NOT NULL UNIQUE,
  service_slug VARCHAR(140) NOT NULL,
  service_title VARCHAR(255) NOT NULL,
  full_name VARCHAR(160) NOT NULL,
  organization VARCHAR(200) NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(60) NOT NULL,
  project_title VARCHAR(255) NOT NULL,
  summary TEXT NOT NULL,
  details_json JSON NOT NULL,
  estimated_budget VARCHAR(160) NULL,
  expected_date VARCHAR(160) NULL,
  location VARCHAR(200) NULL,
  status ENUM('NEW', 'REVIEWING', 'CONTACTED', 'QUOTATION_SENT', 'IN_PROGRESS', 'COMPLETED', 'REJECTED') NOT NULL DEFAULT 'NEW',
  internal_notes TEXT NULL,
  email_delivery_status ENUM('sent', 'not_configured', 'failed') NOT NULL DEFAULT 'not_configured',
  customer_email_status ENUM('sent', 'not_configured', 'failed') NOT NULL DEFAULT 'not_configured',
  submission_fingerprint CHAR(64) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_service_inquiries_filter (service_slug, status, created_at),
  INDEX idx_service_inquiries_status_created (status, created_at),
  INDEX idx_service_inquiries_fingerprint (submission_fingerprint, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS service_inquiry_attachments (
  id VARCHAR(64) PRIMARY KEY,
  inquiry_id VARCHAR(64) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  stored_name VARCHAR(255) NOT NULL UNIQUE,
  mime_type VARCHAR(160) NOT NULL,
  size_bytes INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_inquiry_attachments_inquiry (inquiry_id),
  CONSTRAINT fk_inquiry_attachments_inquiry
    FOREIGN KEY (inquiry_id) REFERENCES service_inquiries(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS service_inquiry_history (
  id VARCHAR(64) PRIMARY KEY,
  inquiry_id VARCHAR(64) NOT NULL,
  action VARCHAR(64) NOT NULL,
  previous_status ENUM('NEW', 'REVIEWING', 'CONTACTED', 'QUOTATION_SENT', 'IN_PROGRESS', 'COMPLETED', 'REJECTED') NULL,
  new_status ENUM('NEW', 'REVIEWING', 'CONTACTED', 'QUOTATION_SENT', 'IN_PROGRESS', 'COMPLETED', 'REJECTED') NOT NULL,
  note TEXT NULL,
  actor_user_id VARCHAR(64) NULL,
  actor_email VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_inquiry_history_inquiry (inquiry_id, created_at),
  CONSTRAINT fk_inquiry_history_inquiry
    FOREIGN KEY (inquiry_id) REFERENCES service_inquiries(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
