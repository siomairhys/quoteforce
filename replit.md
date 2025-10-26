# Quoting System Project

## Overview

This is a professional quoting system designed for contractors and construction companies to create, manage, and share quotes with clients. The application allows users to build detailed quotes with line items, manage client information, and export quotes as PDFs. It features a modern web interface with a comprehensive backend API for data management.

The system is built as a full-stack web application with separate client and server components, using a PostgreSQL database for data persistence. It includes user authentication, company profile management, client relationship management, and a complete quote lifecycle from draft to approval.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript using Vite as the build tool
- **UI Library**: Radix UI components with shadcn/ui for consistent design system
- **Styling**: Tailwind CSS with CSS variables for theming support
- **State Management**: TanStack Query (React Query) for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod schema validation

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **API Design**: RESTful API with JSON responses
- **Authentication**: Session-based authentication with bcrypt for password hashing
- **Session Storage**: Express sessions with PostgreSQL session store

### Data Storage Solutions
- **Primary Database**: PostgreSQL configured through Neon Database serverless driver
- **ORM**: Drizzle ORM for type-safe database operations
- **Migration System**: Drizzle Kit for schema migrations
- **Fallback Storage**: In-memory storage implementation for development/testing

### Database Schema Design
- **Users**: Authentication and basic profile information
- **Companies**: Business information and branding details
- **Clients**: Customer contact and billing information  
- **Quotes**: Quote metadata, pricing, and status tracking
- **Line Items**: Individual quote components with descriptions and pricing

### Authentication and Authorization
- **Session Management**: Express session middleware with secure cookie configuration
- **Password Security**: bcrypt hashing with salt rounds for secure password storage
- **Route Protection**: Middleware-based authentication checks for protected endpoints
- **User Roles**: Role-based access control with admin and user permissions

### Quote Lifecycle and Workflow
- **Quote Creation**: Users create quotes with line items, pricing, and client information
- **Direct Client Delivery**: When a quote is sent (status: pending), it immediately:
  - Sends email to client with PDF attachment
  - Creates task in Traffic CRM with status "pending" (awaiting client response)
  - Notifies quote owner of successful submission
  - No admin approval required - quotes go directly to clients
- **Client Approval**: When client e-signs the quote:
  - Quote status updates to "approved"
  - Updates Traffic CRM task status to "completed" (currently limited by API authentication)
  - Notifies quote owner of client approval
- **Admin Role**: Admins can monitor all quotes and their status but do not approve/reject quotes
- **E-Signature Integration**: Prepared for Google Workspace e-signature integration (upcoming feature)

### PDF Generation and Sharing
- **PDF Engine**: Puppeteer-based PDF generation with Chrome browser for high-quality output
- **PDF Export**: Direct PDF download from quotes and proposals list pages and editor pages
- **Email Attachments**: Automatic PDF attachment when sending quotes/proposals to clients via email
- **Quote Preview**: HTML-based preview system with print-friendly styling
- **File Downloads**: Browser-based download mechanism for generated documents
- **Email Integration**: PDFs automatically attached to emails sent to clients when quotes are sent
- **Payment Links**: PDF includes "Pay Now" button with secure public payment link (/pay/:token)

### Client Payment Processing
- **Processing Fees**: System-wide configurable processing fee percentage (default 5%) managed via Admin > Pricing
- **Fee Calculation**: Total with fees = Quote amount × (1 + fee percentage / 100)
- **Public Payment Page**: Token-based public page (/pay/:token) - no authentication required for client payments
- **Stripe Integration**: Full Stripe Elements integration for secure card payments with 3DS support
- **Payment Flow**: Client clicks "Pay Now" → Stripe checkout → Redirect to /payment-success → Server verifies payment → Quote auto-approved
- **Server Verification**: Payment intent verified with Stripe API before approving quote to prevent fraud
- **Status Updates**: Successful payment automatically:
  - Updates quote status from "pending" to "approved"
  - Updates Traffic CRM task status to "completed"
  - Shows success confirmation to client with payment details
- **Security**: Public payment links use secure tokens, all payment verification done server-side

### Subscription and Payment System
- **Tiers**: Free (10 quotes/month), Premium ($29/month - unlimited quotes + API access), VIP ($99/month - all features)
- **Payment Processing**: Stripe integration with secure payment verification
- **Security**: Server-side payment verification - validates payment intent with Stripe before updating subscription tier
- **Frontend**: CheckoutModal component with Stripe Elements for secure card input
- **Backend**: Payment intent creation with user/tier metadata for verification
- **API Protection**: Tier-based feature restrictions enforced on quote creation and API access
- **Production Deployment**: Runtime Stripe key fetching via `/api/stripe/public-key` endpoint to avoid VITE_ build-time dependency issues in published deployments

## External Dependencies

### Core Framework Dependencies
- **@neondatabase/serverless**: PostgreSQL serverless driver for database connectivity
- **drizzle-orm**: Type-safe ORM for database operations with PostgreSQL support
- **express**: Web application framework for Node.js backend
- **bcrypt**: Password hashing library for secure authentication

### Frontend UI Dependencies
- **@radix-ui/***: Complete suite of accessible UI primitives for React
- **@tanstack/react-query**: Server state management and caching
- **tailwindcss**: Utility-first CSS framework for rapid UI development
- **wouter**: Lightweight routing library for React applications

### Development and Build Tools
- **vite**: Fast build tool and development server for frontend
- **typescript**: Type checking and compilation for both frontend and backend
- **esbuild**: Fast JavaScript bundler for production server builds
- **drizzle-kit**: Database migration and schema management tool

### Session and Security
- **express-session**: Session middleware for Express applications  
- **connect-pg-simple**: PostgreSQL session store for persistent sessions
- **@types/bcrypt**: TypeScript definitions for bcrypt password hashing

### Validation and Forms
- **zod**: Schema validation library for runtime type checking
- **react-hook-form**: Performant form library with minimal re-renders
- **@hookform/resolvers**: Validation resolver integrations for form handling

### Payment Processing
- **stripe**: Server-side Stripe SDK for payment processing and verification
- **@stripe/stripe-js**: Client-side Stripe JavaScript SDK for frontend integration
- **@stripe/react-stripe-js**: React components for Stripe Elements UI

### PDF and Document Generation
- **puppeteer**: Headless Chrome browser for server-side PDF generation from HTML
- **nodemailer**: Email sending with SMTP support and attachment handling