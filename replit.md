# Overview

NutriSnap is a comprehensive nutrition tracking application that allows users to analyze food through AI-powered image recognition and maintain detailed food logs. The system consists of a web application built with React/Vite, a mobile React Native/Expo app, and an Express.js backend with PostgreSQL database integration.

The application leverages OpenAI's vision capabilities to identify foods from photos, enriches the data with nutritional information from USDA and OpenFoodFacts APIs, and provides users with detailed calorie and macronutrient tracking. The architecture supports both web and mobile platforms with a shared backend API.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture

**Web Application**: Built with React 18 and Vite for fast development and hot reloading. Uses TypeScript for type safety and Wouter for lightweight client-side routing. The UI leverages shadcn/ui components built on Radix UI primitives with Tailwind CSS for styling.

**Mobile Application**: React Native with Expo framework for cross-platform mobile development. Implements native camera access and image picker functionality for food photo capture. Uses Expo Router for navigation and maintains consistency with web UI patterns.

**State Management**: TanStack Query (React Query) handles server state management, caching, and data fetching across both platforms. Local component state managed with React hooks.

## Backend Architecture

**Server Framework**: Express.js with TypeScript providing RESTful API endpoints. Implements middleware for request logging, error handling, and JSON parsing.

**Database Layer**: Drizzle ORM with PostgreSQL for type-safe database operations. Schema includes users, food entries, and analysis results tables with proper relationships and constraints.

**API Structure**: RESTful endpoints organized by resource:
- `/api/users` - User management
- `/api/food-entries` - Food logging and retrieval
- `/api/analyze` - AI-powered food analysis
- `/api/stats` - Nutritional statistics

## Data Storage Solutions

**Primary Database**: PostgreSQL via Neon serverless platform for production scalability. Uses connection pooling and edge optimization for performance.

**Schema Design**: 
- Users table with calorie/protein goals
- Food entries with nutritional data and metadata
- Analysis results storing AI responses and processing status
- Foreign key relationships ensuring data integrity

**ORM**: Drizzle provides compile-time type safety, automatic migrations, and optimized query generation. Zod schemas validate data at API boundaries.

## Authentication and Authorization

Currently implements mock user authentication for development. Architecture prepared for integration with authentication providers through user ID-based resource access patterns.

## External Dependencies

**AI Services**: OpenAI GPT-5 Vision API for food identification from images. Processes base64-encoded images and returns structured food analysis with confidence scores.

**Nutrition APIs**: 
- USDA FoodData Central API for authoritative nutritional data
- OpenFoodFacts API as fallback nutrition source
- Automatic fallback to estimated values when APIs unavailable

**Cloud Infrastructure**: 
- Neon PostgreSQL for managed database hosting
- Replit for development and deployment environment
- Expo for mobile app distribution and over-the-air updates

**Development Tools**:
- Vite for fast web development builds
- ESBuild for production bundling
- Drizzle Kit for database migrations
- Tailwind CSS for utility-first styling

**UI Components**: Radix UI primitives provide accessible, unstyled components. shadcn/ui offers pre-styled component library built on Radix. Lucide React for consistent iconography.

**Image Processing**: Browser-based canvas API for web photo capture and processing. Expo Camera and ImagePicker for native mobile image handling with base64 encoding for API transmission.