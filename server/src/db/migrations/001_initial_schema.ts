/**
 * 001 - Initial schema.
 * Entities: users, categories (with form_schema & document_template), requests (with form_data), comments, audit_logs.
 */
export const migration001 = {
  version: '001',
  name: 'initial_schema',
  up: /* sql */ `
    CREATE TABLE users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      email         TEXT    NOT NULL UNIQUE COLLATE NOCASE,
      full_name     TEXT    NOT NULL CHECK (length(full_name) BETWEEN 2 AND 120),
      password_hash TEXT    NOT NULL,
      role          TEXT    NOT NULL CHECK (role IN ('student', 'advisor', 'admin')),
      department    TEXT,
      is_active     INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
      created_at    TEXT    NOT NULL
    );

    CREATE TABLE categories (
      id                INTEGER PRIMARY KEY AUTOINCREMENT,
      slug              TEXT    NOT NULL UNIQUE,
      name              TEXT    NOT NULL,
      description       TEXT    NOT NULL DEFAULT '',
      sla_days          INTEGER NOT NULL DEFAULT 5 CHECK (sla_days > 0),
      form_schema       TEXT    NOT NULL DEFAULT '[]',
      document_template TEXT    NOT NULL DEFAULT ''
    );

    CREATE TABLE requests (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      advisor_id  INTEGER REFERENCES users(id) ON DELETE SET NULL,
      category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
      title       TEXT    NOT NULL CHECK (length(title) BETWEEN 5 AND 160),
      description TEXT    NOT NULL DEFAULT '',
      form_data   TEXT    NOT NULL DEFAULT '{}',
      priority    TEXT    NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high')),
      status      TEXT    NOT NULL DEFAULT 'submitted'
                  CHECK (status IN ('submitted', 'in_review', 'needs_info', 'approved', 'rejected', 'closed')),
      created_at  TEXT    NOT NULL,
      updated_at  TEXT    NOT NULL,
      resolved_at TEXT
    );

    CREATE INDEX idx_requests_student_created ON requests (student_id, created_at DESC);
    CREATE INDEX idx_requests_advisor_status  ON requests (advisor_id, status);
    CREATE INDEX idx_requests_status_created  ON requests (status, created_at DESC);
    CREATE INDEX idx_requests_category        ON requests (category_id);

    CREATE TABLE comments (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      request_id  INTEGER NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
      author_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      body        TEXT    NOT NULL CHECK (length(body) BETWEEN 1 AND 2000),
      is_internal INTEGER NOT NULL DEFAULT 0 CHECK (is_internal IN (0, 1)),
      created_at  TEXT    NOT NULL
    );

    CREATE INDEX idx_comments_request_created ON comments (request_id, created_at);

    CREATE TABLE audit_logs (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_id    INTEGER REFERENCES users(id) ON DELETE SET NULL,
      action      TEXT    NOT NULL,
      entity_type TEXT    NOT NULL,
      entity_id   INTEGER,
      details     TEXT,
      ip          TEXT,
      created_at  TEXT    NOT NULL
    );

    CREATE INDEX idx_audit_created ON audit_logs (created_at DESC);
    CREATE INDEX idx_audit_entity  ON audit_logs (entity_type, entity_id);
  `,
};
