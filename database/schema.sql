-- ============================================================
-- BugPilot - Normalized MySQL 8.0+ Database Schema
-- ============================================================

CREATE DATABASE IF NOT EXISTS bugpilot
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE bugpilot;

-- 1. Users & RBAC Roles
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('Admin', 'Project Manager', 'Developer', 'Tester', 'Viewer') NOT NULL DEFAULT 'Developer',
  department VARCHAR(100) NOT NULL DEFAULT 'Engineering',
  avatar_url VARCHAR(500) NULL,
  status ENUM('Active', 'Away', 'Invited', 'Inactive') NOT NULL DEFAULT 'Active',
  title VARCHAR(120) NULL,
  timezone VARCHAR(80) NOT NULL DEFAULT 'America/Los_Angeles',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_role (role),
  INDEX idx_users_status (status)
) ENGINE=InnoDB;

-- 2. Projects
CREATE TABLE IF NOT EXISTS projects (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(140) NOT NULL,
  project_key VARCHAR(16) NOT NULL UNIQUE,
  description TEXT NULL,
  owner_id INT NOT NULL,
  start_date DATE NOT NULL,
  target_date DATE NOT NULL,
  status ENUM('Active', 'On Hold', 'Completed', 'Archived') NOT NULL DEFAULT 'Active',
  color VARCHAR(20) NOT NULL DEFAULT '#556EE6',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_projects_owner FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE RESTRICT,
  INDEX idx_projects_status (status)
) ENGINE=InnoDB;

