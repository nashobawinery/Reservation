# Nashoba Valley Winery Reservation System

## Overview

This is a full-stack reservation management system for Nashoba Valley Winery, Distillery and Brewery. The application provides a dual-experience platform: a public-facing booking interface for customers to reserve experiences (tastings, tours, dining) and a comprehensive admin dashboard for managing reservations, experiences, locations, and site settings.

The system supports both table-based reservations (for restaurants) and ticketed experiences (for tours and tastings), integrates with Stripe for payment processing, and provides a calendar-based view for tracking bookings.

## Recent Changes

**Internal vs External Experience System (November 2025)**:
- Implemented dual-mode experience system supporting both internal bookings and external platform integrations (e.g., OpenTable, Toasttab)
- Enhanced schema validation to enforce: internal experiences require `locationId` + `reservationType`, external experiences require valid `externalUrl`
- Added URL validation using Zod's `.url()` method to prevent malformed external links
- Updated admin UI to conditionally show/hide fields based on `isExternal` toggle (location selector for internal, URL input for external)
- Implemented security measures: all external links use `noopener,noreferrer` flags to prevent reverse-tabnabbing attacks
- Added popup blocker fallback: booking page provides alternate link if popup is blocked
- Landing page opens external URLs in new tabs; booking page shows redirect interface for direct navigation to external experiences
- System prevents misconfiguration: experiences cannot be created without required fields based on their type

**Flow Control System (November 2025)**:
- Implemented comprehensive flow control infrastructure with four interconnected tables: `mealPeriods`, `operatingHours`, `flowControls`, and `turnTimeSettings`
- Built admin UI (`client/src/pages/admin-flow-settings.tsx`) with tabbed interface for managing meal periods, operating hours, flow controls, and turn time settings
- Created idempotent seed script (`scripts/seed-flow-settings.ts`) populating default configurations for all three dining locations
- Developed booking availability engine that calculates available time slots based on meal periods, operating hours, flow controls (max covers per interval, daily limits), and turn times (expected dining duration by party size)
- Implemented ACID transactional guarantees with SELECT FOR UPDATE locks to prevent race conditions and double-booking
- Added database-level unique constraints: `idx_table_reservation_unique` (table_id, date, time) and `idx_ticketed_reservation_unique` (time_slot_id, date, email)
- Time normalization enforced in storage layer for consistent "HH:MM" format across all write paths
- MVP limitation: Table combinations disabled; only single-table reservations supported to prevent double-booking complexity

