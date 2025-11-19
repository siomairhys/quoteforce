# Quoting System Project

## Overview

This project is a professional quoting system for contractors and construction companies. It enables users to create, manage, and share detailed quotes with clients, including PDF export capabilities. The system features a modern web interface, a robust backend API, and a full quote lifecycle from creation to client acceptance and payment. It supports user authentication, company and client management, and integrates with a CRM for lead and task management.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Decisions
The frontend is built with React 18, TypeScript, and Vite, utilizing Radix UI components with shadcn/ui for a consistent design system, styled with Tailwind CSS.

### Technical Implementations
-   **Frontend**: React 18, TypeScript, Vite, TanStack Query for state management, Wouter for routing, React Hook Form with Zod for form handling.
-   **Backend**: Node.js with Express.js, TypeScript, RESTful API, session-based authentication with bcrypt.
-   **Data Storage**: PostgreSQL via Neon Database serverless driver, Drizzle ORM for type-safe operations, Drizzle Kit for migrations. In-memory storage for development.
-   **Authentication**: Session management with Express session, bcrypt for password hashing, middleware-based route protection, role-based access control.

### Feature Specifications
-   **Quote Lifecycle**: Direct client delivery upon sending, no admin approval. Two-step client acceptance: e-signature (DocuSeal-style) and secure payment (Stripe, QuickBooks, PayPal).
-   **Payment System**: Supports Stripe Elements for card payments, QuickBooks for PCI-compliant card tokenization and ACH payments, and PayPal for various payment methods. Includes server-side payment verification and cryptographically secure payment tokens.
-   **PDF Generation**: Separate server-side (PDFKit) for quotes and client-side (browser-based) for proposals. Both generate Letter-sized PDFs with specific formatting.
-   **CRM Integration**: Intelligent lead management with Traffic CRM to prevent duplicates, create/reuse leads, and create tasks upon quote/proposal submission. Updates lead statuses automatically. Stores `trafficProjectId`, `trafficLeadId`, `trafficTaskId` on relevant records.
-   **Subscription Tiers**: Free, Premium, and VIP tiers with feature restrictions (e.g., quote limits, API access) enforced by payment tier.
-   **API Key Management**: Secure storage of encrypted API credentials (Stripe, QuickBooks, PayPal) per user in the database using AES-256-CBC, with environment variable fallback.

### System Design Choices
-   Separate client and server components for a full-stack architecture.
-   RESTful API design with JSON responses.
-   Focus on security with encrypted API keys, server-side payment validation, and secure authentication practices.
-   Modular design for PDF generation, allowing different tools for quotes and proposals.
-   Scalability considerations with serverless database driver and robust ORM.

## External Dependencies

-   **Database**: `@neondatabase/serverless` (PostgreSQL driver), `drizzle-orm`, `drizzle-kit`.
-   **Backend Framework**: `express`.
-   **Authentication**: `bcrypt`, `express-session`, `connect-pg-simple`.
-   **Frontend Frameworks/Libraries**: `react`, `wouter`, `@radix-ui/*`, `shadcn/ui`, `tailwindcss`, `@tanstack/react-query`, `react-hook-form`, `zod`.
-   **Build Tools**: `vite`, `typescript`, `esbuild`.
-   **Payment Processors**: `stripe`, `@stripe/stripe-js`, `@stripe/react-stripe-js`, `@paypal/paypal-js`, `@paypal/paypal-server-sdk`.
-   **PDF Generation**: `pdfkit`.
-   **Email**: `nodemailer`.