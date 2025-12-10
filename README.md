# Darujmi - Gift Wishlist Application

A simple, secure, and minimalistic web application for managing personal wish lists and sharing them with friends and family.

## 🏗️ Project Structure

This is a monorepo containing both frontend and backend applications:

```
darujmi-wishlist/
├── packages/
│   ├── client/              # Frontend Next.js application
│   │   ├── src/            # Source code
│   │   │   ├── app/        # Next.js app router pages
│   │   │   ├── components/ # React components
│   │   │   ├── lib/        # Frontend utilities
│   │   │   └── contexts/   # React contexts
│   │   ├── next.config.ts  # Next.js configuration
│   │   └── package.json    # Frontend dependencies
│   └── server/             # Backend Node.js API
│       ├── src/           # Source code
│       │   ├── routes/    # API route handlers
│       │   ├── lib/       # Utilities and middleware
│       │   └── server.js  # Express.js server
│       ├── prisma/        # Database schema
│       │   └── schema.prisma # Prisma schema file
│       └── package.json   # Backend dependencies
├── docs/                  # Documentation
├── package.json          # Root package.json with workspace config
└── README.md            # This file
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ 
- npm 9+

### Installation

1. Clone the repository:
```bash
git clone https://github.com/idncsk/darujmi.sk.git
cd darujmi.sk
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
# Copy environment template for the server
cp packages/server/env.example packages/server/.env
# Edit the .env file with your configuration
```

4. Initialize the database:
```bash
npm run db:push
```

5. Start development servers:
```bash
npm run dev
```

This will start both the frontend (Next.js) and backend (Express.js) in development mode.

## 📝 Available Scripts

### Root Level Commands

- `npm run dev` - Start both client and server in development mode
- `npm run build` - Build both client and server for production
- `npm run start` - Start the production server
- `npm run test` - Run tests for all packages
- `npm run lint` - Lint all packages
- `npm run format` - Format code with Prettier

### Database Commands

- `npm run db:push` - Push schema changes to database
- `npm run db:migrate` - Run database migrations
- `npm run db:reset` - Reset database
- `npm run db:studio` - Open Prisma Studio

### Package-Specific Commands

You can also run commands for specific packages:

```bash
# Frontend only
npm run dev:client
npm run build --workspace=client

# Backend only  
npm run dev:server
npm run build --workspace=server
```

## 🛠️ Tech Stack

### Frontend (Client)
- **Next.js 15** - React framework with App Router
- **React 19** - UI library
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Radix UI** - Accessible components
- **React Hook Form** - Form handling
- **Zod** - Schema validation

### Backend (Server)
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **Prisma** - Database ORM
- **SQLite** - Database (easily configurable for PostgreSQL/MySQL)
- **JWT** - Authentication
- **bcryptjs** - Password hashing
- **Zod** - Schema validation

## 🔧 Development

### Frontend Development

The frontend is a Next.js application located in `packages/client/`. It uses:
- App Router for routing
- TypeScript for type safety
- Tailwind CSS for styling
- Radix UI for accessible components

### Backend Development

The backend is an Express.js API located in `packages/server/`. It provides:
- RESTful API endpoints
- JWT-based authentication
- Database operations via Prisma
- Request validation
- Rate limiting

### Database

The application uses Prisma as the ORM with SQLite as the default database. You can easily switch to PostgreSQL or MySQL by updating the database URL in the environment variables and the provider in the Prisma schema.

## 🚢 Deployment

### 🎁 One-Command Deployment (Recommended)

We provide automated deployment scripts for quick setup:

#### Ubuntu/Debian Server
```bash
sudo ./scripts/setup-ubuntu.sh
```
Installs and configures everything: Node.js, nginx, systemd services, SSL-ready.

#### Docker
```bash
./scripts/setup-docker.sh
```
Builds and runs containerized application with all dependencies.

**See [scripts/README.md](./scripts/README.md) for detailed deployment instructions and configuration options.**

### Manual Deployment

#### Using Docker

1. Build the application:
```bash
docker build -t darujmi-wishlist .
```

2. Run the container:
```bash
docker run -p 3000:3000 -p 8000:8000 darujmi-wishlist
```

#### Traditional Deployment

1. Build the application:
```bash
npm run build
```

2. Set up production environment variables

3. Start the production server:
```bash
npm start
```

## 🔒 Security Features

- JWT-based authentication
- Password hashing with bcryptjs
- Rate limiting
- CORS protection
- Helmet for security headers
- Input validation with Zod

## 📚 API Documentation

The API provides endpoints for:
- User authentication (`/api/auth/*`)
- Wishlist management (`/api/wishlists/*`)
- User management (`/api/users/*`)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.
