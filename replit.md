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
- **Session Management**: Express session middleware with PostgreSQL session store for persistent sessions across server restarts
- **Session Storage**: Sessions are stored in PostgreSQL database using connect-pg-simple, automatically pruned every 15 minutes
- **Session Duration**: 7-day session persistence with automatic renewal on activity
- **Password Security**: bcrypt hashing with salt rounds for secure password storage
- **Route Protection**: Middleware-based authentication checks for protected endpoints
- **User Roles**: Role-based access control with admin and user permissions

### PDF Generation and Sharing
- **PDF Export**: Placeholder implementation for future PDF generation integration
- **Quote Preview**: HTML-based preview system with print-friendly styling
- **File Downloads**: Browser-based download mechanism for generated documents

### Quote Management Features
- **Quote Numbering**: Auto-generated quote numbers with QT-YYYY-### format, unique per client with incremental sequencing
- **Duplicate Quotes**: Creates a copy of quote with all details except quote number, creates a new client record with same data
- **Custom Client Option**: Allows manual client entry via "Custom" dropdown option when no existing client is selected
- **Client Selection**: Supports both existing client selection and manual entry for new clients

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