-- Migration: Add unique constraint to prevent double-booking of tables
-- This partial index ensures only one non-cancelled reservation can occupy
-- a table at a specific date and time, preventing race conditions.

CREATE UNIQUE INDEX IF NOT EXISTS idx_table_reservation_unique 
ON reservations (table_id, DATE(reservation_date), reservation_time) 
WHERE status <> 'cancelled';

-- Note: Using partial index (WHERE status <> 'cancelled') allows multiple
-- cancelled reservations for the same slot without constraint violations
