# IWALESIN Admin Web Application Guide

## Overview
Administrative web application for Iwalesin Cooperative Society built with Next.js.

## User Roles

### Senior Members
- Add new members
- Manage member information (requires approval)
- Create announcements and events
- Process loan applications (requires approval)
- Export data

### Highest Member
All senior member permissions plus:
- Approve/reject member additions
- Approve/reject member updates/deletions
- Approve/reject loan disbursements
- Final authority on all actions

## Key Features

### Member Card Number Format
`YEAR-IWALESIN-XXX`
- Example: `2026-IWALESIN-001`
- Auto-generated sequentially
- Year updates automatically

### Approval System
Sensitive actions require highest member approval:
- New member additions
- Member information updates
- Member deletions
- Loan disbursements

### Data Export
Export formats: CSV, Excel, PDF
Export types: Members, Transactions, Loans, Savings, Shares, Announcements, Events

## Tech Stack
- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS
- Axios
- React Hot Toast

## Getting Started

```bash
cd iwalesin-backend
npm install
npm run dev
```

## Environment Variables
```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

## Project Structure
```
app/
  dashboard/
    approvals/      # Highest member only
    announcements/
    events/
    exports/
    loans/
    members/
components/
  Sidebar.tsx
  ProtectedRoute.tsx
lib/
  api.ts
utils/
  auth.ts
  cardNumber.ts
  export.ts
types/
  index.ts
```

## API Endpoints Required

### Auth
- POST /api/admin/login

### Members
- GET /api/members
- POST /api/members
- PUT /api/members/:id
- DELETE /api/members/:id

### Approvals
- GET /api/approvals
- POST /api/approvals/:id/approve
- POST /api/approvals/:id/reject

### Loans
- GET /api/loans
- POST /api/loans
- PUT /api/loans/:id/approve

### Announcements
- GET /api/announcements
- POST /api/announcements
- PUT /api/announcements/:id
- DELETE /api/announcements/:id

### Events
- GET /api/events
- POST /api/events
- PUT /api/events/:id
- DELETE /api/events/:id

## Security
- JWT authentication
- Protected routes
- Role-based access control
- Automatic token refresh
