-- Runs once on first container start (docker-entrypoint-initdb.d).
-- Prisma cannot express extensions, so pgvector is enabled here.
CREATE EXTENSION IF NOT EXISTS vector;

-- Case-insensitive email lookups without a functional index on every query.
CREATE EXTENSION IF NOT EXISTS citext;
