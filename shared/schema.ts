import { sql } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  varchar,
  decimal,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "resy_sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_resy_session_expire").on(table.expire)],
);

// User roles for access control
export const userRoles = ['admin', 'manager', 'staff', 'viewer'] as const;
export type UserRole = typeof userRoles[number];

// User storage table for Replit Auth (admin users)
export const users = pgTable("resy_users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: varchar("role").notNull().default('viewer'), // admin, manager, staff, viewer
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

// Schema for updating user roles
export const updateUserRoleSchema = z.object({
  role: z.enum(userRoles),
  isActive: z.boolean().optional(),
});

// Site settings table for customizable header and branding
export const siteSettings = pgTable("resy_site_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  headerTitle: text("header_title").notNull().default("Nashoba Valley Winery"),
  headerSubtitle: text("header_subtitle").notNull().default("Experience the finest wines and dining"),
  headerImageUrl: text("header_image_url"),
  // Company information
  companyName: text("company_name").default("Nashoba Valley Winery"),
  companyAddress: text("company_address"),
  companyCity: text("company_city"),
  companyState: text("company_state"),
  companyZipCode: text("company_zip_code"),
  companyPhone: text("company_phone"),
  companyEmail: text("company_email"),
  companyWebsite: text("company_website"),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertSiteSettingsSchema = createInsertSchema(siteSettings).omit({
  id: true,
  updatedAt: true,
}).extend({
  companyPhone: z.string().optional().refine(
    (val) => !val || /^[\d\s\-().+]*$/.test(val),
    { message: "Please enter a valid phone number" }
  ),
  companyEmail: z.string().optional().refine(
    (val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
    { message: "Please enter a valid email address" }
  ),
  companyWebsite: z.string().optional().refine(
    (val) => !val || /^https?:\/\/.+/.test(val),
    { message: "Please enter a valid URL starting with http:// or https://" }
  ),
});

export type InsertSiteSettings = z.infer<typeof insertSiteSettingsSchema>;
export type SiteSettings = typeof siteSettings.$inferSelect;

// Footer links table for customizable footer navigation
export const footerLinks = pgTable("resy_footer_links", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  url: text("url").notNull(),
  iconUrl: text("icon_url"),
  displayOrder: integer("display_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertFooterLinkSchema = createInsertSchema(footerLinks).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  name: z.string().min(1, "Name is required"),
  url: z.string().min(1, "URL is required"),
  displayOrder: z.number().int().min(0).default(0),
});

export type InsertFooterLink = z.infer<typeof insertFooterLinkSchema>;
export type FooterLink = typeof footerLinks.$inferSelect;

// Locations table (physical locations that can host experiences)
export const locations = pgTable("resy_locations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  address: text("address"),
  reservationCloseTime: varchar("reservation_close_time", { length: 5 }), // Last reservation time (e.g., "19:30")
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertLocationSchema = createInsertSchema(locations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertLocation = z.infer<typeof insertLocationSchema>;
export type Location = typeof locations.$inferSelect;

// Tables at each location (for table reservations)
export const locationTables = pgTable("resy_location_tables", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  locationId: varchar("location_id").notNull().references(() => locations.id, { onDelete: 'cascade' }),
  tableLabel: varchar("table_label", { length: 5 }).notNull(), // Alphanumeric, max 5 characters: "1", "2A", "PT10", etc.
  minCapacity: integer("min_capacity").notNull(), // minimum party size
  maxCapacity: integer("max_capacity").notNull(), // maximum party size
  combinableWith: text("combinable_with").array().default(sql`'{}'::text[]`), // Array of table IDs that can combine with this one
  priority: integer("priority").notNull().default(0), // Higher priority tables are selected first
  isPaused: boolean("is_paused").notNull().default(false), // Temporarily pause table from being used
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

const baseLocationTableSchema = createInsertSchema(locationTables).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  tableLabel: z.string().max(5).regex(/^[a-zA-Z0-9]+$/, "Table label must be alphanumeric"),
  minCapacity: z.number().min(1, "Minimum capacity must be at least 1"),
  maxCapacity: z.number().min(1, "Maximum capacity must be at least 1"),
});

export const insertLocationTableSchema = baseLocationTableSchema.refine(
  data => data.maxCapacity >= data.minCapacity,
  {
    message: "Maximum capacity must be greater than or equal to minimum capacity",
    path: ["maxCapacity"],
  }
);

export const updateLocationTableSchema = baseLocationTableSchema.partial().refine(
  data => {
    // Only validate if both fields are present
    if (data.maxCapacity !== undefined && data.minCapacity !== undefined) {
      return data.maxCapacity >= data.minCapacity;
    }
    return true;
  },
  {
    message: "Maximum capacity must be greater than or equal to minimum capacity",
    path: ["maxCapacity"],
  }
);

export type InsertLocationTable = z.infer<typeof insertLocationTableSchema>;
export type UpdateLocationTable = z.infer<typeof updateLocationTableSchema>;
export type LocationTable = typeof locationTables.$inferSelect;

// Experiences table (Winery Tours, J's Restaurant, etc.)
export const experiences = pgTable("resy_experiences", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"), // Legacy field (kept for backward compatibility)
  shortDescription: varchar("short_description", { length: 200 }),
  longDescription: varchar("long_description", { length: 1000 }),
  location: text("location"), // Legacy location field (kept for backward compatibility)
  locationId: varchar("location_id").references(() => locations.id, { onDelete: 'set null' }), // Link to locations table
  imageUrl: text("image_url"),
  primaryImageKey: text("primary_image_key"), // Object storage key for primary image
  secondaryImageKey: text("secondary_image_key"), // Object storage key for secondary image
  isExternal: boolean("is_external").notNull().default(false),
  externalUrl: text("external_url"),
  reservationType: text("reservation_type"), // 'ticketed' | 'table' | null (if external)
  price: decimal("price", { precision: 10, scale: 2 }), // for ticketed events
  showPrice: boolean("show_price").notNull().default(true), // Toggle to show/hide price on public pages
  showWaitlist: boolean("show_waitlist").notNull().default(false), // Enable waitlist for this experience
  advanceBookingDays: integer("advance_booking_days"), // How many days in advance tickets can be purchased (null = no limit)
  closedMessage: text("closed_message"), // Custom message when location is closed
  fullyBookedMessage: text("fully_booked_message"), // Custom message when fully booked
  privateEventMessage: text("private_event_message"), // Custom message for private events
  pointsEarned: integer("points_earned").notNull().default(0), // Loyalty points earned when booking this experience
  displayOrder: integer("display_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

const baseExperienceSchema = createInsertSchema(experiences).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  price: z.string().optional().nullable(),
  shortDescription: z.string().max(200).optional().nullable(),
  longDescription: z.string().max(1000).optional().nullable(),
  externalUrl: z.string().url("Please enter a valid URL (e.g., https://example.com)").optional().nullable().or(z.literal("")),
  displayOrder: z.number().int().min(0, "Display order must be a non-negative number").default(0),
  pointsEarned: z.number().int().min(0, "Points must be a non-negative number").default(0),
});

export const insertExperienceSchema = baseExperienceSchema.refine(
  data => {
    // If external, require valid externalUrl
    if (data.isExternal) {
      return !!data.externalUrl && data.externalUrl.trim().length > 0;
    }
    return true;
  },
  {
    message: "External URL is required for external experiences",
    path: ["externalUrl"],
  }
).refine(
  data => {
    // If internal (not external), require locationId
    if (!data.isExternal) {
      return !!data.locationId;
    }
    return true;
  },
  {
    message: "Location is required for internal bookings",
    path: ["locationId"],
  }
).refine(
  data => {
    // If internal (not external), require reservationType
    if (!data.isExternal) {
      return !!data.reservationType;
    }
    return true;
  },
  {
    message: "Reservation type is required for internal bookings",
    path: ["reservationType"],
  }
);

export const updateExperienceSchema = baseExperienceSchema.partial().refine(
  data => {
    // If external is being set to true, require valid externalUrl
    if (data.isExternal === true) {
      return !!data.externalUrl && data.externalUrl.trim().length > 0;
    }
    return true;
  },
  {
    message: "External URL is required for external experiences",
    path: ["externalUrl"],
  }
).refine(
  data => {
    // If isExternal is being set to false AND locationId is provided (or being cleared), require locationId
    // Only validate if isExternal is explicitly being changed to false in this update
    if (data.isExternal === false && data.locationId !== undefined) {
      return !!data.locationId;
    }
    return true;
  },
  {
    message: "Location is required for internal bookings",
    path: ["locationId"],
  }
).refine(
  data => {
    // If isExternal is being set to false AND reservationType is provided (or being cleared), require reservationType
    // Only validate if isExternal is explicitly being changed to false in this update
    if (data.isExternal === false && data.reservationType !== undefined) {
      return !!data.reservationType;
    }
    return true;
  },
  {
    message: "Reservation type is required for internal bookings",
    path: ["reservationType"],
  }
);

export type InsertExperience = z.infer<typeof insertExperienceSchema>;
export type UpdateExperience = z.infer<typeof updateExperienceSchema>;
export type Experience = typeof experiences.$inferSelect;

// Time slots for ticketed events (e.g., Tours at 1pm and 3pm on Saturdays)
export const timeSlots = pgTable("resy_time_slots", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  experienceId: varchar("experience_id").notNull().references(() => experiences.id, { onDelete: 'cascade' }),
  dayOfWeek: integer("day_of_week").notNull(), // 0 = Sunday, 6 = Saturday
  time: text("time").notNull(), // "13:00", "15:00"
  capacity: integer("capacity").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertTimeSlotSchema = createInsertSchema(timeSlots).omit({
  id: true,
  createdAt: true,
});

export type InsertTimeSlot = z.infer<typeof insertTimeSlotSchema>;
export type TimeSlot = typeof timeSlots.$inferSelect;

// Reservations/Bookings
export const reservations = pgTable("resy_reservations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  experienceId: varchar("experience_id").notNull().references(() => experiences.id, { onDelete: 'cascade' }),
  timeSlotId: varchar("time_slot_id").references(() => timeSlots.id, { onDelete: 'set null' }), // for ticketed events
  locationId: varchar("location_id").references(() => locations.id, { onDelete: 'set null' }), // for table reservations
  tableId: varchar("table_id").references(() => locationTables.id, { onDelete: 'set null' }), // specific table booked
  customerId: varchar("customer_id"), // Optional link to customer profile
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email").notNull(),
  customerPhone: text("customer_phone"),
  reservationDate: timestamp("reservation_date").notNull(),
  reservationTime: text("reservation_time"), // "13:00" for time slot or general time
  partySize: integer("party_size"), // for table reservations
  ticketQuantity: integer("ticket_quantity"), // for ticketed events
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }),
  discountCode: text("discount_code"), // Applied discount code
  status: text("status").notNull().default('pending'), // 'pending' | 'confirmed' | 'cancelled'
  paymentIntentId: text("payment_intent_id"), // Stripe payment intent ID
  specialRequests: text("special_requests"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertReservationSchema = createInsertSchema(reservations).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  reservationDate: z.string(),
  totalAmount: z.string().optional().nullable(),
});

export type InsertReservation = z.infer<typeof insertReservationSchema>;
export type Reservation = typeof reservations.$inferSelect;

// Waitlist entries for when reservations are unavailable
export const waitlist = pgTable("resy_waitlist", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  experienceId: varchar("experience_id").notNull().references(() => experiences.id, { onDelete: 'cascade' }),
  locationId: varchar("location_id").references(() => locations.id, { onDelete: 'set null' }),
  requestedDate: timestamp("requested_date").notNull(),
  partySize: integer("party_size").notNull(),
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email").notNull(),
  customerPhone: text("customer_phone"),
  status: text("status").notNull().default('pending'), // 'pending' | 'contacted' | 'converted' | 'expired'
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertWaitlistSchema = createInsertSchema(waitlist).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  requestedDate: z.string(),
});

export type InsertWaitlist = z.infer<typeof insertWaitlistSchema>;
export type Waitlist = typeof waitlist.$inferSelect;

// Private events: block specific meal periods for private events
export const privateEvents = pgTable("resy_private_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  locationId: varchar("location_id").notNull().references(() => locations.id, { onDelete: 'cascade' }),
  mealPeriodId: varchar("meal_period_id").notNull().references(() => mealPeriods.id, { onDelete: 'cascade' }),
  date: varchar("date", { length: 10 }).notNull(), // YYYY-MM-DD format
  startTime: varchar("start_time", { length: 5 }).notNull(), // HH:MM format
  endTime: varchar("end_time", { length: 5 }).notNull(), // HH:MM format
  message: text("message").notNull(), // Custom message to display (e.g., "Closed for private event")
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertPrivateEventSchema = createInsertSchema(privateEvents).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertPrivateEvent = z.infer<typeof insertPrivateEventSchema>;
export type PrivateEvent = typeof privateEvents.$inferSelect;

// Special dates: close specific experiences for date ranges (vacations, short staffing, etc.)
export const specialDates = pgTable("resy_special_dates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  experienceId: varchar("experience_id").notNull().references(() => experiences.id, { onDelete: 'cascade' }),
  startDate: varchar("start_date", { length: 10 }).notNull(), // YYYY-MM-DD format
  endDate: varchar("end_date", { length: 10 }), // YYYY-MM-DD format (null for single-day closures)
  reason: text("reason"), // Optional: "Vacation", "Short Staffed", "Maintenance", etc.
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

const baseSpecialDateSchema = createInsertSchema(specialDates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Start date must be in YYYY-MM-DD format"),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "End date must be in YYYY-MM-DD format").optional().or(z.literal("")).nullable(),
});

export const insertSpecialDateSchema = baseSpecialDateSchema.refine(
  data => {
    // If endDate is provided, it must be >= startDate
    if (data.endDate) {
      return data.endDate >= data.startDate;
    }
    return true;
  },
  {
    message: "End date must be on or after start date",
    path: ["endDate"],
  }
);

export const updateSpecialDateSchema = baseSpecialDateSchema.partial().refine(
  data => {
    // Only validate if both dates are present
    if (data.endDate && data.startDate) {
      return data.endDate >= data.startDate;
    }
    return true;
  },
  {
    message: "End date must be on or after start date",
    path: ["endDate"],
  }
);

export type InsertSpecialDate = z.infer<typeof insertSpecialDateSchema>;
export type UpdateSpecialDate = z.infer<typeof updateSpecialDateSchema>;
export type SpecialDate = typeof specialDates.$inferSelect;

// Meal periods (breakfast, lunch, dinner, brunch) for each location
export const mealPeriods = pgTable("resy_meal_periods", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  locationId: varchar("location_id").notNull().references(() => locations.id, { onDelete: 'cascade' }),
  name: text("name").notNull(), // 'breakfast' | 'lunch' | 'dinner' | 'brunch'
  startTime: text("start_time").notNull(), // "07:00"
  endTime: text("end_time").notNull(), // "11:00"
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertMealPeriodSchema = createInsertSchema(mealPeriods).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertMealPeriod = z.infer<typeof insertMealPeriodSchema>;
export type MealPeriod = typeof mealPeriods.$inferSelect;

// Operating hours: which days each meal period is available
export const operatingHours = pgTable("resy_operating_hours", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  mealPeriodId: varchar("meal_period_id").notNull().references(() => mealPeriods.id, { onDelete: 'cascade' }),
  dayOfWeek: integer("day_of_week").notNull(), // 0 = Sunday, 6 = Saturday
  isOpen: boolean("is_open").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertOperatingHoursSchema = createInsertSchema(operatingHours).omit({
  id: true,
  createdAt: true,
});

export type InsertOperatingHours = z.infer<typeof insertOperatingHoursSchema>;
export type OperatingHours = typeof operatingHours.$inferSelect;

// Flow controls: pacing rules to manage reservation flow
export const flowControls = pgTable("resy_flow_controls", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  locationId: varchar("location_id").notNull().references(() => locations.id, { onDelete: 'cascade' }),
  mealPeriodId: varchar("meal_period_id").references(() => mealPeriods.id, { onDelete: 'set null' }), // Optional: apply to specific meal period
  intervalMinutes: integer("interval_minutes").notNull().default(15), // Time window size (typically 15 minutes)
  maxCoversPerInterval: integer("max_covers_per_interval").notNull(), // Max guests per time window
  maxDailyCovers: integer("max_daily_covers"), // Optional: max guests per day
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertFlowControlSchema = createInsertSchema(flowControls).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertFlowControl = z.infer<typeof insertFlowControlSchema>;
export type FlowControl = typeof flowControls.$inferSelect;

// Turn time settings: expected dining duration by party size and meal period
export const turnTimeSettings = pgTable("resy_turn_time_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  locationId: varchar("location_id").notNull().references(() => locations.id, { onDelete: 'cascade' }),
  mealPeriodId: varchar("meal_period_id").references(() => mealPeriods.id, { onDelete: 'set null' }), // Optional: different times for lunch vs dinner
  minPartySize: integer("min_party_size").notNull(), // e.g., 1
  maxPartySize: integer("max_party_size").notNull(), // e.g., 2 (for 1-2 people)
  durationMinutes: integer("duration_minutes").notNull(), // Expected dining time (e.g., 90)
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

const baseTurnTimeSettingsSchema = createInsertSchema(turnTimeSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  minPartySize: z.number().min(1, "Minimum party size must be at least 1"),
  maxPartySize: z.number().min(1, "Maximum party size must be at least 1"),
  durationMinutes: z.number().min(15, "Duration must be at least 15 minutes"),
});

export const insertTurnTimeSettingsSchema = baseTurnTimeSettingsSchema.refine(
  data => data.maxPartySize >= data.minPartySize,
  {
    message: "Maximum party size must be greater than or equal to minimum party size",
    path: ["maxPartySize"],
  }
);

export const updateTurnTimeSettingsSchema = baseTurnTimeSettingsSchema.partial().refine(
  data => {
    // Only validate if both fields are present
    if (data.maxPartySize !== undefined && data.minPartySize !== undefined) {
      return data.maxPartySize >= data.minPartySize;
    }
    return true;
  },
  {
    message: "Maximum party size must be greater than or equal to minimum party size",
    path: ["maxPartySize"],
  }
);

export type InsertTurnTimeSettings = z.infer<typeof insertTurnTimeSettingsSchema>;
export type UpdateTurnTimeSettings = z.infer<typeof updateTurnTimeSettingsSchema>;
export type TurnTimeSettings = typeof turnTimeSettings.$inferSelect;

// Customers table for customer profiles and loyalty tracking
export const customers = pgTable("resy_customers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  address: text("address"),
  city: text("city"),
  state: text("state"),
  zipCode: text("zip_code"),
  loyaltyPoints: integer("loyalty_points").notNull().default(0),
  clubStatus: text("club_status").notNull().default('none'), // Legacy field, use clubId instead
  clubId: varchar("club_id"), // References clubs table - null means no club membership
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertCustomerSchema = createInsertSchema(customers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  email: z.string().email("Invalid email address"),
  clubStatus: z.enum(['none', 'member', 'vip']).default('none'),
  clubId: z.string().optional().nullable(),
  loyaltyPoints: z.number().int().min(0).default(0),
});

export const updateCustomerSchema = createInsertSchema(customers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).partial().extend({
  email: z.string().email("Invalid email address").optional(),
  clubStatus: z.enum(['none', 'member', 'vip']).optional(),
  clubId: z.string().optional().nullable(),
  loyaltyPoints: z.number().int().min(0).optional(),
});

export type InsertCustomer = z.infer<typeof insertCustomerSchema>;
export type UpdateCustomer = z.infer<typeof updateCustomerSchema>;
export type Customer = typeof customers.$inferSelect;

// Customer visits table to track visit history by experience
export const customerVisits = pgTable("resy_customer_visits", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  customerId: varchar("customer_id").notNull().references(() => customers.id, { onDelete: 'cascade' }),
  reservationId: varchar("reservation_id").references(() => reservations.id, { onDelete: 'set null' }),
  experienceId: varchar("experience_id").notNull().references(() => experiences.id, { onDelete: 'cascade' }),
  visitDate: varchar("visit_date", { length: 10 }).notNull(), // YYYY-MM-DD format
  visitTime: text("visit_time"), // HH:MM format
  partySize: integer("party_size"),
  status: text("status").notNull().default('completed'), // 'completed' | 'cancelled' | 'no_show'
  totalSpent: decimal("total_spent", { precision: 10, scale: 2 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertCustomerVisitSchema = createInsertSchema(customerVisits).omit({
  id: true,
  createdAt: true,
}).extend({
  visitDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Visit date must be in YYYY-MM-DD format"),
  status: z.enum(['completed', 'cancelled', 'no_show']).default('completed'),
  totalSpent: z.string().optional().nullable(),
});

export type InsertCustomerVisit = z.infer<typeof insertCustomerVisitSchema>;
export type CustomerVisit = typeof customerVisits.$inferSelect;

// Experience discount codes
export const experienceDiscounts = pgTable("resy_experience_discounts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  experienceId: varchar("experience_id").notNull().references(() => experiences.id, { onDelete: 'cascade' }),
  code: varchar("code", { length: 50 }).notNull(), // Discount code (e.g., "WINE20")
  discountType: text("discount_type").notNull(), // 'percentage' | 'fixed'
  discountValue: decimal("discount_value", { precision: 10, scale: 2 }).notNull(), // Amount (e.g., 20 for 20% or $20)
  maxUses: integer("max_uses"), // Optional: maximum number of times this code can be used (null = unlimited)
  usedCount: integer("used_count").notNull().default(0), // Number of times this code has been used
  validFrom: varchar("valid_from", { length: 10 }), // Optional: start date (YYYY-MM-DD)
  validUntil: varchar("valid_until", { length: 10 }), // Optional: end date (YYYY-MM-DD)
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertExperienceDiscountSchema = createInsertSchema(experienceDiscounts).omit({
  id: true,
  usedCount: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  code: z.string().min(1, "Discount code is required").max(50, "Discount code must be 50 characters or less").transform(val => val.toUpperCase()),
  discountType: z.enum(['percentage', 'fixed']),
  discountValue: z.string().refine(val => !isNaN(parseFloat(val)) && parseFloat(val) > 0, "Discount value must be a positive number"),
  validFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format").optional().nullable(),
  validUntil: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format").optional().nullable(),
});

export const updateExperienceDiscountSchema = createInsertSchema(experienceDiscounts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).partial().extend({
  code: z.string().min(1, "Discount code is required").max(50, "Discount code must be 50 characters or less").transform(val => val.toUpperCase()).optional(),
  discountType: z.enum(['percentage', 'fixed']).optional(),
  discountValue: z.string().refine(val => val === undefined || (!isNaN(parseFloat(val)) && parseFloat(val) > 0), "Discount value must be a positive number").optional(),
  validFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format").optional().nullable(),
  validUntil: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format").optional().nullable(),
});

export type InsertExperienceDiscount = z.infer<typeof insertExperienceDiscountSchema>;
export type UpdateExperienceDiscount = z.infer<typeof updateExperienceDiscountSchema>;
export type ExperienceDiscount = typeof experienceDiscounts.$inferSelect;

// Clubs table for membership tiers with experience discounts
export const clubs = pgTable("resy_clubs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  displayOrder: integer("display_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertClubSchema = createInsertSchema(clubs).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  name: z.string().min(1, "Club name is required"),
  displayOrder: z.number().int().min(0).default(0),
});

export const updateClubSchema = createInsertSchema(clubs).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).partial().extend({
  name: z.string().min(1, "Club name is required").optional(),
  displayOrder: z.number().int().min(0).optional(),
});

export type InsertClub = z.infer<typeof insertClubSchema>;
export type UpdateClub = z.infer<typeof updateClubSchema>;
export type Club = typeof clubs.$inferSelect;

// Club experience discounts - links clubs to experiences with discount rates
export const clubExperienceDiscounts = pgTable("resy_club_experience_discounts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  clubId: varchar("club_id").notNull().references(() => clubs.id, { onDelete: 'cascade' }),
  experienceId: varchar("experience_id").notNull().references(() => experiences.id, { onDelete: 'cascade' }),
  discountType: text("discount_type").notNull(), // 'percentage' | 'fixed'
  discountValue: decimal("discount_value", { precision: 10, scale: 2 }).notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertClubExperienceDiscountSchema = createInsertSchema(clubExperienceDiscounts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  discountType: z.enum(['percentage', 'fixed']),
  discountValue: z.string().refine(val => !isNaN(parseFloat(val)) && parseFloat(val) > 0, "Discount value must be a positive number"),
});

export const updateClubExperienceDiscountSchema = createInsertSchema(clubExperienceDiscounts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).partial().extend({
  discountType: z.enum(['percentage', 'fixed']).optional(),
  discountValue: z.string().refine(val => val === undefined || (!isNaN(parseFloat(val)) && parseFloat(val) > 0), "Discount value must be a positive number").optional(),
});

export type InsertClubExperienceDiscount = z.infer<typeof insertClubExperienceDiscountSchema>;
export type UpdateClubExperienceDiscount = z.infer<typeof updateClubExperienceDiscountSchema>;
export type ClubExperienceDiscount = typeof clubExperienceDiscounts.$inferSelect;
