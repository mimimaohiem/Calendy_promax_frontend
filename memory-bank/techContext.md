# Technical Context

## Technology Stack

### Frontend
- **Framework**: Next.js 14+ with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: 
  - Headless UI for accessible components
  - React Icons for icons
  - Date-fns for date manipulation
  - React Calendar for calendar views

### Development Tools
- **Package Manager**: npm
- **Version Control**: Git
- **Code Quality**:
  - ESLint for code linting
  - Prettier for code formatting
  - TypeScript for type safety

### Mock Backend
- JSON files for data storage:
  - `users.json`: User accounts and authentication
  - `event_types.json`: Event type definitions
  - `availabilities.json`: Creator availability rules
  - `bookings.json`: Meeting bookings

## Development Setup

### Prerequisites
- Node.js 18.x or later
- npm 9.x or later
- Git

### Project Structure
```
calendly-clone/
├── app/                    # Next.js app directory
│   ├── api/               # API routes
│   ├── auth/              # Authentication pages
│   ├── dashboard/         # Creator dashboard
│   └── book/              # Booking pages
├── components/            # Reusable components
├── lib/                   # Utility functions
├── mock_data/            # Mock JSON data
├── public/               # Static assets
└── styles/              # Global styles
```

### Key Dependencies
```json
{
  "dependencies": {
    "next": "^14.0.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "tailwindcss": "^3.3.0",
    "@headlessui/react": "^1.7.0",
    "date-fns": "^2.30.0",
    "react-calendar": "^4.7.0",
    "react-icons": "^4.11.0"
  }
}
```

## Development Workflow

1. **Setup**
   ```bash
   npm install
   npm run dev
   ```

2. **Development**
   - Use feature branches
   - Follow TypeScript best practices
   - Write clean, documented code
   - Test components thoroughly

3. **Mock Data Management**
   - Keep mock data consistent
   - Document data structures
   - Maintain relationships between entities

## Technical Constraints

1. **Frontend Only**
   - No real backend integration
   - Mock API responses
   - Local storage for session management

2. **Browser Support**
   - Modern browsers (Chrome, Firefox, Safari, Edge)
   - No IE11 support required

3. **Performance**
   - Optimize bundle size
   - Implement code splitting
   - Use Next.js image optimization

## Future Considerations

1. **Backend Integration**
   - Design for easy Laravel API integration
   - Maintain consistent data structures
   - Plan for real authentication

2. **Scalability**
   - Component-based architecture
   - Reusable hooks and utilities
   - Clear separation of concerns 