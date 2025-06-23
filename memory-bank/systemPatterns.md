# System Patterns

## Architecture Overview

### 1. Application Structure
```mermaid
graph TD
    A[Pages] --> B[Components]
    B --> C[UI Components]
    B --> D[Layout Components]
    B --> E[Feature Components]
    F[Hooks] --> B
    G[Utils] --> B
    H[Context] --> B
```

### 2. Data Flow
```mermaid
graph LR
    A[User Action] --> B[Component]
    B --> C[API Call]
    C --> D[Mock Data]
    D --> E[State Update]
    E --> F[UI Update]
```

## Design Patterns

### 1. Component Patterns
- **Atomic Design**
  - Atoms: Basic UI elements (buttons, inputs)
  - Molecules: Form groups, cards
  - Organisms: Complex components (calendar, booking form)
  - Templates: Page layouts
  - Pages: Complete views

- **Container/Presenter Pattern**
  - Container: Handles data and logic
  - Presenter: Handles UI rendering

### 2. State Management
- **Context API**
  - Auth Context: User authentication state
  - Booking Context: Booking flow state
  - Theme Context: UI preferences

- **Local State**
  - Form state
  - UI state
  - Component-specific state

### 3. Data Patterns
- **Repository Pattern**
  - Mock API services
  - Data access abstraction
  - Consistent error handling

- **DTO Pattern**
  - Type definitions for API responses
  - Data transformation utilities

## Component Architecture

### 1. Authentication
```typescript
interface AuthContext {
  user: User | null;
  login: (credentials: Credentials) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
}
```

### 2. Activitives
```typescript
interface EventType {
  id: string;
  creatorId: string;
  name: string;
  duration: number;
  location: string;
  description?: string;
  slug: string;
  availability: Availability;
}
```

### 3. Booking Flow
```typescript
interface BookingState {
  selectedDate: Date;
  selectedTime: string;
  eventType: EventType;
  bookerDetails: BookerDetails;
}
```

## Code Organization

### 1. Directory Structure
```
src/
├── components/
│   ├── common/          # Shared components
│   ├── auth/           # Authentication components
│   ├── booking/        # Booking flow components
│   └── dashboard/      # Dashboard components
├── hooks/              # Custom React hooks
├── utils/              # Utility functions
├── types/              # TypeScript definitions
└── context/            # React Context providers
```

### 2. File Naming
- Components: PascalCase (e.g., `BookingForm.tsx`)
- Utilities: camelCase (e.g., `dateUtils.ts`)
- Types: PascalCase (e.g., `BookingTypes.ts`)

## Error Handling

### 1. API Errors
```typescript
interface ApiError {
  code: string;
  message: string;
  status: number;
}
```

### 2. Form Validation
- Client-side validation
- Error message display
- Form state management

## Testing Strategy

### 1. Unit Tests
- Component rendering
- Hook functionality
- Utility functions

### 2. Integration Tests
- Form submissions
- API interactions
- State management

### 3. E2E Tests
- User flows
- Critical paths
- Edge cases 