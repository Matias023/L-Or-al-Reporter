#!/bin/bash

set -e  # Exit on error

echo "======================================"
echo "🚀 REPORTER - Build Script"
echo "======================================"
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Build Frontend
echo -e "${YELLOW}📦 Building Frontend...${NC}"
cd /app/frontend

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
  echo "Installing frontend dependencies..."
  yarn install
fi

# Build
echo "Building Vite app..."
yarn build

if [ $? -eq 0 ]; then
  echo -e "${GREEN}✅ Frontend build successful!${NC}"
  echo "Output directory: /app/frontend/dist"
  echo "Build size:"
  du -sh /app/frontend/dist
  echo ""
else
  echo -e "${RED}❌ Frontend build failed!${NC}"
  exit 1
fi

# Verify Backend dependencies
echo -e "${YELLOW}📦 Verifying Backend...${NC}"
cd /app/backend

if [ ! -d "node_modules" ]; then
  echo "Installing backend dependencies..."
  npm install
fi

echo -e "${GREEN}✅ Backend verified!${NC}"
echo ""

# Summary
echo "======================================"
echo -e "${GREEN}🎉 Build Complete!${NC}"
echo "======================================"
echo ""
echo "Frontend build: /app/frontend/dist"
echo "Backend ready: /app/backend/desktop-server.js"
echo ""
echo "Next steps:"
echo "1. Deploy frontend to Vercel"
echo "2. Deploy backend to Railway"
echo "3. Configure environment variables"
echo ""
