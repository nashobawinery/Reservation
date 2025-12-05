# Nashoba Valley Winery Reservation System

## Overview

This project is a full-stack reservation management system for Nashoba Valley Winery, Distillery, and Brewery. It offers a public-facing booking interface for customers to reserve various experiences (tastings, tours, dining) and a comprehensive admin dashboard for managing reservations, experiences, locations, and site settings. The system supports both table-based and ticketed reservations, integrates with Stripe for payments, and provides calendar-based booking views. It also includes advanced features like internal vs. external experience management, detailed flow control, and private event conflict detection.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Features

**Display Order Control for Experiences (November 2025)**:
- Added `displayOrder` field to experiences allowing admins to control presentation order on landing page
- Lower displayOrder values appear first (e.g., 0, 1, 2, 3...)
- Multi-layer validation ensures only non-negative integers are accepted:
  - HTML5 input validation (type="number", min="0", step="1")
  - Client-side JavaScript parsing and clamping
  - Zod schema validation (z.number().int().min(0)) on both client and server
  - Database constraint (NOT NULL with default 0)
- Backend automatically sorts experiences by displayOrder (ascending), then by name
- Admin form includes helpful description: "Lower numbers appear first on the landing page"

**Short and Long Descriptions for Experiences (November 2025)**:
- Separated experience descriptions into `shortDescription` (200 chars max) and `longDescription` (1000 chars max) fields
- Landing page displays shortDescription on experience cards under the image (2-line max with ellipsis)
- Booking page displays longDescription in the experience details section after clicking "Reserve Now"
- Implemented graceful fallback: if short/long fields are empty, falls back to legacy `description` field for backward compatibility
- Admin form includes both textarea fields with character limits and helpful guidance text
- Provides better content hierarchy: brief teaser on cards, detailed information on booking pages

**Location-Specific Flow Control Management (November 2025)**:
- Reorganized admin interface from global flow settings to location-centric workflow
- New location detail page (`/admin/locations/:id`) with 6 tabbed sections: Tables, Service Periods, Operating Hours, Flow Controls, Turn Times, and Private Events
- Renamed "Meal Periods" to "Service Periods" throughout the system for clearer terminology
- Implemented location-scoped GET endpoints for server-side filtering:
  - `/api/locations/:locationId/meal-periods`
  - `/api/locations/:locationId/operating-hours`
  - `/api/locations/:locationId/flow-controls`
  - `/api/locations/:locationId/turn-times`
- Frontend uses location-scoped React Query cache keys (e.g., `["/api/locations", locationId, "meal-periods"]`) for proper data isolation between locations
- Write operations (POST/PATCH/DELETE) remain on global endpoints with `locationId` in request body for simplicity while maintaining data integrity
- Cache invalidation is location-specific ensuring UI consistency after mutations
- Added storage methods: `getMealPeriodsByLocation()`, `getOperatingHoursByLocation()`, `getFlowControlsByLocation()`, `getTurnTimeSettingsByLocation()`
- Flow Controls support service-period-specific pacing: admins can assign flow controls to specific service periods (e.g., different limits for lunch vs dinner) or apply location-wide
- Turn Times support service-period-specific durations: admins can configure different dining durations for each service period (e.g., 60min lunch vs 90min dinner) or apply location-wide
- Fixed Operating Hours edit functionality with proper field mapping (`isOpen` instead of `isActive`)

**12-Hour Time Format for Customer-Facing Pages (November 2025)**:
- Converted all customer-facing reservation times from 24-hour (military) format to 12-hour format with AM/PM
- Implemented `formatTo12Hour()` utility function across booking, checkout, and confirmation pages
- Examples: "14:00" → "2:00 PM", "09:30" → "9:30 AM", "00:00" → "12:00 AM"
- Admin pages intentionally kept in 24-hour format for operational precision
- Improves user experience and readability for non-technical customers