-- 3. Project Members (Many-to-Many)
CREATE TABLE IF NOT EXISTS project_members (
  project_id INT NOT NULL,
  user_id INT NOT NULL,
  joined_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (project_id, user_id),
  CONSTRAINT fk_pm_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_pm_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 3b. Project Modules (Project -> many Modules hierarchy)
CREATE TABLE IF NOT EXISTS modules (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  name VARCHAR(140) NOT NULL,
  module_key VARCHAR(16) NOT NULL,
  description TEXT NULL,
  owner_id INT NOT NULL,
  start_date DATE NOT NULL,
  target_date DATE NOT NULL,
  status ENUM('Active', 'On Hold', 'Completed', 'Archived') NOT NULL DEFAULT 'Active',
  color VARCHAR(20) NOT NULL DEFAULT '#556EE6',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_modules_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_modules_owner FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE RESTRICT,
  UNIQUE KEY uq_module_project_key (project_id, module_key),
  INDEX idx_modules_project (project_id),
  INDEX idx_modules_status (status)
) ENGINE=InnoDB;

-- 3c. Module Members (Many-to-Many)
CREATE TABLE IF NOT EXISTS module_members (
  module_id INT NOT NULL,
  user_id INT NOT NULL,
  joined_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (module_id, user_id),
  CONSTRAINT fk_mm_module FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE CASCADE,
  CONSTRAINT fk_mm_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 4. Sprints
CREATE TABLE IF NOT EXISTS sprints (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  name VARCHAR(140) NOT NULL,
  goal TEXT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status ENUM('Planned', 'Active', 'Completed') NOT NULL DEFAULT 'Planned',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_sprints_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  INDEX idx_sprints_status (status)
) ENGINE=InnoDB;

-- 5. Labels
CREATE TABLE IF NOT EXISTS labels (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(60) NOT NULL UNIQUE,
  color VARCHAR(20) NOT NULL DEFAULT '#556EE6'
) ENGINE=InnoDB;

-- 6. Issues
CREATE TABLE IF NOT EXISTS issues (
  id INT AUTO_INCREMENT PRIMARY KEY,
  issue_key VARCHAR(32) NOT NULL UNIQUE,
  title VARCHAR(220) NOT NULL,
  description TEXT NOT NULL,
  project_id INT NOT NULL,
  module_id INT NULL,
  sprint_id INT NULL,
  issue_type ENUM('Bug', 'Feature', 'Task', 'Improvement') NOT NULL DEFAULT 'Bug',
  priority ENUM('Critical', 'High', 'Medium', 'Low') NOT NULL DEFAULT 'Medium',
  severity ENUM('Blocker', 'Critical', 'Major', 'Minor', 'Trivial') NOT NULL DEFAULT 'Major',
  status ENUM('Open', 'In Progress', 'In Review', 'Resolved', 'Closed', 'Reopened') NOT NULL DEFAULT 'Open',
  assignee_id INT NULL,
  reporter_id INT NOT NULL,
  due_date DATE NULL,
  environment VARCHAR(120) NULL,
  affected_version VARCHAR(60) NULL,
  fixed_version VARCHAR(60) NULL,
  steps_to_reproduce TEXT NULL,
  expected_result TEXT NULL,
  actual_result TEXT NULL,
  story_points INT NOT NULL DEFAULT 3,
  reopened_count INT NOT NULL DEFAULT 0,
  resolved_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_issues_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_issues_module FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE SET NULL,
  CONSTRAINT fk_issues_sprint FOREIGN KEY (sprint_id) REFERENCES sprints(id) ON DELETE SET NULL,
  CONSTRAINT fk_issues_assignee FOREIGN KEY (assignee_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_issues_reporter FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE RESTRICT,
  INDEX idx_issues_status (status),
  INDEX idx_issues_priority (priority),
  INDEX idx_issues_severity (severity),
  INDEX idx_issues_project (project_id),
  INDEX idx_issues_module (module_id),
  INDEX idx_issues_assignee (assignee_id),
  INDEX idx_issues_sprint (sprint_id),
  INDEX idx_issues_created (created_at)
) ENGINE=InnoDB;

-- 7. Issue Labels (Many-to-Many)
CREATE TABLE IF NOT EXISTS issue_labels (
  issue_id INT NOT NULL,
  label_id INT NOT NULL,
  PRIMARY KEY (issue_id, label_id),
  CONSTRAINT fk_il_issue FOREIGN KEY (issue_id) REFERENCES issues(id) ON DELETE CASCADE,
  CONSTRAINT fk_il_label FOREIGN KEY (label_id) REFERENCES labels(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 8. Issue Attachments (metadata)
CREATE TABLE IF NOT EXISTS attachments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  issue_id INT NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  file_size INT NOT NULL DEFAULT 0,
  mime_type VARCHAR(120) NOT NULL DEFAULT 'application/octet-stream',
  uploaded_by INT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_att_issue FOREIGN KEY (issue_id) REFERENCES issues(id) ON DELETE CASCADE,
  CONSTRAINT fk_att_user FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 9. Comments
CREATE TABLE IF NOT EXISTS comments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  issue_id INT NOT NULL,
  author_id INT NOT NULL,
  body TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_comments_issue FOREIGN KEY (issue_id) REFERENCES issues(id) ON DELETE CASCADE,
  CONSTRAINT fk_comments_author FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE RESTRICT,
  INDEX idx_comments_issue (issue_id)
) ENGINE=InnoDB;

-- 10. Activity History
CREATE TABLE IF NOT EXISTS activity_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  issue_id INT NULL,
  project_id INT NULL,
  actor_id INT NOT NULL,
  action_type VARCHAR(60) NOT NULL,
  summary VARCHAR(320) NOT NULL,
  metadata JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_act_issue FOREIGN KEY (issue_id) REFERENCES issues(id) ON DELETE CASCADE,
  CONSTRAINT fk_act_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_act_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE RESTRICT,
  INDEX idx_act_created (created_at),
  INDEX idx_act_issue (issue_id)
) ENGINE=InnoDB;

-- 11. Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  issue_id INT NULL,
  type VARCHAR(50) NOT NULL,
  title VARCHAR(180) NOT NULL,
  message VARCHAR(360) NOT NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_notif_issue FOREIGN KEY (issue_id) REFERENCES issues(id) ON DELETE CASCADE,
  INDEX idx_notif_user_read (user_id, is_read)
) ENGINE=InnoDB;

-- 12. Workspace Settings
CREATE TABLE IF NOT EXISTS workspace_settings (
  id INT PRIMARY KEY,
  workspace_name VARCHAR(120) NOT NULL DEFAULT 'Acme Engineering',
  workspace_slug VARCHAR(120) NOT NULL DEFAULT 'acme-engineering',
  default_issue_type ENUM('Bug', 'Feature', 'Task', 'Improvement') NOT NULL DEFAULT 'Bug',
  default_priority ENUM('Critical', 'High', 'Medium', 'Low') NOT NULL DEFAULT 'Medium',
  default_severity ENUM('Blocker', 'Critical', 'Major', 'Minor', 'Trivial') NOT NULL DEFAULT 'Major',
  default_assignee_rule ENUM('Unassigned', 'Project Owner', 'Reporter') NOT NULL DEFAULT 'Project Owner',
  issue_key_prefix VARCHAR(16) NOT NULL DEFAULT 'BUG',
  require_repro_steps TINYINT(1) NOT NULL DEFAULT 0,
  auto_close_days INT NOT NULL DEFAULT 14,
  workflow_statuses JSON NOT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;
