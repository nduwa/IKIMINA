# IKIMINA PACE System

A centralized digital platform designed to support, standardize, and oversee the management of multiple IKIMINA groups under the PACE institution.

## Features

### PACE Management
- Platform governance and oversight
- IKIMINA lifecycle management
- User access and security management  
- Monitoring and read-only dashboards
- Aggregated reporting

### IKIMINA Operations
- Member and share management
- Contribution tracking per cycle
- Payout/rotation management
- Loan management and approval
- Double purchase (early payout)
- Penalty management
- Reporting and statements
- Notifications and communication

## Tech Stack

- **Framework**: Next.js 16 with App Router
- **Database**: PostgreSQL
- **ORM**: Prisma
- **Authentication**: NextAuth.js
- **Styling**: Tailwind CSS
- **Language**: TypeScript

## Getting Started

### Prerequisites

- Node.js 18+ installed
- PostgreSQL database running
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd ikimina-pace-web
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   
   Update the `.env` file with your database credentials:
   ```env
   DATABASE_URL="postgresql://postgres:password@localhost:5432/ikimina_pace_db"
   NEXTAUTH_SECRET="your-secret-key-here-change-in-production"
   NEXTAUTH_URL="http://localhost:3000"
   ```

4. **Set up the database**
   
   Create the database:
   ```bash
   # Using psql
   createdb ikimina_pace_db
   
   # Or in PostgreSQL shell
   CREATE DATABASE ikimina_pace_db;
   ```

5. **Push database schema**
   ```bash
   npm run db:push
   ```

6. **Seed the database** (optional, for demo data)
   ```bash
   npm run db:seed
   ```

7. **Run the development server**
   ```bash
   npm run dev
   ```

8. **Open your browser**
   
   Navigate to [http://localhost:3000](http://localhost:3000)

## Demo Credentials

After seeding the database, you can login with:

### PACE Super Admin
- **Email**: pacerwanda@gmail.com
- **Password**: Pa$$word

### IKIMINA Admin (Demo)
- **Email**: admin@ikimina-demo.rw
- **Password**: Pa$$word

> **Note**: On first run, if no PACE admin exists, a default super admin account will be automatically created with the credentials above.

## Project Structure

```
ikimina-pace-web/
├── prisma/
│   ├── schema.prisma          # Database schema
│   └── seed.ts                # Database seeding script
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── auth/          # NextAuth API routes
│   │   ├── ikimina/           # IKIMINA dashboard pages
│   │   ├── pace/              # PACE dashboard pages
│   │   ├── login/             # Login page
│   │   ├── layout.tsx         # Root layout
│   │   └── page.tsx           # Home page with redirect logic
│   ├── components/
│   │   ├── DashboardLayout.tsx    # Shared dashboard layout
│   │   └── AuthProvider.tsx      # NextAuth session provider
│   └── lib/
│       ├── auth.ts            # NextAuth configuration
│       ├── prisma.ts          # Prisma client instance
│       └── utils.ts           # Utility functions
├── .env                       # Environment variables
├── package.json
└── README.md
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run linter
- `npm run db:generate` - Generate Prisma client
- `npm run db:push` - Push schema to database
- `npm run db:seed` - Seed database with demo data

## License

Proprietary - IKIMINA PACE System
