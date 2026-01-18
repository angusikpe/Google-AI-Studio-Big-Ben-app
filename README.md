# SHS Health Screening Application

A production-ready health screening web application built with React, Node.js, Express, PostgreSQL, and Prisma.

## Overview

SHS Health Screening is a comprehensive health screening management system that enables:
- **Clients** to register, book appointments, complete health questionnaires, and view results
- **Healthcare Staff** to manage appointments, record test results, and create interpretations
- **Administrators** to manage users, packages, and system settings
- **AI-Assisted** interpretation of health screening results (optional)

## Tech Stack

### Frontend
- **React 19** - UI framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **React Router** - Navigation
- **Zustand** - State management
- **Axios** - HTTP client
- **Vite** - Build tool

### Backend
- **Node.js** - Runtime
- **Express** - Web framework
- **TypeScript** - Type safety
- **Prisma** - ORM
- **PostgreSQL** - Database
- **JWT** - Authentication
- **bcryptjs** - Password hashing
- **OpenAI** - AI-assisted interpretation (optional)

## Features

### Authentication & Authorization
- JWT-based authentication with access and refresh tokens
- Role-based access control (CLIENT, STAFF, ADMIN)
- Password strength validation
- Session management

### Client Features
- User registration with complete profile
- Browse and select screening packages (Basic, Standard, Premium, Comprehensive)
- Book appointments
- Complete detailed health questionnaires
- View test results and interpretations
- Notification system

### Staff Features
- Dashboard with today's appointments
- Client search and management
- Test results entry system
- AI-assisted interpretation generation
- Draft and finalize interpretations

### Admin Features
- User management
- Screening package management
- Analytics dashboard
- System settings configuration
- Client overview

### AI Integration
- OpenAI-powered interpretation suggestions
- Analyzes test results, medical history, and questionnaire responses
- Provides abnormality analysis, risk assessment, and personalized recommendations
- Must be reviewed by qualified staff before being shared with patients

## Project Structure

```
Google-AI-Studio-Big-Ben-app/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma          # Database schema
│   ├── src/
│   │   ├── middleware/
│   │   │   └── auth.middleware.ts  # JWT authentication
│   │   ├── routes/
│   │   │   ├── auth.routes.ts      # Authentication endpoints
│   │   │   ├── packages.routes.ts  # Package management
│   │   │   ├── appointments.routes.ts
│   │   │   ├── questionnaires.routes.ts
│   │   │   ├── results.routes.ts
│   │   │   ├── interpretations.routes.ts
│   │   │   ├── notifications.routes.ts
│   │   │   └── admin.routes.ts
│   │   ├── services/
│   │   │   └── ai.service.ts       # AI interpretation service
│   │   ├── utils/
│   │   │   └── auth.ts             # Auth utilities
│   │   ├── index.ts                # Server entry point
│   │   └── seed.ts                 # Database seeding
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── src/
│   ├── components/                 # Reusable UI components
│   ├── pages/                      # Page components
│   │   ├── auth/                   # Login, Register
│   │   ├── client/                 # Client dashboard and features
│   │   ├── staff/                  # Staff dashboard and features
│   │   └── admin/                  # Admin dashboard and features
│   ├── lib/
│   │   └── api.ts                  # API client
│   ├── store/
│   │   └── authStore.ts            # Global auth state
│   ├── App.tsx                     # Main app component
│   ├── index.css                   # Global styles
│   └── main.tsx                    # App entry point
├── .env.example
├── package.json
├── tailwind.config.js
├── postcss.config.js
├── tsconfig.json
└── vite.config.ts
```

## Installation & Setup

### Prerequisites
- Node.js 18+ and npm
- PostgreSQL 14+ database
- (Optional) OpenAI API key for AI features

### 1. Clone and Install

```bash
# Install frontend dependencies
npm install

# Install backend dependencies
cd backend
npm install
```

### 2. Database Setup

```bash
# Copy environment file
cd backend
cp .env.example .env

# Edit .env with your database credentials
# DATABASE_URL="postgresql://user:password@localhost:5432/shs_health_screening"

# Generate Prisma client
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# Seed database with sample data
npm run seed
```

### 3. Environment Configuration

