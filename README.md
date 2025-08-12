# darujmi.sk - Gift Wishlist Application

A simple, secure, and minimalistic web application for managing personal wish lists and sharing them with friends and family. Restructured for ISPConfig-based PHP webhost deployment with automated Git deployments.

## 🏗️ Project Structure

```
darujmi.sk/
├── private/                 # Backend Node.js API (deployed to private/)
│   ├── server.js           # Express.js server
│   ├── package.json        # Backend dependencies
│   ├── routes/             # API route handlers
│   │   ├── auth.js         # Authentication endpoints
│   │   └── wishlists.js    # Wishlist CRUD endpoints
│   ├── lib/                # Utilities and middleware
│   │   ├── prisma.js       # Database client
│   │   ├── jwt.js          # JWT authentication
│   │   ├── validation.js   # Request validation
│   │   └── password.js     # Password hashing
│   ├── prisma/             # Database schema
│   │   └── schema.prisma   # Prisma schema file
│   └── scripts/            # Deployment automation
│       ├── update-git.sh   # Main deployment script
│       └── setup-webhook.sh # Webhook configuration
├── web/                    # Frontend Next.js app (builds to web/)
│   ├── src/               # Source code
│   │   ├── app/           # Next.js app router pages
│   │   ├── components/    # React components
│   │   ├── lib/           # Frontend utilities
│   │   └── contexts/      # React contexts
│   ├── next.config.ts     # Next.js configuration
│   └── package.json       # Frontend dependencies
├── docs/                  # Documentation
├── DEPLOYMENT.md          # Deployment guide
└── README.md             # This file
```

## 🚀 Deployment for ISPConfig Hosting

This project is specifically configured for ISPConfig-based PHP webhosts with the following folder structure:

```
/var/www/darujmi.sk/
├── backup/     # Automatic deployment backups
├── private/    # Backend API (Node.js)
├── tmp/        # Git clone workspace
└── web/        # Frontend static files (webroot)
```

### Quick Deployment

1. **Clone to server**:
   ```bash
   cd /var/www/darujmi.sk
   git clone https://github.com/yourusername/darujmi.sk.git tmp
   ```

2. **Run setup**:
   ```bash
   sudo tmp/private/scripts/setup-webhook.sh
   tmp/private/scripts/update-git.sh
   ```

3. **Configure webhook** in GitHub repository settings

📖 **Full deployment instructions**: See [DEPLOYMENT.md](DEPLOYMENT.md)

## 🎯 Features

### ✅ Implemented
- **User Authentication**: JWT-based auth with email/password
- **Wishlist Management**: Create, edit, delete wishlists
- **Item Management**: Add items with priorities and links
- **Secure Sharing**: Public, protected, and private wishlists
- **Anonymous Claiming**: Claim items without registration
- **Responsive Design**: Mobile-first with dark/light themes
- **Automated Deployment**: Git webhook integration

### 🚧 In Development
- OAuth integration (Google, Facebook)
- Email notifications
- Export to PDF
- Advanced analytics

## 🛠 Tech Stack

### Backend (private/)
- **Node.js 18+** - Runtime environment
- **Express.js** - Web framework
- **Prisma** - Database ORM
- **SQLite** - Database (easily upgradeable to PostgreSQL)
- **JWT** - Authentication
- **bcrypt** - Password hashing
- **Zod** - Input validation

### Frontend (web/)
- **Next.js 14** - React framework with static export
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Radix UI** - Accessible components
- **Lucide React** - Icons
- **React Hook Form** - Form handling

### Deployment
- **ISPConfig** - Web hosting panel
- **webhook** - Git deployment automation
- **systemd** - Service management
- **Apache/Nginx** - Web server

## 🔧 Development

### Prerequisites
- Node.js 18+
- npm or yarn
- Git

### Local Development

1. **Backend**:
   ```bash
   cd private
   npm install
   cp env.example .env  # Configure environment
   npm run db:generate
   npm run db:push
   npm run dev
   ```

