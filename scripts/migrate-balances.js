/**
 * Migration Script: Move balances from subcollection to user document fields
 * 
 * This script migrates balance data from the old structure:
 *   users/{userId}/balances/current
 * 
 * To the new structure:
 *   users/{userId} with fields: savingsBalance, sharesBalance, loanBalance, depositsBalance
 * 
 * Run this once after deploying the new code.
 */

const admin = require('firebase-admin');
const serviceAccount = require('../serviceAccountKey.json');

// Initialize Firebase Admin
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

async function migrateBalances() {
  console.log('Starting balance migration...\n');
  
  try {
    const usersSnapshot = await db.collection('users').get();
    console.log(`Found ${usersSnapshot.size} users to process\n`);
    
    let migratedCount = 0;
    let skippedCount = 0;
    let errorCount = 0;
    
    for (const userDoc of usersSnapshot.docs) {
      const userId = userDoc.id;
      const userData = userDoc.data();
      
      try {
        // Check if user already has balance fields
        const hasBalanceFields = 
          userData.hasOwnProperty('savingsBalance') ||
          userData.hasOwnProperty('sharesBalance') ||
          userData.hasOwnProperty('loanBalance') ||
          userData.hasOwnProperty('depositsBalance');
        
        // Get balance from subcollection
        const balanceDoc = await db
          .collection('users')
          .doc(userId)
          .collection('balances')
          .doc('current')
          .get();
        
        if (!balanceDoc.exists && !hasBalanceFields) {
          // No balances anywhere, initialize to zero
          await db.collection('users').doc(userId).update({
            savingsBalance: 0,
            sharesBalance: 0,
            loanBalance: 0,
            depositsBalance: 0,
          });
          console.log(`✓ Initialized balances for user ${userId} (${userData.fullName || userData.name || 'Unknown'})`);
          migratedCount++;
        } else if (balanceDoc.exists) {
          const balances = balanceDoc.data();
          
          // Migrate from subcollection to user document
          const updates = {
            savingsBalance: balances.savings || 0,
            sharesBalance: balances.shares || 0,
            loanBalance: balances.loans || 0,
            depositsBalance: balances.deposits || 0,
          };
          
          await db.collection('users').doc(userId).update(updates);
          
          console.log(`✓ Migrated balances for user ${userId} (${userData.fullName || userData.name || 'Unknown'})`);
          console.log(`  Savings: ${updates.savingsBalance}, Shares: ${updates.sharesBalance}, Loans: ${updates.loanBalance}, Deposits: ${updates.depositsBalance}`);
          migratedCount++;
        } else {
          console.log(`- Skipped user ${userId} (already has balance fields)`);
          skippedCount++;
        }
      } catch (error) {
        console.error(`✗ Error processing user ${userId}:`, error.message);
        errorCount++;
      }
    }
    
    console.log('\n=== Migration Complete ===');
    console.log(`Total users: ${usersSnapshot.size}`);
    console.log(`Migrated: ${migratedCount}`);
    console.log(`Skipped: ${skippedCount}`);
    console.log(`Errors: ${errorCount}`);
    
    if (errorCount === 0) {
      console.log('\n✓ All users migrated successfully!');
      console.log('\nNext steps:');
      console.log('1. Test the app to ensure balances are displaying correctly');
      console.log('2. Optionally, delete the old balances subcollections');
      console.log('3. Update Firebase security rules if needed');
    }
    
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
  
  process.exit(0);
}

// Run migration
migrateBalances();
