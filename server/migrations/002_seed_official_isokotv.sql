-- ISOKO TV RWANDA — Official Roles, Permissions, Categories, and Verified @ISOKOTVRW Settings Seed
-- Note: Zero hardcoded admin credentials and zero fake demo comments are seeded here.

INSERT IGNORE INTO roles (id, name, description) VALUES
  ('role-super-admin', 'SUPER_ADMIN', 'Full platform ownership, user role assignment, and settings'),
  ('role-admin', 'ADMIN', 'Manage content, moderation, messages, subscribers, and YouTube sync'),
  ('role-editor', 'EDITOR', 'Manage videos, categories, series, and featured content'),
  ('role-moderator', 'MODERATOR', 'Moderate community comments, reports, and contact inbox'),
  ('role-viewer', 'VIEWER', 'Authenticated viewer able to comment, react, and report');

INSERT IGNORE INTO permissions (id, code, description) VALUES
  ('perm-videos-write', 'videos:write', 'Create, update, and feature videos'),
  ('perm-videos-delete', 'videos:delete', 'Delete videos from catalog'),
  ('perm-categories-write', 'categories:write', 'Create and manage editorial categories'),
  ('perm-series-write', 'series:write', 'Create and manage series and episodes'),
  ('perm-comments-moderate', 'comments:moderate', 'Approve, flag, reject, delete comments and block users'),
  ('perm-contact-manage', 'contact:manage', 'Read, update status, and delete contact inbox messages'),
  ('perm-newsletter-manage', 'newsletter:manage', 'View and export newsletter subscribers'),
  ('perm-youtube-sync', 'youtube:sync', 'Trigger YouTube Data API v3 sync'),
  ('perm-settings-manage', 'settings:manage', 'Update platform settings and view audit logs'),
  ('perm-users-manage', 'users:manage', 'Assign user roles and manage accounts');

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT 'role-super-admin', id FROM permissions;

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT 'role-admin', id FROM permissions WHERE code <> 'users:manage';

INSERT IGNORE INTO role_permissions (role_id, permission_id) VALUES
  ('role-editor', 'perm-videos-write'),
  ('role-editor', 'perm-categories-write'),
  ('role-editor', 'perm-series-write'),
  ('role-editor', 'perm-youtube-sync'),
  ('role-moderator', 'perm-comments-moderate'),
  ('role-moderator', 'perm-contact-manage');

INSERT IGNORE INTO site_settings (setting_key, setting_value) VALUES
  ('channel_handle', '@ISOKOTVRW'),
  ('channel_id', 'UClQ7x0H6ihKBGmf8yxbkdBA'),
  ('uploads_playlist_id', 'UUlQ7x0H6ihKBGmf8yxbkdBA'),
  ('brand_name', 'ISOKO TV RWANDA'),
  ('default_language', 'en');
