CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS btree_gin;

CREATE INDEX bookings_user_address_search_idx
  ON bookings USING gin (user_id, pickup_address gin_trgm_ops);
