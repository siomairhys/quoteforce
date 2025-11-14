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
- **Two-Step Quote Approval**: Quotes use a two-step process for client acceptance:
  - **Step 1 - E-Signature**: Client signs the quote via unique signing token (/sign/:token)
    - 4-field form: name, title, date, signature (DocuSeal-style layout)
    - Quote status updates to "approved" when signed
    - Signing page shows "Already Signed" state for previously signed quotes
  - **Step 2 - Payment**: After signing, client is redirected to payment page (/pay-quote/:token)
    - Stripe Elements integration for secure card payment
    - Server-side payment verification checks amount matches quote total and validates payment metadata
    - Quote marked as paid (paidAt timestamp) only after successful Stripe payment confirmation
- **Payment Security**: Comprehensive server-side validation prevents payment fraud:
  - Verifies PaymentIntent status is 'succeeded' with Stripe's API
  - Validates payment amount matches quote total exactly
  - Confirms PaymentIntent metadata contains correct quoteId to prevent token swapping
  - All verification happens server-side before marking quote as paid
- **Admin Role**: Admins can monitor all quotes and their status but do not approve/reject quotes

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

### Payment Processor API Key Management
- **Database-Stored Credentials**: Each user can configure their own Stripe, QuickBooks, and PayPal API credentials stored securely in the database
- **Encryption at Rest**: All API keys encrypted using AES-256-CBC with per-record random IVs
  - Encryption key: 64-character hex string (32 bytes) stored in ENCRYPTION_KEY environment variable
  - Key derivation: Properly parses hex to full 256-bit key (no padding/truncation)
  - Implementation: `server/crypto.ts` with encrypt/decrypt utilities
- **Encrypted Fields in payment_settings table**:
  - `stripeSecretKey`: Encrypted Stripe secret key (sk_)
  - `stripePublishableKey`: Encrypted Stripe publishable key (pk_)
  - `quickbooksClientId`: Encrypted QuickBooks OAuth client ID
  - `quickbooksClientSecret`: Encrypted QuickBooks OAuth client secret
  - `paypalClientId`: Encrypted PayPal client ID
  - `paypalClientSecret`: Encrypted PayPal client secret
- **API Endpoints**:
  - `POST /api/payment-keys`: Save/update encrypted API keys for payment processors
  - `GET /api/payment-settings`: Returns hasStripeKeys/hasQuickbooksKeys/hasPaypalKeys boolean flags (no secrets exposed)
  - `PUT /api/payment-settings`: Update processor enable/disable status
  - `GET /api/paypal/client-id/:token`: Returns decrypted PayPal client ID for frontend SDK initialization
- **UI Components**:
  - `ApiKeysConfigModal`: Secure modal for entering API keys with password visibility toggles
  - `PaymentProcessorCard`: Shows configuration status, warning banners, and "Configure API Keys" button
  - Settings page integration with QuickBooks OAuth connect/disconnect flows and PayPal configuration
- **Backward Compatibility**: Falls back to environment variables (STRIPE_SECRET_KEY, QUICKBOOKS_CLIENT_ID, PAYPAL_CLIENT_ID, etc.) if database keys not configured

### Public Payment Link Checkout System
- **Complete Documentation**: See `PAYMENT_CHECKOUT_DOCUMENTATION.md` for comprehensive implementation details
- **Triple Processor Support**: Stripe, QuickBooks, and PayPal payment options with automatic processor detection
- **Payment Flow**: Sign quote → Choose payment method → Complete payment (tokenized public links)
- **Payment Method Selection**: Intelligent routing based on enabled processors:
  - Multiple enabled: Shows choice screen with all available payment processors
  - Single processor: Auto-redirects to that processor's payment page
  - None enabled: Shows "Payment Not Available" error
- **Stripe Integration**: Full Stripe Elements support for credit/debit card payments with PCI compliance
- **QuickBooks Integration**: 
  - OAuth 2.0 authentication with automatic token refresh
  - **Redirect URI Handling**: Automatic detection for published apps (REPLIT_DOMAINS), development (REPLIT_DEV_DOMAIN), and localhost environments
  - **PCI-Compliant Card Tokenization**: Client-side tokenization directly to QuickBooks (no OAuth, raw card data never touches server)
  - **Server-Side Charge Creation**: OAuth-authenticated charge creation using tokenized card data
  - ACH bank payment support with direct API integration (no micro-deposit verification required)
  - Payment method selector allows clients to choose between Card or ACH payment
  - ACH-specific UX messaging: "Payment Initiated" with 2-5 business day settlement notice
  - Card payments show instant "Payment Successful" confirmation
  - Supports both checking and savings accounts for ACH transfers
- **PayPal Integration**:
  - PayPal JavaScript SDK (@paypal/paypal-js) for frontend button rendering
  - Server-side PayPal SDK (@paypal/paypal-server-sdk) for order creation and capture
  - Complete payment flow: Create order → Approve via PayPal popup → Capture payment
  - Client ID fetching endpoint for secure SDK initialization
  - Support for PayPal accounts, credit cards, and debit cards through PayPal
  - Sandbox and production environment support
- **Security Features**:
  - Cryptographically secure payment tokens (64 bytes base64url)
  - Server-side payment verification with amount and metadata validation
  - Encrypted API key storage with AES-256-CBC
  - HTTPS enforcement for all payment pages
- **Error Handling**: Comprehensive error messages for payment failures, amount limits, and configuration issues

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