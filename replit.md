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
-   **Traffic CRM Integration**: 
    -   **Cross-System Duplicate Prevention**: Email-based lead matching detects leads from ProspectIQ, quoting system, or any other system
    -   **Three-Tier Lead Checking**: (1) Cached trafficLeadId, (2) Traffic API email search, (3) Create new if none found
    -   **Automatic Lead & Task Creation**: Creates/reuses leads and tasks when sending quotes or proposals
    -   **Project Creation via X-Access-Key**: 
        -   Creates dedicated projects for users with `createProjectForUser(trafficUserId, title, companyName)`
        -   No password storage required - only needs user's Traffic ID
        -   Users added as owner with top-center hexagon position (0,-5)
        -   **Known limitation**: System admin (X-Access-Key owner) is automatically added as project owner by Traffic API and cannot be removed
    -   **Database Fields**: 
        -   Users: `trafficUserId` (their Traffic CRM user ID), `trafficProjectId` (their dedicated project)
        -   Quotes/Proposals: `trafficProjectId`, `trafficLeadId`, `trafficTaskId`
        -   Clients: `trafficLeadId`
    -   **Authentication Methods**: 
        -   All operations: `X-Access-Key` header (preferred - no password storage)
        -   Task creation: API key in request body
        -   Task updates: **NOT SUPPORTED** - Requires authenticated user session
    -   **X-Access-Key Capabilities**: Create projects, add/position members, create leads/tasks, remove regular members
    -   **Known Limitations**: 
        -   Task status updates require manual action in Traffic CRM
        -   Project owners (including auto-added system admin) cannot be removed via API
        -   Project deletion requires manual action in Traffic CRM
    -   **Implementation**: `server/traffic-integration.ts` with comprehensive logging and graceful error handling
-   **Subscription Tiers**: Free, Premium, and VIP tiers with feature restrictions (e.g., quote limits, API access) enforced by payment tier.
-   **API Key Management**: Secure storage of encrypted API credentials (Stripe, QuickBooks, PayPal) per user in the database using AES-256-CBC, with environment variable fallback.
-   **Incodee PanelX Integration**: 
    -   **Centralized Authentication**: Single sign-on across all connected applications (ProspectIQ, QuoteForce, etc.)
    -   **Authentication Flow**:
        -   User registers in Quote Force → also registered in PanelX (same credentials)
        -   User logs in → authenticated via PanelX (if configured) or local auth fallback
        -   PanelX issues JWT tokens with 7-day expiry
        -   **Auto-provisioning**: Users who exist in PanelX but not locally are automatically created on successful PanelX login
    -   **Subscription-Based Access Control**: PanelX manages app subscriptions; admin grants access per app
    -   **System-Level Configuration** (Admin Settings Page):
        -   Settings stored encrypted in `system_settings` table (not environment variables)
        -   `panelx_base_url`: PanelX portal URL (e.g., https://incodee-panelx.replit.app)
        -   `panelx_key_name`: Descriptive name for the API key
        -   `panelx_api_key`: Encrypted system API key for all auth operations
        -   **Fallback**: Environment variables `PANELX_API_KEY` and `PANELX_BASE_URL` used if database settings not configured
    -   **Database Fields**:
        -   Users: `panelxUserId` (UUID from PanelX), `panelxApiKeyName`, `panelxApiKey` (encrypted per-user settings)
        -   System Settings: `panelx_base_url`, `panelx_key_name`, `panelx_api_key` (system-wide configuration)
    -   **API Endpoints**:
        -   `GET /api/admin/panelx-settings`: Get system PanelX configuration (admin only)
        -   `PUT /api/admin/panelx-settings`: Save system PanelX configuration (admin only)
        -   `DELETE /api/admin/panelx-settings`: Remove system PanelX configuration (admin only)
        -   `GET /api/panelx-settings`: Get per-user PanelX API key configuration
        -   `PUT /api/panelx-settings`: Save per-user PanelX API key (encrypted)
        -   `DELETE /api/panelx-settings`: Remove per-user PanelX API key
        -   `GET /api/panelx-status`: Check PanelX subscription status for current user
    -   **Implementation**: `server/panelx-integration.ts` with functions for register, login, verify, and validate-access
    -   **Graceful Degradation**: If PanelX is not configured or fails, local authentication still works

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