**Customer Management System (December 2025)**:
- Added comprehensive customer profiles with contact information, address, loyalty points, and club membership status
- New `customers` table stores: firstName, lastName, email (unique), phone, address, city, state, zipCode, loyaltyPoints, clubStatus (none/member/vip), notes
- New `customer_visits` table tracks visit history: customerId, reservationId, experienceId, visitDate, visitTime, partySize, totalSpent, pointsEarned, status
- Added `customerId` foreign key to `reservations` table to link bookings to customer profiles
- Automatic customer creation: when a reservation is made, system automatically finds or creates customer by email and records visit
- Admin UI includes:
  - Customer list page (`/admin/customers`) with search, club status filter, and CRUD operations
  - Customer detail page (`/admin/customers/:id`) with three tabs: Profile, Loyalty & Club, Visit Log
  - Loyalty points adjustment dialog for manual point modifications
  - Visit summary by experience showing count, total spent, and last visit date
- API endpoints: GET/POST/PUT/DELETE `/api/customers`, GET/POST `/api/customers/:id/visits`, POST `/api/customers/:id/adjust-points`
- All dates display in M/d/yyyy US format throughout customer management pages

**Company Information & User Management (December 2025)**:
- Expanded site settings to include comprehensive company information:
  - Company name, address (street, city, state, zip), phone, email, website
  - New "Company Info" tab in Settings page alongside existing "Branding" tab
- Added role-based access control with four user roles:
  - Admin: Full access including user management and all settings
  - Manager: Can manage reservations, customers, experiences, and view all data
  - Staff: Can view and manage reservations and customer information
  - Viewer: Read-only access to dashboard and basic reports
- New `role` and `isActive` fields on users table
- Admin Users page (`/admin/users`) for managing team access:
  - View all users who have logged in
  - Change user roles (admin-only feature)
  - Enable/disable user accounts
  - Role permissions overview
- API endpoints: GET `/api/users`, GET `/api/users/me`, PUT `/api/users/:id/role`, GET `/api/users/roles`
- Admins cannot demote themselves to prevent lockout

## System Architecture

### Frontend Architecture

**Framework**: React with TypeScript using Vite.
**Routing**: Wouter.
**UI Component System**: shadcn/ui (New York style) built on Radix UI, customized with Tailwind CSS and CSS variables for theming.
**State Management**: TanStack Query for server state, React Hook Form with Zod for form state.
**Styling Strategy**: Tailwind CSS with custom configuration, Playfair Display for headings, Inter for body text.
**Payment Integration**: Stripe Elements for secure payment processing.

### Backend Architecture

**Runtime**: Node.js with Express.js.
**Language**: TypeScript with ESM modules.
**API Design**: RESTful API with public and protected (admin-only) routes.
**Session Management**: Express sessions with PostgreSQL storage (`connect-pg-simple`).
**Authentication Strategy**: Replit Auth (OpenID Connect) via Passport.js, storing user profiles in PostgreSQL.
**Validation**: Shared Zod schemas between frontend and backend.

### Data Storage

**Database**: PostgreSQL via Neon serverless driver.
**ORM**: Drizzle ORM for type-safe queries; schema defined in `shared/schema.ts`, migrations in `migrations/`.

**Data Model Core Entities**:
- `users`: Admin users.
- `experiences`: Bookable offerings with descriptions, images, pricing controls (`showPrice`), and advance booking restrictions (`advanceBookingDays`). Supports both internal and external experiences (`isExternal` with `externalUrl`).
- `reservations`: Customer bookings with status tracking, linked to customers via `customerId`.
- `timeSlots`: Available slots for ticketed experiences.
- `locations`: Physical locations.
- `locationTables`: Table inventory with flexible capacity (`minCapacity`/`maxCapacity`), alphanumeric identifiers (`tableLabel`), `combinableWith` for larger parties, and `isPaused` for temporary suspension.
- `siteSettings`: Singleton for dynamic header content (title, subtitle, background image URL).
- `customers`: Customer profiles with contact info (firstName, lastName, email, phone, address), loyalty points, and club status (none/member/vip).
- `customer_visits`: Visit history linked to customers, reservations, and experiences; tracks visit date/time, party size, amount spent, and status.

