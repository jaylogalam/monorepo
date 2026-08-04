-- Production-grade: Non-enumerable, collision-resistant string ID (UUIDv7, ULID, or prefixed ID like usr_...)
-- Prevents IDOR enumeration attacks and index fragmentation.
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
