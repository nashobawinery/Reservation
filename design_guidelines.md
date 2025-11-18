# Design Guidelines: Nashoba Valley Winery Reservation System

## Design Approach

**Selected Approach:** Hybrid - Drawing from hospitality booking leaders (OpenTable, Resy, Tock) combined with Material Design principles for admin functionality.

**Key Design Principles:**
- Premium but approachable: Reflect winery's quality while remaining welcoming
- Clarity over decoration: Booking flows must be instantly understandable
- Trust through simplicity: Payment and reservation processes inspire confidence
- Dual experience: Consumer-facing warmth meets admin efficiency

## Typography

**Font Families:**
- Headings: Playfair Display (elegant serif for winery premium feel)
- Body: Inter (clean, readable sans-serif)
- UI Elements: Inter (consistency in forms and buttons)

**Hierarchy:**
- Page Headers: 3xl (lg:4xl), Playfair Display, semibold
- Section Headers: 2xl (lg:3xl), Playfair Display, medium
- Experience Cards: xl, Inter, semibold
- Body Text: base (lg:lg), Inter, normal
- Form Labels: sm, Inter, medium
- Helper Text: xs, Inter, normal

## Layout System

**Spacing Primitives:** Use Tailwind units of 2, 4, 6, 8, 12, and 16
- Tight spacing: 2-4 (form fields, card internals)
- Standard spacing: 6-8 (between sections, card padding)
- Generous spacing: 12-16 (page sections, hero areas)

**Container Strategy:**
- Max width: max-w-7xl for main content
- Forms: max-w-2xl for focused booking flows
- Cards: Full width on mobile, grid layouts on desktop

## Component Library

### Welcome/Hero Section
- Modest hero (h-64 to h-80) with winery landscape image
- Centered headline: "Welcome to Nashoba Valley Winery, Distillery and Brewery Reservation Page"
- Brief subtitle explaining the centralized reservation system
- Subtle gradient overlay for text readability
- CTA buttons with backdrop blur when over imagery

### Experience Grid
- Card-based layout: grid-cols-1 md:grid-cols-2 lg:grid-cols-3
- Each card: Image top, experience name, brief description, "Book Now" or "Reserve" button
- External platform cards: Include small badge/indicator and redirect to external URL
- Hover state: Subtle lift (shadow increase)

### Booking Flow Components

**Step Indicators:**
- Horizontal progress bar showing: Select Date/Time → Party/Tickets → Payment → Confirmation
- Current step highlighted, completed steps with checkmark

**Date/Time Selection:**
- Calendar widget using modern datepicker component
- Available times shown as selectable chips/buttons
- Unavailable slots clearly disabled/grayed
- For ticketed events: Show remaining capacity ("15 spots left")

**Form Fields:**
- Consistent input styling with floating labels
- Form sections grouped with subtle background differentiation
- Validation messages inline below fields
- Required fields marked with asterisk

**Payment Section (Stripe):**
- Clean, minimal Stripe Elements integration
- Security badges near payment form
- Order summary sticky on desktop (right sidebar)
- Clear total with breakdown

### Admin Dashboard

**Navigation:**
- Sidebar navigation (desktop) with: Dashboard, Experiences, Reservations, Settings
- Top bar with admin user info and logout

**Experience Management:**
- Table view of all experiences with quick actions
- "Add Experience" prominent button
- Form for experience configuration:
  - Toggle: External/Internal hosting (large, obvious)
  - If external: URL input field
  - If internal: Ticketed Event/Table Reservation radio selection
  - Day selection: 7-day checkbox grid (visually clear)
  - Time slots: Add/remove dynamic input fields
  - Capacity: Number input with validation

**Reservations View:**
- Filterable table: Experience, Date, Type, Status
- Search functionality
- Export capability
- Color-coded status badges (Confirmed, Pending, Cancelled)

### Global Navigation
- Top bar: Logo left, main nav center (Experiences, About, Contact), Admin/Login right
- Sticky on scroll
- Mobile: Hamburger menu

## Animations

**Minimal Motion:**
- Card hover: Translate y-1 with shadow transition (200ms)
- Button interactions: Native browser states only
- Form validation: Subtle shake for errors
- Loading states: Simple spinner or skeleton screens
- Page transitions: None (instant navigation)

## Images

**Hero Section:**
- Large hero image (h-64 to h-80): Vineyard landscape with tasting pavilion or outdoor seating
- Overlay: Subtle dark gradient (top to bottom, 40% opacity)

**Experience Cards:**
- Each card includes representative image:
  - J's Restaurant: Interior dining shot
  - Winery Tastings: Wine glasses and bottles
  - Winery Tours: Barrel room or production area
  - Pavilion Tastings: Outdoor pavilion setting
  - The Knoll Restaurant: Outdoor dining vista
  - Pavilion Seating: Event/gathering space
- Aspect ratio: 4:3 or 16:9, consistently applied across all cards
- Image treatment: Slight warmth filter for cohesive feel

**Placement Strategy:**
- Hero: Full-width background
- Experience cards: Top of each card
- Admin sections: Icon-based, no decorative images

## Key Interactions

- Experience card selection leads to dedicated booking flow
- External links open in new tab with clear indication
- Form auto-save for longer booking processes
- Confirmation page with printable receipt option
- Email confirmation sent immediately

This design balances the warmth and premium quality expected from a winery experience with the functional clarity required for efficient booking and management.