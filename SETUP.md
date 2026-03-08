# INTAi Admin Console - Setup Instructions

## Prerequisites
- Node.js 18 or higher installed
- npm (comes with Node.js)

## Installation Steps

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Run the Development Server**
   ```bash
   npm run dev
   ```

3. **Access the Admin Console**
   - Open browser to: http://localhost:3000
   
4. **Login Credentials**
   - Username: `admin`
   - Password: `admin123`

## Available Scripts

- `npm run dev` - Start development server (http://localhost:3000)
- `npm run dev:clean` - Clean cache and start fresh development server
- `npm run build` - Build for production
- `npm start` - Start production server (requires build first)
- `npm run lint` - Run ESLint

## Features

- Dashboard with analytics and charts
- Valid visitors management
- Flagged visitors tracking
- Enrolled users management
- Audit logging system
- Settings and profile management
- Database backup functionality

## Technical Notes

- Built with Next.js 15.5 (App Router)
- Uses Turbopack for fast builds
- Mock data included for demo purposes
- No database connection required for demo

## Troubleshooting

**If the server won't start:**
- Make sure port 3000 is not in use
- Run `npm run dev:clean` to clear cache
- Check Node.js version: `node --version` (should be 18+)

**If you see build errors:**
- Delete `.next` folder and `node_modules`
- Run `npm install` again
- Then run `npm run dev`

**Browser shows errors:**
- Clear browser cache
- Try incognito/private mode
- Check browser console for specific errors
