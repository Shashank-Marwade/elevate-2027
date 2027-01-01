CREATE TABLE IF NOT EXISTS life_records (
 user_id TEXT NOT NULL,
 key TEXT NOT NULL,
 value TEXT NOT NULL,
 updated_at TEXT NOT NULL,
 PRIMARY KEY (user_id,key)
);