**Backend (.env)**
```env
DATABASE_URL="postgresql://user:password@localhost:5432/shs_health_screening"
JWT_ACCESS_SECRET="your-secret-key-change-in-production"
JWT_REFRESH_SECRET="your-refresh-secret-change-in-production"
PORT=3001
NODE_ENV="development"
FRONTEND_URL="http://localhost:5173"

# Optional: For AI features
OPENAI_API_KEY="sk-..."
OPENAI_MODEL="gpt-4"
```

**Frontend (.env)**
```env
VITE_API_BASE_URL="http://localhost:3001/api"
```

### 4. Run the Application

```bash
# Terminal 1: Start backend server
cd backend
npm run dev

# Terminal 2: Start frontend dev server
npm run dev
```

Access the application at `http://localhost:5173`

## Test Accounts

After seeding the database, use these accounts:

**Admin**
- Email: `admin@shshealth.com`
- Password: `Admin123!`

**Staff**
- Email: `dr.smith@shshealth.com`
- Password: `Staff123!`

**Client**
- Email: `john.doe@example.com`
- Password: `Client123!`

## API Documentation

### Authentication Endpoints

#### POST /api/auth/register
Register a new user with profile information.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123!",
  "role": "CLIENT",
  "profileData": {
    "firstName": "John",
    "lastName": "Doe",
    "dateOfBirth": "1990-01-01",
    "gender": "Male",
    "phone": "+1-555-0100",
    "addressLine1": "123 Main St",
    "city": "New York",
    "state": "NY",
    "zipCode": "10001",
    "emergencyName": "Jane Doe",
    "emergencyPhone": "+1-555-0101",
    "emergencyRelation": "Spouse"
  }
}
```

#### POST /api/auth/login
Authenticate user and receive JWT tokens.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123!"
}
```

**Response:**
```json
{
  "accessToken": "eyJhbGc...",
  "refreshToken": "eyJhbGc...",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "role": "CLIENT",
    "profile": {...}
  }
}
```

#### POST /api/auth/refresh
Refresh access token using refresh token.

#### POST /api/auth/logout
Invalidate refresh token and log out user.

### Package Endpoints

#### GET /api/packages
Get all active screening packages.

#### GET /api/packages/:id
Get package details by ID.

#### POST /api/packages (Admin only)
Create a new screening package.

#### PUT /api/packages/:id (Admin only)
Update package details.

#### DELETE /api/packages/:id (Admin only)
Soft delete a package.

### Additional Endpoints

See the route files in `backend/src/routes/` for complete API documentation.

## Database Schema

### Key Models

- **User** - Authentication and user accounts
- **ClientProfile** - Patient information
- **StaffProfile** - Healthcare personnel information
- **ScreeningPackage** - Available health screening packages
- **Appointment** - Scheduled appointments
- **Questionnaire** - Health assessment responses
- **TestResult** - Lab and diagnostic test results
- **Interpretation** - Medical interpretation and recommendations
- **Notification** - User notifications
- **SystemSettings** - Application configuration

## Security Features

- Password hashing with bcrypt
- JWT-based authentication with short-lived access tokens
- Refresh token rotation
- Role-based access control on all endpoints
- Input validation and sanitization
- CORS configuration
- SQL injection protection via Prisma ORM

## AI Features

The system includes optional AI-assisted interpretation using OpenAI's GPT models:

1. Staff initiates AI assist for a test result
2. System sends patient data, test results, and questionnaire to AI
3. AI generates interpretation suggestions
4. Staff reviews, edits, and finalizes interpretation
5. Mandatory disclaimer displayed with AI-generated content

**Important:** AI suggestions must always be reviewed by qualified medical personnel before being shared with patients.

## Development

### Database Migrations

```bash
# Create a new migration
cd backend
npm run prisma:migrate

# View database in Prisma Studio
npm run prisma:studio
```

### Building for Production

```bash
# Build frontend
npm run build

# Build backend
cd backend
npm run build

# Start production server
npm start
```

## Production Deployment Checklist

- [ ] Change all JWT secrets in production
- [ ] Use strong, unique database passwords
- [ ] Enable HTTPS/SSL
- [ ] Configure proper CORS origins
- [ ] Set up database backups
- [ ] Configure rate limiting
- [ ] Set up monitoring and logging
- [ ] Review and secure all environment variables
- [ ] Test all authentication flows
- [ ] Verify role-based access controls
- [ ] Test AI service integration (if enabled)

## License

Proprietary - All rights reserved

## Support

For support, please contact: info@shshealth.com