**Table Management System (November 2025)**:
- Enhanced `locationTables` schema with flexible capacity ranges (minCapacity/maxCapacity), alphanumeric table identifiers (max 5 chars), and table combination support via `combinableWith` array
- Created idempotent seed script (`scripts/seed-locations.ts`) that populates three dining locations (J's Restaurant, The Knoll, The Pavilion) with initial tables
- Built comprehensive admin UI (`client/src/pages/admin-locations.tsx`) for table CRUD operations with combined capacity display
- Implemented server-side validation to filter invalid combinableWith IDs and prevent self-references
- Schema validation enforces maxCapacity >= minCapacity to prevent invalid configurations

**Private Events Conflict Detection (November 2025)**:
- Implemented conflict detection system that warns admins about existing reservations before booking private events
- Added GET /api/private-events/check-conflicts endpoint that checks for overlapping reservations based on location, date, and time range
- Created storage method `getReservationsByLocationAndDate` to retrieve non-cancelled reservations for conflict analysis
- Built AlertDialog UI in admin private events form showing conflicting reservation details (customer name, email, time, party size)
- Provides two options when conflicts are detected: "Cancel" (return to form to adjust) or "Book Anyway" (proceed despite conflicts)
- Updated UI messaging to clarify that private events close the location during specified times
- Fixed route ordering: moved check-conflicts route before :id route to prevent Express parameter matching issues

**Table Pause/Unpause Feature (November 2025)**:
- Added `isPaused` boolean field to `locationTables` schema for temporarily suspending tables from service
- Created `toggleTablePause` storage method and PATCH `/api/location-tables/:id/toggle-pause` endpoint (authenticated)
- Updated admin Locations UI with pause/unpause button showing Play icon (when paused) or Pause icon (when active)
- Added "Paused" badge to table cards when isPaused is true
- Implemented comprehensive server-side protection against booking paused tables:
  - Availability engine filters `t.isActive && !t.isPaused` in `getAvailableReservationTimes` and `getMaximumAvailablePartySize`
  - Reservation transaction logic filters paused tables from selection: `eq(locationTables.isPaused, false)`
  - Created `assertTablesAvailable` helper method validating tables are active, not paused, and belong to correct location
  - Added `TableUnavailableError` custom error class for validation failures
  - Route handlers catch `TableUnavailableError` and return HTTP 400 with detailed error messages
- Mutation parses JSON response for accurate toast notifications based on server state
- E2E tested: Direct API calls to book paused tables are rejected with "SLOT_NO_LONGER_AVAILABLE" error

**Experience Update Schema Fix (November 2025)**:
- Created separate `baseExperienceSchema`, `insertExperienceSchema`, and `updateExperienceSchema` to support partial updates
- `updateExperienceSchema` validates only when fields are explicitly being modified, allowing updates without resending unchanged fields
- Updated storage interface and implementation to use `UpdateExperience` type
- Added filtering to remove undefined values from updates, preventing unintended NULL assignments to database columns

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React with TypeScript using Vite as the build tool

**Routing**: Wouter for client-side routing, providing a lightweight alternative to React Router

**UI Component System**: shadcn/ui (New York style variant) built on Radix UI primitives
- Component library stored in `client/src/components/ui/`
- Customized with Tailwind CSS using CSS variables for theming
- Design follows a hybrid approach combining hospitality booking patterns (OpenTable, Resy, Tock) with Material Design principles

**State Management**: 
- TanStack Query (React Query) for server state management
- React Hook Form with Zod validation for form state

**Styling Strategy**:
- Tailwind CSS with custom configuration
- Typography: Playfair Display (serif) for headings, Inter (sans-serif) for body text
- Spacing primitives based on Tailwind units (2, 4, 6, 8, 12, 16)
- Custom CSS variables for color theming with light/dark mode support

**Payment Integration**: Stripe Elements for secure payment processing

### Backend Architecture

**Runtime**: Node.js with Express.js framework

**Language**: TypeScript with ESM modules

**API Design**: RESTful API with routes organized by resource type
- Public routes: experiences listing, booking creation
- Protected routes: admin-only operations requiring authentication
- Route registration centralized in `server/routes.ts`

**Session Management**: Express sessions with PostgreSQL storage using `connect-pg-simple`
- Session persistence across server restarts
- 1-week session duration

**Authentication Strategy**: Replit Auth using OpenID Connect (OIDC)
- Passport.js for authentication middleware
- Admin-only access for management features
- User profile stored in PostgreSQL with email, name, and profile image

**Validation**: Shared Zod schemas between frontend and backend via the `shared/` directory

### Data Storage

**Database**: PostgreSQL via Neon serverless driver
- WebSocket-based connection for serverless environments
- Connection pooling for performance

**ORM**: Drizzle ORM
- Type-safe database queries
- Schema defined in `shared/schema.ts`
- Migrations stored in `migrations/` directory

**Data Model**:

*Core Entities*:
- `users`: Admin users with Replit Auth integration
- `experiences`: Bookable offerings (tours, tastings, dining) with:
  - shortDescription (200 chars) and longDescription (1000 chars) fields
  - primaryImageKey and secondaryImageKey for uploaded images
  - showPrice boolean flag to control price visibility on public pages
  - advanceBookingDays integer field to restrict how far in advance tickets can be purchased (null = no limit)
  - imageUrl for fallback/external image URLs
- `reservations`: Customer bookings with status tracking
- `timeSlots`: Available time slots for ticketed experiences
- `locations`: Physical locations where experiences occur
- `locationTables`: Table inventory for table-based reservations with:
  - tableLabel (alphanumeric identifier, max 5 chars) for table identification (e.g., "1", "2A", "PT10")
  - minCapacity and maxCapacity for flexible seating ranges (e.g., 2-4 people)
  - combinableWith array storing table IDs that can be combined for larger parties
  - Server-side validation ensures combinableWith IDs are valid, from same location, and prevent self-references
  - Schema validation enforces maxCapacity >= minCapacity
- `siteSettings`: Singleton table for dynamic header (title, subtitle, background image URL)

*Flow Control System*:
- `mealPeriods`: Named time periods (e.g., breakfast 07:00-11:00, lunch 11:30-15:00, dinner 17:00-22:00) with location association
- `operatingHours`: Day-of-week availability per meal period (stores isOpen flag for each day 0-6)
- `flowControls`: Pacing rules with maxCoversPerInterval (e.g., 20 covers per 15 minutes), maxDailyCovers (optional daily limit), and optional meal period specificity
- `turnTimeSettings`: Expected dining duration in minutes by party size and meal period (e.g., party of 2 = 90 min dinner, 60 min lunch)
- All flow control tables support isActive flags for soft deletion and historical tracking
- Foreign key relationships: mealPeriods → locations, operatingHours → mealPeriods, flowControls → locations + mealPeriods (optional), turnTimeSettings → locations + mealPeriods

*Reservation Types*:
- Table-based: For restaurants requiring table assignments
- Ticketed: For experiences with fixed capacity and time slots

*Status Flow*:
- `pending`: Initial state after booking creation
- `confirmed`: After successful payment
- `cancelled`: User or admin cancellation

### External Dependencies

**Payment Processing**: Stripe
- API version: 2024-11-20.acacia
- Payment Intents for secure checkout flow
- Environment variables: `STRIPE_SECRET_KEY`, `VITE_STRIPE_PUBLIC_KEY`
- Note: System gracefully degrades if Stripe keys are not configured

**Database Service**: Neon PostgreSQL
- Serverless PostgreSQL with WebSocket support
- Environment variable: `DATABASE_URL`
- Required for application startup

**Authentication Provider**: Replit Auth (OIDC)
- OpenID Connect discovery at `replit.com/oidc`
- Environment variables: `REPL_ID`, `ISSUER_URL`, `SESSION_SECRET`
- Memoized configuration with 1-hour cache

**Third-party UI Libraries**:
- Radix UI: Accessible component primitives
- Lucide React: Icon library
- date-fns: Date formatting and manipulation
- React Day Picker: Calendar component

**Development Tools**:
- Replit-specific plugins for development mode (cartographer, dev banner, runtime error overlay)
- Disabled in production builds

**Object Storage**: Replit Object Storage for experience and settings images
- Bucket: repl-default-bucket-6b080261-2593-47fe-be8f-2665903406d8
- Upload via Uppy v4 file uploader with drag-and-drop support
- ACL policy enforcement (admin-owned, public visibility)
- Environment variables: `PUBLIC_OBJECT_SEARCH_PATHS`, `PRIVATE_OBJECT_DIR`, `DEFAULT_OBJECT_STORAGE_BUCKET_ID`
- Images served via `/objects/...` URLs with proper cache headers

**Image Upload Architecture**:
- Upload process: Uppy uploads to GCS → returns signed URL → backend normalizes to `/objects/...` path → saves to database
- Experience images: PUT `/api/experiences/:id/images` normalizes and saves primary/secondary images
- Settings header image: PUT `/api/settings/image` normalizes and saves header background image
- Critical: Settings page saves image endpoint first, then saves other settings excluding `headerImageUrl` from payload to prevent overwriting normalized URL
- Object storage utility: `trySetObjectEntityAclPolicy()` normalizes URLs and sets ACL policies

**Asset Management**:
- Experience images stored in object storage (primary and secondary images via `primaryImageKey`, `secondaryImageKey`)
- Settings header image stored in object storage (via `headerImageUrl` field)
- Static images stored in `attached_assets/generated_images/`
- Vite alias configuration for image imports

**File Upload Dependencies**:
- Uppy v4 packages: @uppy/core, @uppy/dashboard, @uppy/aws-s3, @uppy/react
- Optional peer dependencies: @uppy/drag-drop, @uppy/file-input, @uppy/progress-bar, @uppy/status-bar