# Overview

DataClean Pro is a full-stack web application for automated dataset cleaning and visualization. The application allows users to upload messy CSV/Excel files, automatically detects data quality issues, provides guided cleaning operations, and generates interactive visualizations. Built with a modern React frontend and Express backend, it emphasizes data clarity, progressive disclosure, and instant user feedback.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture

**Framework & Build System**
- React 18 with TypeScript for type-safe component development
- Vite as the build tool and development server with HMR support
- Client-side routing using Wouter for lightweight navigation

**UI Component System**
- shadcn/ui component library built on Radix UI primitives
- Tailwind CSS for utility-first styling with custom design tokens
- Design system inspired by Linear and Notion (card-based layouts, clean data interfaces)
- Custom theme system supporting light/dark modes with localStorage persistence

**State Management**
- React Context API (AppContext) for global application state management
- TanStack Query (React Query) for server state, caching, and API interactions
- Local state with React hooks for component-level logic

**Key Design Patterns**
- Multi-step workflow pattern (Upload → Analysis → Fix → Clean → Transform → Visualize → Export)
- Progressive disclosure for complex data operations
- Optimistic UI updates with mutation feedback

## Backend Architecture

**Server Framework**
- Express.js with TypeScript for the REST API
- HTTP server with middleware for JSON parsing and request logging
- In-memory storage for dataset management (MemStorage class)

**Data Processing Pipeline**
1. **File Upload & Parsing**: CSV parsing with delimiter detection, encoding detection, and header inference
2. **Analysis**: Column type detection, quality scoring, issue detection (missing values, duplicates, outliers, merged columns)
3. **Structural Fixes**: Delimiter normalization, column splitting/merging
4. **Data Cleaning**: Missing value imputation, duplicate removal, outlier handling, type conversion
5. **Manual Operations**: Cell editing, column operations (add, rename, remove)
6. **Export**: Multiple format support (CSV, JSON, reports)

**API Design**
- RESTful endpoints under `/api/` prefix
- Multipart form data handling for file uploads (multer middleware)
- Stateful session management using file IDs stored in memory

**Data Transformation Logic**
- Custom CSV parser handling quoted fields and multiple delimiters
- Statistical analysis for numeric columns (outlier detection, type inference)
- Quality scoring algorithm based on weighted issue counts

## External Dependencies

**Core Framework Dependencies**
- `express` - Web server framework
- `vite` - Frontend build tool
- `react` and `react-dom` - UI library
- `wouter` - Client-side routing

**Database & ORM**
- `drizzle-orm` - TypeScript ORM for database operations
- `drizzle-kit` - Schema migrations and tooling
- `@neondatabase/serverless` - Serverless Postgres driver
- `connect-pg-simple` - PostgreSQL session store (configured but not actively used in current implementation)

**UI Component Libraries**
- `@radix-ui/*` - Headless UI primitives (accordion, dialog, dropdown, select, tabs, toast, etc.)
- `tailwindcss` - Utility-first CSS framework
- `class-variance-authority` and `clsx` - Dynamic className utilities

**File Processing**
- `multer` - Multipart/form-data file upload handling
- `xlsx` - Excel file parsing support

**Data Validation**
- `zod` - Schema validation
- `drizzle-zod` - Zod integration for database schemas
- `@hookform/resolvers` - Form validation integration

**Development Tools**
- `typescript` - Static type checking
- `tsx` - TypeScript execution for Node.js
- `esbuild` - Fast bundler for server code
- `@replit/vite-plugin-*` - Replit-specific development enhancements

**Future Visualization Dependencies** (referenced in schema but not yet implemented)
- Chart library integration planned (Plotly.js or similar for interactive visualizations)

**Session & State Management**
- `express-session` - Session middleware
- `memorystore` - In-memory session store
- `@tanstack/react-query` - Server state management on frontend

**Utility Libraries**
- `nanoid` and `uuid` - Unique ID generation
- `date-fns` - Date manipulation
- `zod-validation-error` - Enhanced error messages