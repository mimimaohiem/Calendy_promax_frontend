# Calendly MVP - Project Summary and Setup Guide

## 1. Overview

This project is a Minimum Viable Product (MVP) of a Calendly-like system, built with Next.js for the frontend and using mock JSON data to simulate backend functionalities. The MVP allows users (creators) to register, define event types with their availability, and share booking links. Other users (bookers) can then use these links to view available slots and book meetings.

## 2. Implemented Features

The following core features have been implemented and tested with mock data:

### 2.1. User Authentication (for Creators)
*   **Email & Password Registration:** Creators can sign up using their full name, email, and password. (Mock email confirmation is simulated by setting a flag in `users.json`).
*   **Email & Password Login:** Registered creators can log in using their email and password.
*   **Google Social Login (Mocked):** A "Sign in with Google" button simulates the OAuth flow. It creates or retrieves a user from `users.json` and assumes the email is verified.
*   **Logout:** Clears simulated session data.

### 2.2. Event Type Creation and Management (for Creators)
*   **Dashboard:** Displays a list of event types created by the logged-in creator (mocked as `user_1_uuid` / `nguyentienm` for demonstration).
*   **Create New Event Type:**
    *   UI to define Event Name, Duration, Location (text input), Description, and a unique Event Link slug.
    *   UI to define availability (days of the week and time ranges).
    *   Saves to `event_types.json` and creates a corresponding entry in `availabilities.json`.
*   **Shareable Link:** The dashboard displays a shareable booking link for each event type (e.g., `http://localhost:3000/book/nguyentienm/30min-chat`). A "Copy Link" button is provided.
*   **Edit Event Type:** (UI for editing existing event types is scaffolded but full edit functionality connecting to mock API update is a next step beyond current MVP scope).

### 2.3. Booking a Schedule (for Bookers)
*   **Public Booking Page:** Accessed via the shareable link (e.g., `/book/[username]/[eventSlug]`).
    *   Displays event details (name, duration, location, description).
    *   Calendar view to select a date.
    *   Dynamically displays available time slots for the selected date based on creator's availability rules (`availabilities.json`) and existing bookings (`bookings.json`).
*   **Select Date & Time:** Bookers can click on an available date and then an available time slot.
*   **Enter Booker Details & Confirm:** Form for booker to enter Name and Email.
    *   On confirmation, a new entry is created in `bookings.json`.
    *   **Mock Google Calendar Integration:** The booking entry includes a `mockCalendarEventId` to simulate this.
*   **Booking Confirmation Page:** Displays a confirmation message with meeting details.

## 3. Project Structure Highlights

*   **Next.js App Router:** The project uses the Next.js App Router.
*   **Mock Data:** Located in `/mock_data/` at the root of the `calendly-clone` project directory (`users.json`, `event_types.json`, `availabilities.json`, `bookings.json`).
*   **Mock API Routes:** Located in `/src/app/api/mock/` (e.g., `/src/app/api/mock/register/route.ts`, `/src/app/api/mock/event-types/route.ts`, etc.). These routes handle reading from and writing to the JSON files.
*   **Components:** UI components are primarily in `/src/components/` (e.g., auth forms, dashboard elements, booking elements).
*   **Pages/Routes:** Defined within `/src/app/` (e.g., `/src/app/dashboard/page.tsx`, `/src/app/book/[username]/[eventSlug]/page.tsx`).

## 4. How to Run the Project Locally

1.  **Prerequisites:**
    *   Node.js (version 18.x or later recommended)
    *   npm (usually comes with Node.js)

2.  **Setup:**
    *   Extract the provided `calendly-clone.zip` file to a directory of your choice.
    *   Open your terminal or command prompt.
    *   Navigate into the `calendly-clone` project directory:
        ```bash
        cd path/to/your/calendly-clone
        ```

3.  **Install Dependencies:**
    *   Run the following command to install all project dependencies:
        ```bash
        npm install
        ```

4.  **Run the Development Server:**
    *   Once dependencies are installed, start the Next.js development server:
        ```bash
        npm run dev
        ```
    *   This will typically start the application on `http://localhost:3000`.
    *   Open your web browser and navigate to `http://localhost:3000` to see the application.

## 5. Using the MVP

*   **Register a Creator:** Navigate to `/auth/register` (or a link from the homepage if implemented) to create a new creator account. For testing, you can also use the pre-populated user `tien.nguyen@example.com` (password: `password123`) from `mock_data/users.json`.
*   **Login:** Use the login page.
*   **Dashboard:** After login (mocked for `user_1_uuid`), you should be redirected to the dashboard (`/dashboard`) where you can see and create event types.
*   **Create Event Type:** Click "+ Create New Event Type". Fill in the details and availability.
*   **Share Link:** From the dashboard, copy the shareable link for an event type.
*   **Book an Event:** Open the shareable link in a new browser window (or incognito mode to simulate a different user). Select a date and time, fill in your details, and confirm the booking.
*   **Check Mock Data:** You can inspect the JSON files in the `mock_data` directory to see how user registrations, event types, and bookings are stored and updated.

## 6. Notes on Mock Data and Future Migration to Laravel API

*   The JSON files in `/mock_data/` simulate a database.
*   API routes in `/src/app/api/mock/` read from and write to these JSON files. This is a temporary setup for the MVP.
*   **Data Structures for Laravel:** The JSON structures (`id`, `creatorId`, timestamps like `createdAt`, `updatedAt`, field names) have been designed with a relational database in mind, which should facilitate easier migration to a Laravel backend with MySQL or similar.
    *   `users.json` -> `users` table
    *   `event_types.json` -> `event_types` table (with `user_id` foreign key)
    *   `availabilities.json` -> `availabilities` table (or potentially a more complex structure for recurring rules, linked to `event_types`)
    *   `bookings.json` -> `bookings` table (with `event_type_id`, `user_id` for creator, and booker details)
*   When migrating, the `fetch` calls in the frontend components (currently pointing to `/api/mock/...`) will need to be updated to point to your Laravel API endpoints.

This MVP provides a solid foundation for the frontend and user flows. The next phase would involve replacing the mock API and data layer with a robust Laravel backend.
