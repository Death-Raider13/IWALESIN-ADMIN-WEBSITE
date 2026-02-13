# Demo Credentials

## Hardcoded Login Credentials

The application includes hardcoded credentials for testing and demonstration purposes.

### Highest Member Account
- **Email**: `highest@iwalesin.com`
- **Password**: `highest123`
- **Role**: admin
- **Name**: Chief Administrator
- **Phone**: +234 800 000 0001

**Permissions:**
- ✅ Add new members
- ✅ View all members
- ✅ Create announcements
- ✅ Create events
- ✅ Submit loan applications
- ✅ Export data
- ✅ **Approve/reject member additions**
- ✅ **Approve/reject member updates**
- ✅ **Approve/reject member deletions**
- ✅ **Approve/reject loan disbursements**
- ✅ **Access to Approvals page**

### Senior Member Account
- **Email**: `senior@iwalesin.com`
- **Password**: `senior123`
- **Role**: SENIOR_MEMBER
- **Name**: Senior Member
- **Phone**: +234 800 000 0002

**Permissions:**
- ✅ Add new members
- ✅ View all members
- ✅ Create announcements
- ✅ Create events
- ✅ Submit loan applications
- ✅ Export data
- ❌ Cannot approve actions
- ❌ No access to Approvals page

## Testing Workflows

### Test as Highest Member
1. Login with `highest@iwalesin.com` / `highest123`
2. Navigate to all pages including Approvals
3. Test approval/rejection workflows
4. Verify full access to all features

### Test as Senior Member
1. Login with `senior@iwalesin.com` / `senior123`
2. Verify Approvals page is not visible in sidebar
3. Test member addition, announcements, events
4. Verify cannot access `/dashboard/approvals` directly

## Quick Fill Buttons

The login page includes "Fill" buttons next to each demo credential for easy testing:
- Click "Fill" next to Highest Member to auto-fill those credentials
- Click "Fill" next to Senior Member to auto-fill those credentials

## Production Note

⚠️ **Important**: These hardcoded credentials are for development and testing only. 

For production deployment:
1. Remove or disable hardcoded credentials
2. Implement proper backend authentication
3. Use environment variables for admin accounts
4. Enable the API authentication code in `app/login/page.tsx`

## Switching to API Authentication

To enable real API authentication, uncomment this section in `app/login/page.tsx`:

```typescript
// const response = await api.post("/admin/login", formData);
// const { token, user } = response.data;
// setAuthToken(token);
// setAdminUser(user);
// toast.success("Login successful!");
// router.push("/dashboard");
```

And remove or comment out the hardcoded credential check.
