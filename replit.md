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
- **PDF Architecture**: Completely separate PDF generators for quotes and proposals
  - **Quotes**: Server-side PDFKit generation (`generateQuotePDFKit`) with simple format containing only quote fields (title, description, line items, pricing, terms, notes)
  - **Proposals**: Client-side browser-based PDF generation (`generateQuotePDF`) with comprehensive format including all proposal-specific fields (projectTitle, proposalTitle, executiveSummary, scopeOverview, etc.)
- **PDF Format**: Letter paper size (8.5 x 11 inches / 612 x 792 points) with Helvetica font at 10px throughout
- **PDF Export**: Available from proposals list page via dedicated PDF column
- **Email Attachments**: Automatic PDF attachment when sending quotes/proposals to clients via email
  - Quotes use server-side PDFKit generator
  - Proposals use client-side browser PDF generator
- **Preview System**: HTML-based preview with print-friendly styling (frontend display only, no action buttons)
- **File Downloads**: Browser-based download mechanism for generated documents via fetch API
- **Share Functionality**: Share proposal links via clipboard copy from proposals list page (dedicated Share column)
- **Proposal-Only Features**:
  - **Service Agreement**: Customizable section title with editable content, automatically included on separate page with PROVIDER and CUSTOMER signature lines
  - **System Process**: Optional section with customizable title and rich text content (supports images via base64 encoding) for describing installation/implementation process stages (e.g., PermaBest System) on separate page
  - **E-Signature**: Client e-signature capability with 4-field form (name, title, date, signature)
  - **Rich Text Editor**: TipTap-based editor with base64 image support (`allowBase64: true`) for inline images in proposal content fields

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
- **pdfkit**: Pure Node.js PDF generation library for server-side rendering (no browser required)
- **nodemailer**: Email sending with SMTP support and attachment handling