2. **Frontend**:
   ```bash
   cd web
   npm install
   npm run dev
   ```

3. **Access**:
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3001/api
   - API Health: http://localhost:3001/health

### Database Operations

```bash
cd private

# Generate Prisma client
npm run db:generate

# Push schema changes
npm run db:push

# Open database studio
npm run db:studio

# Reset database (development)
npm run db:reset
```

## 🔒 Security Features

- **Password Hashing**: bcrypt with configurable rounds
- **JWT Authentication**: Secure token-based auth
- **Input Validation**: Zod schema validation
- **SQL Injection Prevention**: Prisma ORM
- **CORS Protection**: Configured for production domain
- **Rate Limiting**: API endpoint protection
- **Security Headers**: XSS, CSRF, clickjacking protection

## 🌐 API Endpoints

### Authentication
- `POST /api/auth/signup` - Create user account
- `POST /api/auth/signin` - Authenticate user
- `POST /api/auth/logout` - Sign out user

### Wishlists
- `GET /api/wishlists` - Get user's wishlists
- `POST /api/wishlists` - Create new wishlist
- `GET /api/wishlists/:id` - Get specific wishlist
- `PUT /api/wishlists/:id` - Update wishlist
- `DELETE /api/wishlists/:id` - Delete wishlist

### Items & Claims
- `POST /api/wishlists/:id/claim` - Claim an item
- `DELETE /api/wishlists/:id/claim` - Remove claim

## 📊 Monitoring

### Service Status
```bash
# Backend API
systemctl status darujmi-backend

# Webhook service
systemctl status darujmi-webhook

# View logs
journalctl -u darujmi-backend -f
tail -f /var/www/darujmi.sk/private/logs/deployment.log
```

### Health Checks
- Backend: `https://darujmi.sk/api/health`
- Frontend: `https://darujmi.sk`

## 🔄 Automated Deployment

The project includes webhook automation for seamless deployments:

1. **Push to main branch** triggers GitHub webhook
2. **Webhook service** receives notification
3. **Deployment script** runs automatically:
   - Creates backup of current deployment
   - Fetches latest code
   - Updates backend dependencies
   - Builds and deploys frontend
   - Restarts services
   - Runs health checks

## 🐛 Troubleshooting

### Common Issues

1. **Backend not starting**:
   ```bash
   cd /var/www/darujmi.sk/private
   npm run db:generate
   systemctl restart darujmi-backend
   ```

2. **Frontend not loading**:
   ```bash
   # Check if files exist
   ls -la /var/www/darujmi.sk/web/
   
   # Rebuild if needed
   cd /var/www/darujmi.sk/tmp/web
   npm run build
   cp -r out/* /var/www/darujmi.sk/web/
   ```

3. **Webhook not working**:
   ```bash
   systemctl status darujmi-webhook
   journalctl -u darujmi-webhook -f
   ```

See [DEPLOYMENT.md](DEPLOYMENT.md) for detailed troubleshooting.

## 📄 Environment Configuration

### Backend (.env)
```env
DATABASE_URL="file:./data/production.db"
NODE_ENV=production
PORT=3001
FRONTEND_URL=https://darujmi.sk
JWT_SECRET=your-secure-secret
```

### Frontend (Next.js)
```env
NEXT_PUBLIC_API_URL=/api
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test locally
5. Submit a pull request

### Development Workflow
- Use conventional commits
- Test both backend and frontend
- Update documentation if needed
- Ensure deployment script works

## 📝 License

This project is open source and available under the [MIT License](LICENSE).

## 📞 Support

- **Documentation**: [DEPLOYMENT.md](DEPLOYMENT.md)
- **Issues**: [GitHub Issues](https://github.com/yourusername/darujmi.sk/issues)
- **Deployment**: Follow the ISPConfig deployment guide

---

Made with ❤️ for better gift-giving experiences.

**ISPConfig Deployment Ready** 🚀
