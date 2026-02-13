# Iwalesin Admin Web App - Setup Guide

## Prerequisites

- Node.js 18+ installed
- npm or yarn package manager
- Backend API running (see API_INTEGRATION.md)

## Installation Steps

### 1. Install Dependencies

```bash
cd iwalesin-backend
npm install
```

### 2. Environment Configuration

Create `.env.local` file in the root directory:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

### 3. Run Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:3000`

### 4. Build for Production

```bash
npm run build
npm start
```

## Default Login Credentials

For testing (hardcoded in the application):

**Highest Member (Full Access):**
- Email: highest@iwalesin.com
- Password: highest123
- Role: admin
- Can approve all actions

**Senior Member (Limited Access):**
- Email: senior@iwalesin.com
- Password: senior123
- Role: SENIOR_MEMBER
- Cannot access approvals page

## Features Overview

### 1. Member Management
- Add new members with auto-generated card numbers
- Format: `YEAR-IWALESIN-XXX` (e.g., `2026-IWALESIN-001`)
- Search and filter members
- View member financial summary

### 2. Approval System (Highest Member Only)
- Review pending member additions
- Approve/reject member updates
- Approve/reject member deletions
- Approve/reject loan applications

### 3. Loan Management
- View all loan requests
- Process loan applications
- Track loan status
- Approve disbursements (highest member)

### 4. Announcements
- Create general announcements
- Schedule meetings
- Urgent notifications
- Event announcements

### 5. Events Management
- Create events (meetings, training, social)
- Set date, time, and location
- Track attendees
- Event categorization

### 6. Data Export
- Export members data
- Export transactions
- Export loans, savings, shares
- Formats: CSV, Excel, PDF

## Project Structure

```
iwalesin-backend/
├── app/
│   ├── dashboard/
│   │   ├── approvals/      # Approval management
│   │   ├── announcements/  # Announcements
│   │   ├── events/         # Events
│   │   ├── exports/        # Data export
│   │   ├── loans/          # Loans
│   │   ├── members/        # Members
│   │   ├── layout.tsx      # Dashboard layout
│   │   └── page.tsx        # Dashboard home
│   ├── login/              # Login page
│   ├── layout.tsx          # Root layout
│   ├── page.tsx            # Landing page
│   └── globals.css         # Global styles
├── components/
│   ├── Sidebar.tsx         # Navigation
│   ├── ProtectedRoute.tsx  # Auth guard
│   ├── AddAnnouncementModal.tsx
│   └── AddMemberModal.tsx
├── lib/
│   └── api.ts              # API client
├── utils/
│   ├── auth.ts             # Auth utilities
│   ├── cardNumber.ts       # Card number generation
│   └── export.ts           # Export utilities
├── types/
│   └── index.ts            # TypeScript types
├── .env.local              # Environment variables
├── package.json
├── tailwind.config.ts
├── tsconfig.json
└── next.config.js
```

## Card Number System

### Format
`YEAR-IWALESIN-XXX`

### Examples
- First member in 2026: `2026-IWALESIN-001`
- Second member in 2026: `2026-IWALESIN-002`
- 100th member in 2026: `2026-IWALESIN-100`

### Generation Logic
```typescript
const year = new Date().getFullYear();
const memberCount = existingMembers.length + 1;
const cardNumber = `${year}-IWALESIN-${String(memberCount).padStart(3, '0')}`;
```

## Role-Based Access

### Senior Member Can:
✅ Add new members
✅ View all members
✅ Create announcements
✅ Create events
✅ Submit loan applications
✅ Export data
❌ Cannot approve actions

### Highest Member Can:
✅ All senior member permissions
✅ Approve/reject member additions
✅ Approve/reject member updates
✅ Approve/reject member deletions
✅ Approve/reject loan disbursements
✅ Final authority on all actions

## API Integration

The app expects these endpoints:

### Authentication
- `POST /api/admin/login`

### Members
- `GET /api/members`
- `POST /api/members`
- `PUT /api/members/:id`
- `DELETE /api/members/:id`

### Approvals
- `GET /api/approvals`
- `POST /api/approvals/:id/approve`
- `POST /api/approvals/:id/reject`

### Loans
- `GET /api/loans`
- `POST /api/loans`
- `PUT /api/loans/:id/approve`

### Announcements
- `GET /api/announcements`
- `POST /api/announcements`
- `PUT /api/announcements/:id`
- `DELETE /api/announcements/:id`

### Events
- `GET /api/events`
- `POST /api/events`
- `PUT /api/events/:id`
- `DELETE /api/events/:id`

### Exports
- `GET /api/exports/:type`

## Troubleshooting

### Port Already in Use
```bash
# Kill process on port 3000
npx kill-port 3000
# Or use different port
npm run dev -- -p 3001
```

### API Connection Issues
- Verify backend is running
- Check NEXT_PUBLIC_API_URL in .env.local
- Check browser console for CORS errors

### Build Errors
```bash
# Clear cache and rebuild
rm -rf .next
npm run build
```

### Authentication Issues
- Clear browser localStorage
- Check JWT token expiration
- Verify API credentials

## Development Tips

1. **Hot Reload**: Changes auto-reload in dev mode
2. **TypeScript**: Use types from `types/index.ts`
3. **API Client**: Use `lib/api.ts` for all API calls
4. **Auth**: Use `utils/auth.ts` for auth operations
5. **Styling**: Use Tailwind CSS classes

## Production Deployment

### Vercel (Recommended)
```bash
npm install -g vercel
vercel
```

### Docker
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

### Environment Variables for Production
```env
NEXT_PUBLIC_API_URL=https://your-api-domain.com/api
```

## Support

For issues or questions:
1. Check API_INTEGRATION.md
2. Review browser console
3. Check network tab for API errors
4. Verify environment variables
