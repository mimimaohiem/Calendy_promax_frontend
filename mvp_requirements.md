# Calendly MVP: Requirements and Features (Next.js + Mock Data)

This document outlines the detailed requirements, user stories, and features for the Calendly MVP. The frontend will be built using Next.js, and all backend interactions will be simulated using mock JSON data.

## 1. User Roles

*   **Creator:** An individual who wants to set up their availability and allow others to book meetings with them.
*   **Booker:** An individual who wants to schedule a meeting with a Creator by using their booking link.

## 2. Core Features

### 2.1. Authentication (Primarily for Creators)

**User Story (Creator):** As a Creator, I want to register and log in to the platform so I can manage my event types and availability.

*   **Email & Password Registration:**
    *   **UI:** Registration form with fields for Full Name, Email Address, and Password.
    *   **Functionality:** Upon submission, a new user object is added to the mock `users.json` data.
    *   **Mock Email Confirmation:** A flag `isEmailVerified` in the user object will be set to `false` by default. A simulated action (e.g., a button on a mock "confirmation required" page or an automatic verification for simplicity in mock) will set this to `true`. No actual email will be sent.
*   **Email & Password Login:**
    *   **UI:** Login form with fields for Email Address and Password.
    *   **Functionality:** Checks credentials against mock `users.json`. On success, simulates session creation (e.g., stores user ID or a mock token in localStorage).
*   **Google Social Login:**
    *   **UI:** "Sign in with Google" button.
    *   **Functionality (Mocked):** Clicking the button will simulate a successful Google OAuth flow. It will either find an existing user in `users.json` with a matching (mock) Google ID/email or create a new user. The `isEmailVerified` flag will be `true` for users "created" via mock Google login.
*   **Logout:**
    *   **Functionality:** Clears simulated session data from localStorage.

### 2.2. Event Type Creation and Management (Creator)

**User Story (Creator):** As a Creator, I want to define different types of events I offer, set their duration, location, and my availability for them, so that Bookers can schedule meetings with me. (Ref: image 3 showing event types, image 1 & 2 showing event creation/editing pane)

*   **Create New Event Type:**
    *   **UI (referencing image 1 & 2 right pane):**
        *   Event Name (e.g., "New Meeting", "30 Minute Meeting").
        *   Duration (e.g., 15 min, 30 min, 60 min - dropdown or input).
        *   Location (mocked - e.g., text input for "Zoom", "Phone call", "In-person address". No actual integration).
        *   Description/Instructions for Booker (optional).
        *   Event Link (auto-generated based on username and event name, e.g., `/creator-username/event-slug`).
        *   Availability Rules:
            *   Define days of the week (Mon-Sun) when the event type is available.
            *   Define time ranges for each available day (e.g., 09:00 - 17:00).
    *   **Functionality:** Saves the new event type details into a mock `event_types.json` linked to the creator's ID. Each event type will have a unique ID.
*   **View/Edit Event Types:**
    *   **UI (referencing image 3 main area):** Display a list/grid of event types created by the logged-in Creator. Each item should show key details and an option to edit or view its booking link.
    *   **Functionality:** Allow creators to select an event type to view its details and modify them. Updates are saved to `event_types.json`.
*   **Shareable Link:**
    *   **UI:** For each event type, display the unique booking link (e.g., `https://example.com/nguyentienm/new-meeting-4`).
    *   **Functionality:** The link should be easily copyable.

### 2.3. Booking a Schedule (Booker)

**User Story (Booker):** As a Booker, I want to visit a Creator's booking link, select an available date and time, and confirm my meeting, so I can schedule time with them efficiently. (Ref: image 1 & 2 left preview pane)

*   **View Booking Page:**
    *   **UI (referencing image 1 & 2 left preview):**
        *   Displays Creator's name (or event host name) and Event Name.
        *   Event duration and location (if provided).
        *   Calendar view (e.g., monthly) to select a date. Dates with no availability should be disabled or visually distinct.
        *   Available time slots for the selected date (e.g., 09:00, 09:30, 10:00). These are dynamically generated based on the event's duration and the creator's availability rules, excluding already booked slots.
        *   Timezone display (for MVP, assume a single timezone or display the creator's timezone).
    *   **Functionality:**
        *   The page is accessed via the shareable link (e.g., `/[username]/[event-slug]`). Next.js dynamic routing will handle this.
        *   Fetches event type details and creator's availability from mock `event_types.json` and `users.json` based on link parameters.
        *   Calculates and displays available slots, considering the event duration and any existing (mock) bookings for that creator and event type from `bookings.json`.
*   **Select Date & Time:**
    *   **UI:** Booker clicks on an available date in the calendar, then clicks on an available time slot from the list.
    *   **Functionality:** Selected date and time are captured by the UI state.
*   **Enter Booker Details & Confirm:**
    *   **UI:** A form appears after selecting a time slot, for the Booker to enter their Name and Email Address. A "Confirm Booking" button.
    *   **Functionality:**
        *   On submission, a new booking entry is created in mock `bookings.json`. This entry includes:
            *   `bookingId` (unique)
            *   `eventTypeId` (linking to the event type)
            *   `creatorId` (linking to the event creator)
            *   `bookerName`
            *   `bookerEmail`
            *   `selectedDate`
            *   `selectedTime`
            *   `status` (e.g., "confirmed")
            *   `createdAt` (timestamp)
        *   **Mock Google Calendar Integration:** When a booking is confirmed, simulate adding the event to a calendar. This means the `bookings.json` entry might include a field like `mockCalendarEventId` (e.g., a randomly generated string or `true`). No actual Google Calendar API calls.
*   **Booking Confirmation Page/Message:**
    *   **UI:** Displays a confirmation message with the meeting details (event name, date, time, creator, booker details).
    *   **Functionality:** (Optional for MVP) Mock "Add to Calendar" buttons (iCalendar, Google, Outlook) that don't actually function but show the UI intent.

## 3. Technical Stack (as specified)

*   **Frontend:** Next.js (using `create_nextjs_app` template if suitable, or a standard Next.js setup).
*   **Backend (Simulated):** Mock JSON data files stored locally within the Next.js project (e.g., in a `/data` or `/mockApi` directory).
*   **Styling:** Tailwind CSS (as it's often included in Next.js templates and good for rapid UI development).

## 4. Mock Data Structure Considerations

*   Data will be stored in JSON files (e.g., `users.json`, `event_types.json`, `bookings.json`).
*   Relationships will be managed via IDs (e.g., `creatorId` in `event_types.json`, `eventTypeId` in `bookings.json`).
*   The structure should be designed to be easily adaptable to a Laravel API later. This means thinking about how these JSON objects would map to database tables and API responses. For example, using `id` for primary keys, `created_at`, `updated_at` timestamps (even if just mock ISO date strings for now).
*   Mock API functions will be created in Next.js (e.g., in `lib/api.js`) to read from and simulate writes to these JSON files. For MVP, 
