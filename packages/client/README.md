# darujmi.sk - Gift Wishlist Application

A simple, secure, and minimalistic web application for managing personal wish lists and sharing them with friends and family. Built with maintainability and ease of use in mind.

## 🚀 Tech Stack

**Frontend & Backend**: Next.js 14 (App Router)
- Single codebase for full-stack development
- Built-in API routes for backend functionality
- Excellent TypeScript support
- Server-side rendering for better performance

**Database**: SQLite + Prisma ORM
- Easy local development setup
- Type-safe database operations
- Simple migration to PostgreSQL/MariaDB when needed
- No complex database setup required

**Authentication**: NextAuth.js v5 (Auth.js)
- Multiple providers: Email/Password, Google OAuth, Facebook OAuth
- Secure session management
- Built-in CSRF protection
- Seamless integration with Prisma

**Styling**: Tailwind CSS
- Utility-first CSS framework
- Mobile-first responsive design
- Consistent design system
- Fast development workflow

**UI Components**: Radix UI + Lucide React
- Accessible, unstyled components
- Customizable with Tailwind
- Beautiful icons from Lucide

**Validation**: Zod + React Hook Form
- Type-safe form validation
- Great developer experience
- Runtime type checking

## 🛠 Setup Instructions

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Installation

1. **Clone and navigate to the project:**
   ```bash
   cd web
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Set up environment variables:**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and add your configuration:
   ```env
   # Database
   DATABASE_URL="file:./dev.db"
   
   # NextAuth.js Configuration
   NEXTAUTH_SECRET="your-secret-key-here" # Generate a secure secret
   NEXTAUTH_URL="http://localhost:3000"
   
   # OAuth Providers (optional)
   GOOGLE_CLIENT_ID="your-google-client-id"
   GOOGLE_CLIENT_SECRET="your-google-client-secret"
   FACEBOOK_CLIENT_ID="your-facebook-client-id"
   FACEBOOK_CLIENT_SECRET="your-facebook-client-secret"
   ```

4. **Initialize the database:**
   ```bash
   npx prisma generate
   npx prisma db push
   ```

5. **Start the development server:**
   ```bash
   npm run dev
   ```

6. **Open your browser:**
   Navigate to `http://localhost:3000`

## 🎯 Core Features

### ✅ Implemented
- **Modern, responsive homepage** with clean design
- **Database schema** for users, wishlists, items, and claims
- **Authentication setup** (NextAuth.js with multiple providers)
- **Project structure** optimized for maintainability

### 🚧 In Development
- User registration and login pages
- Dashboard for managing wishlists
- Wishlist creation and editing
- Item management (add, edit, delete)
- Secure sharing with access levels
- Anonymous gift claiming
- Email notifications

### 📋 Planned Features
- Export wishlist to PDF
- Bulk item import
- Mobile app (React Native)
- Advanced analytics
- Gift recommendations

## 🏗 Project Structure

```
web/
├── src/
│   ├── app/                 # Next.js App Router pages
│   │   ├── api/            # API routes
│   │   │   └── auth/       # NextAuth.js routes
│   │   ├── auth/           # Authentication pages
│   │   ├── dashboard/      # User dashboard
│   │   └── share/          # Public wishlist sharing
│   ├── components/         # Reusable UI components
│   │   ├── ui/            # Base UI components (Radix)
│   │   ├── forms/         # Form components
│   │   └── layout/        # Layout components
│   ├── lib/               # Utility functions
│   │   ├── auth.ts        # NextAuth configuration
│   │   ├── prisma.ts      # Database client
│   │   ├── password.ts    # Password utilities
│   │   └── validations.ts # Zod schemas
│   └── types/             # TypeScript type definitions
├── prisma/
│   └── schema.prisma      # Database schema
├── public/                # Static assets
└── package.json          # Dependencies and scripts
```

## 🔒 Security Features

- **Password hashing** using Node.js crypto (PBKDF2)
- **CSRF protection** via NextAuth.js
- **Input validation** with Zod schemas
- **SQL injection prevention** through Prisma
- **Session management** with secure cookies
- **Rate limiting** (planned)
- **GDPR compliance** features (planned)

## 🚀 Development Workflow

1. **Start development server:**
   ```bash
   npm run dev
   ```

2. **Database changes:**
   ```bash
   # After modifying prisma/schema.prisma
   npx prisma db push
   npx prisma generate
   ```

3. **Type checking:**
   ```bash
   npm run type-check
   ```

4. **Build for production:**
   ```bash
   npm run build
   npm start
   ```

## 📱 Mobile-First Design

The application is built with a mobile-first approach:
- Responsive breakpoints for all screen sizes
- Touch-friendly interface elements
- Fast loading on mobile networks
- Progressive Web App capabilities (planned)

## 🌍 Deployment Options

### Vercel (Recommended)
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel
```

### Other Platforms
- **Netlify**: Full-stack support with edge functions
- **Railway**: Easy database and app deployment
- **DigitalOcean App Platform**: Container-based deployment
- **Self-hosted**: Docker support (planned)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests (when test suite is ready)
5. Submit a pull request

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

## 🆘 Support

If you encounter any issues:
1. Check the [Issues](../../issues) page
2. Review the setup instructions
3. Ensure all environment variables are set correctly
4. Verify database connection

## 🚧 Development Status

This is an active development project. The core architecture is in place, and we're progressively building out features. The codebase is designed for easy contribution and maintenance.

**Current Priority**: User authentication and basic wishlist management.

---

Made with ❤️ for better gift-giving experiences.

## Database Setup

### Quick Setup
```bash
# Copy environment variables
cp .env.example .env

# Edit .env and set a secure NEXTAUTH_SECRET
# Then run database initialization
npm run db:init
```

### Available Database Commands
- `npm run db:init` - Initialize database (push schema + generate client)
- `npm run db:push` - Push schema changes to database
- `npm run db:migrate` - Create and run migrations
- `npm run db:reset` - Reset database (WARNING: deletes all data)
- `npm run db:studio` - Open Prisma Studio (database GUI)
- `npm run db:generate` - Generate Prisma client

### Environment Variables
Copy `.env.example` to `.env` and configure:
- `DATABASE_URL` - SQLite database path
- `NEXTAUTH_SECRET` - **REQUIRED** for sessions (use a secure random string)
- OAuth credentials (optional)

