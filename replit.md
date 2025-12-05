# Nashoba Valley Winery Reservation System

## Overview

This project is a full-stack reservation management system for Nashoba Valley Winery, Distillery, and Brewery. Its primary purpose is to provide a public-facing booking interface for customers to reserve various experiences (tastings, tours, dining) and a comprehensive admin dashboard for managing reservations, experiences, locations, and site settings. Key capabilities include supporting both table-based and ticketed reservations, integrating with Stripe for payments, offering calendar-based booking views, and managing internal vs. external experiences. The system also features detailed flow control, private event conflict detection, and customer management with loyalty tracking. The ambition is to streamline reservation processes, enhance customer experience, and provide robust administrative tools for operational efficiency.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React with TypeScript using Vite.
**Routing**: Wouter.
**UI Component System**: shadcn/ui (New York style) built on Radix UI, customized with Tailwind CSS and CSS variables.
**State Management**: TanStack Query for server state, React Hook Form with Zod for form state.
**Styling Strategy**: Tailwind CSS with custom configuration, Playfair Display for headings, Inter for body text.
**Payment Integration**: Stripe Elements for secure payment processing.
**UI/UX Design**: Focus on intuitive navigation, 12-hour time format for customer-facing pages, and clear content hierarchy using short and long descriptions for experiences. Display order for experiences is configurable.

### Backend Architecture

**Runtime**: Node.js with Express.js.
**Language**: TypeScript with ESM modules.
**API Design**: RESTful API with public and protected routes.
**Session Management**: Express sessions with PostgreSQL storage (`connect-pg-simple`).
**Authentication Strategy**: Replit Auth (OpenID Connect) via Passport.js, storing user profiles in PostgreSQL. Role-based access control (Admin, Manager, Staff, Viewer) is implemented.
**Validation**: Shared Zod schemas between frontend and backend.

### Data Storage

**Database**: PostgreSQL via Neon serverless driver.
**ORM**: Drizzle ORM for type-safe queries.
**Table Prefix**: All tables use the `resy_` prefix to avoid conflicts when deployed as a module within a larger application (e.g., NashobaExperience).

**Data Model Core Entities**:
- `users`: Admin users with roles and active status.
- `experiences`: Bookable offerings with descriptions, images, pricing, advance booking restrictions, external URL support, and loyalty points earned per booking.
- `experienceDiscounts`: Discount codes for experiences supporting percentage or fixed amount discounts with usage limits and date validity.
- `reservations`: Customer bookings with status tracking (pending, confirmed, cancelled), linked to customer profiles, and discount code tracking.
- `timeSlots`: Available slots for ticketed experiences.
- `locations`: Physical locations with associated settings.
- `locationTables`: Table inventory with capacity, labels, combinability, and pause functionality.
- `siteSettings`: Dynamic header content and company information.
- `footerLinks`: Customizable links for footer with name, URL, icon, and display order.
- `customers`: Profiles with contact info, loyalty points, and club membership (via clubId).
- `customer_visits`: Visit history linked to customers, reservations, and experiences.
- `special_dates`: Experience-specific closure dates.
- `privateEvents`: Location-specific time-based blocking events.
- `clubs`: Membership tiers with name, description, displayOrder, and isActive status.
- `clubExperienceDiscounts`: Experience-specific discounts for club members, supporting percentage or fixed amount discounts.

**Club Membership System**:
- Supports multiple club tiers (e.g., Wine Club, Reserve Wine Club, Barrel Club, Founders Club).
- Each club can have different discounts per experience, allowing tiered benefits.
- Customers linked to clubs via `clubId` receive automatic discount detection during booking.
- Club discounts are compared with promo codes and the better discount is applied.
- Admin can manage clubs and their experience-specific discounts via the Clubs admin page.

**Flow Control System**:
- `mealPeriods`: Defines named time periods per location.
- `operatingHours`: Specifies daily availability.
- `flowControls`: Pacing rules (e.g., `maxCoversPerInterval`, `maxDailyCovers`), assignable to service periods.
- `turnTimeSettings`: Expected dining durations by party size and service period.
- All flow control tables include `isActive` flags.

**Blocking System**:
- **Special Dates**: Blocks specific experiences for date ranges (e.g., holiday closures, maintenance). Managed globally.
- **Private Events**: Blocks entire locations for specific time periods within a day (e.g., private parties). Managed per location.

## External Dependencies

**Payment Processing**: Stripe (API version 2024-11-20.acacia) for Payment Intents.
**Database Service**: Neon PostgreSQL.
**Authentication Provider**: Replit Auth (OpenID Connect).
**Object Storage**: Replit Object Storage for experience and settings images, integrated with Uppy v4 for uploads.
**Third-party UI Libraries**: Radix UI, Lucide React, date-fns, React Day Picker.