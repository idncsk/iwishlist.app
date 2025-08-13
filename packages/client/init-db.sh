#!/bin/bash
# Database initialization script for darujmi.sk

echo "🚀 Initializing darujmi.sk database..."

# Copy environment file if it doesnt exist
if [ ! -f .env ]; then
    echo "📄 Creating .env file from template..."
    cp .env.example .env
    echo "⚠️  Please update NEXTAUTH_SECRET in .env with a secure random string!"
fi

# Generate Prisma client
echo "🔧 Generating Prisma client..."
npx prisma generate

# Push schema to database
echo "📊 Pushing schema to database..."
npx prisma db push

echo "✅ Database initialization complete!"
echo "💡 You can now run: npm run dev"
