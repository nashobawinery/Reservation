-- Create unique index for ticketed event reservations
-- Prevents the same customer from booking the same time slot twice on the same day
-- Only applies to non-cancelled reservations with a time_slot_id
CREATE UNIQUE INDEX IF NOT EXISTS idx_ticketed_reservation_unique 
ON reservations (time_slot_id, DATE(reservation_date), customer_email) 
WHERE status <> 'cancelled' AND time_slot_id IS NOT NULL;
