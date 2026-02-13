/**
 * Script to create admin accounts in Firebase
 * Run with: node scripts/create-admin-accounts.js
 */

const admin = require('firebase-admin');
const path = require('path');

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
const db = admin.firestore();

async function createAdminAccount(accountData) {
  try {
    console.log(`\n📝 Creating account: ${accountData.fullName}...`);
    
    // Create authentication user
    let userRecord;
    try {
      userRecord = await auth.createUser({
        email: accountData.email,
        password: accountData.password,
        displayName: accountData.fullName,
      });
      console.log(`✅ Authentication user created: ${userRecord.uid}`);
    } catch (error) {
      if (error.code === 'auth/email-already-exists') {
        console.log(`⚠️  User already exists, fetching existing user...`);
        userRecord = await auth.getUserByEmail(accountData.email);
        console.log(`✅ Found existing user: ${userRecord.uid}`);
      } else {
        throw error;
      }
    }

    // Create Firestore document
    const userDoc = {
      cardNumber: accountData.cardNumber,
      fullName: accountData.fullName,
      email: accountData.email,
      phoneNumber: accountData.phoneNumber,
      profilePhotoUrl: '',
      dateJoined: admin.firestore.FieldValue.serverTimestamp(),
      status: 'active',
      role: 'admin',
      totalSavings: 0,
      totalShares: 0,
      currentLoan: 0,
      loanRepaid: 0,
      loanRemaining: 0,
    };

    await db.collection('users').doc(userRecord.uid).set(userDoc, { merge: true });
    console.log(`✅ Firestore document created`);

    // Create balances subcollection
    await db
      .collection('users')
      .doc(userRecord.uid)
      .collection('balances')
      .doc('current')
      .set({
        savings: 0,
        shares: 0,
        loans: 0,
        deposits: 0,
      }, { merge: true });
    console.log(`✅ Balances subcollection created`);

    console.log(`\n✨ Account created successfully!`);
    console.log(`   Card Number: ${accountData.cardNumber}`);
    console.log(`   Email: ${accountData.email}`);
    console.log(`   Password: ${accountData.password}`);
    
    return {
      success: true,
      uid: userRecord.uid,
      cardNumber: accountData.cardNumber,
      email: accountData.email,
    };
  } catch (error) {
    console.error(`\n❌ Error creating account for ${accountData.fullName}:`, error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

// Admin accounts to create
const adminAccounts = [
  {
    cardNumber: 'IWL-ADMIN-001',
    fullName: 'Admin User',
    email: 'admin@iwalesin.com',
    phoneNumber: '+2348012345678',
    password: 'Admin@123',
  },
  {
    cardNumber: 'IWL-ADMIN-002',
    fullName: 'Test Member',
    email: 'test@iwalesin.com',
    phoneNumber: '+2348087654321',
    password: 'Test@123',
  },
];

async function main() {
  console.log('🚀 Starting admin account creation...\n');
  console.log('='.repeat(50));

  const results = [];
  
  for (const account of adminAccounts) {
    const result = await createAdminAccount(account);
    results.push(result);
  }

  console.log('\n' + '='.repeat(50));
  console.log('\n📊 Summary:');
  console.log(`   Total accounts: ${results.length}`);
  console.log(`   Successful: ${results.filter(r => r.success).length}`);
  console.log(`   Failed: ${results.filter(r => !r.success).length}`);
  
  console.log('\n✅ Done!\n');
  process.exit(0);
}

main().catch((error) => {
  console.error('❌ Fatal error:', error);
  process.exit(1);
});