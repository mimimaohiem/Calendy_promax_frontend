# Calendly Clone Frontend

This is the frontend application for the Calendly clone project, built with Next.js and Tailwind CSS.

## Requirements

- Node.js 18.0 or higher
- NPM or Yarn

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd frontend
```

2. Install dependencies:
```bash
npm install
# or
yarn install
```

3. Copy the environment file:
```bash
cp .env.example .env.local
```

4. Configure your environment variables in `.env.local`:
```
NEXT_PUBLIC_API_URL=http://localhost/api
```

5. Start the development server:
```bash
npm run dev
# or
yarn dev
```

The application will be available at `http://localhost:3000`

## Features

- User Authentication (Register/Login)
- Event Type Management
  - Create, edit, and delete event types
  - Set duration and availability
  - Customize booking page
- Booking System
  - View available time slots
  - Book appointments
  - Manage bookings
- Calendar Integration
  - View bookings in calendar format
  - Export to Google Calendar

## Project Structure

```
frontend/
├── app/                    # Next.js app directory
│   ├── (auth)/            # Authentication pages
│   ├── (dashboard)/       # Dashboard pages
│   └── api/               # API routes
├── components/            # Reusable components
├── lib/                   # Utility functions
├── public/               # Static files
└── styles/               # Global styles
```

## Development

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm run test` - Run tests

## Testing

Run the test suite:
```bash
npm run test
```

## Contributing

1. Create a new branch for your feature
2. Make your changes
3. Submit a pull request

## License

This project is licensed under the MIT License.
