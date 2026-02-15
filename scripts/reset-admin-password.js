const admin = require('firebase-admin');

// Initialize Firebase Admin
const serviceAccount = {
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'iwalesin-cooperative',
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
  privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
};

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: serviceAccount.projectId,
});

const auth = admin.auth();

async function resetPassword(email, newPassword) {
  try {
    console.log(`🔄 Resetting password for: ${email}`);
    
    const user = await auth.getUserByEmail(email);
    
    await auth.updateUser(user.uid, {
      password: newPassword,
    });
    
    console.log(`✅ Password reset successfully!`);
    console.log(`   Email: ${email}`);
    console.log(`   New Password: ${newPassword}`);
    console.log(`\n⚠️  Please share this password securely with the admin.`);
    
    process.exit(0);
  } catch (error) {
    console.error(`❌ Error:`, error.message);
    process.exit(1);
  }
}

// Change these values
const ADMIN_EMAIL = 'senior@iwalesin.com'; // Change to the admin's email
const NEW_PASSWORD = 'NewPassword@2026!';    // Change to desired password

resetPassword(ADMIN_EMAIL, NEW_PASSWORD);