**Flow Control System**:
- `mealPeriods`: Defines named time periods per location.
- `operatingHours`: Specifies daily availability for meal periods.
- `flowControls`: Pacing rules (e.g., `maxCoversPerInterval`, `maxDailyCovers`).
- `turnTimeSettings`: Expected dining duration by party size and meal period.
- All flow control tables include `isActive` flags.

**Reservation Types**: Table-based and Ticketed.
**Status Flow**: `pending`, `confirmed`, `cancelled`.

## Blocking System: Special Dates vs Private Events

The system provides two distinct mechanisms for blocking reservations, each serving different operational needs:

### Special Dates (Experience-Specific Closures)

**Purpose**: Block a specific experience for a date range without affecting other experiences or locations.

**Schema**: `special_dates` table
- `experienceId`: References a specific experience (foreign key with cascade delete)
- `startDate`, `endDate`: Date range in YYYY-MM-DD format (endDate nullable for single-day closures)
- `reason`: Optional description (e.g., "Holiday Closure", "Maintenance", "Short Staffed")
- `isActive`: Boolean flag to enable/disable without deletion

**Management**: Centralized admin page at `/admin/special-dates`
- Filter and manage closures by experience
- Create date ranges for vacations, maintenance, or staffing issues
- Affects only the selected experience

**Use Cases**:
- "Wine Tasting closed December 25-26 for holiday"
- "Distillery Tour unavailable July 1-7 for equipment maintenance"
- "Brewery Experience closed October 15 due to short staffing"

**Availability Logic** (`server/storage.ts`):
- `getSpecialDatesByDate()` checks if a date falls within any active special date range for an experience
- If active special dates exist, `getAvailableReservationTimes()` returns empty availability with closure message
- Customers see the experience's custom `closedMessage` or default unavailability text

### Private Events (Location-Specific Blockings)

**Purpose**: Block an entire location (all tables/experiences) for a specific time period due to private parties or events.

**Schema**: `privateEvents` table
- `locationId`: References the physical location
- `eventDate`: Single date in YYYY-MM-DD format
- `startTime`, `endTime`: Time range in HH:MM format (24-hour)
- `eventName`, `notes`: Event details for internal reference
- `isActive`: Boolean flag to enable/disable

**Management**: Location Detail page at `/admin/locations/:id`, Private Events tab (6th tab)
- Scoped to a single location for focused management
- Create time-bound blockings within a day
- Affects ALL table-based reservations at that location

**Use Cases**:
- "J's Restaurant unavailable December 15, 5:00 PM - 9:00 PM for Smith Wedding Reception"
- "The Pavilion blocked June 20, 12:00 PM - 4:00 PM for Corporate Event"
- "The Knoll closed July 4, 6:00 PM - 11:00 PM for Private Anniversary Dinner"

**Availability Logic** (`server/storage.ts`):
- `getPrivateEventsByLocation()` retrieves active events for a location and date
- Checks if requested reservation time overlaps with any private event time range
- If conflict detected, time slot is excluded from available times or displays `privateEventMessage`
- Prevents double-booking during reserved periods

### Key Differences Summary

| Aspect | Special Dates | Private Events |
|--------|---------------|----------------|
| **Scope** | Experience-specific | Location-specific |
| **Granularity** | Full day(s) | Time range within a day |
| **Admin UI** | Global page (`/admin/special-dates`) | Location Detail page, 6th tab |
| **Affects** | Single experience only | All table reservations at location |
| **Duration** | Single day or multi-day range | Hours within a single day |
| **Primary Use** | Vacations, maintenance, closures | Private parties, corporate events |

**Decision Guide**:
- **Use Special Dates** when a specific activity (Wine Tasting, Tour) cannot operate
- **Use Private Events** when the entire venue is booked for a private function

## External Dependencies

**Payment Processing**: Stripe (API version 2024-11-20.acacia) for Payment Intents.
**Database Service**: Neon PostgreSQL (serverless with WebSocket support).
**Authentication Provider**: Replit Auth (OpenID Connect).
**Object Storage**: Replit Object Storage for experience and settings images, integrated with Uppy v4 for uploads.
**Third-party UI Libraries**: Radix UI, Lucide React, date-fns, React Day Picker.