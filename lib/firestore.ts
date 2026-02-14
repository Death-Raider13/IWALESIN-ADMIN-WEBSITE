import { adminDb } from './firebase';
import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  limit,
  Timestamp,
  QueryConstraint
} from 'firebase/firestore';
import { db } from './firebase-client';

// ==================== USERS ====================

export async function getAllUsers() {
  const usersSnapshot = await adminDb.collection('users').get();
  return usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

export async function getUserById(userId: string) {
  const userDoc = await adminDb.collection('users').doc(userId).get();
  if (!userDoc.exists) return null;
  return { id: userDoc.id, ...userDoc.data() };
}

export async function getUserByCardNumber(cardNumber: string): Promise<{ id: string; email: string; [key: string]: any } | null> {
  try {
    console.log('[getUserByCardNumber] Searching for card number:', cardNumber);
    const snapshot = await adminDb
      .collection('users')
      .where('cardNumber', '==', cardNumber)
      .limit(1)
      .get();
    
    console.log('[getUserByCardNumber] Query completed. Empty:', snapshot.empty, 'Size:', snapshot.size);
    
    if (snapshot.empty) {
      console.log('[getUserByCardNumber] No user found with card number:', cardNumber);
      return null;
    }
    
    const doc = snapshot.docs[0];
    const userData = { id: doc.id, ...doc.data() } as { id: string; email: string; [key: string]: any };
    console.log('[getUserByCardNumber] Found user:', userData.email, 'ID:', userData.id);
    return userData;
  } catch (error) {
    console.error('[getUserByCardNumber] Error:', error);
    throw error;
  }
}

export async function createUser(userData: any) {
  const docRef = await adminDb.collection('users').add({
    ...userData,
    dateJoined: Timestamp.now(),
    status: 'active',
    role: userData.role || 'member',
    savingsBalance: 0,
    sharesBalance: 0,
    loanBalance: 0,
    depositsBalance: 0,
  });
  
  return docRef.id;
}

export async function updateUser(userId: string, updates: any) {
  await adminDb.collection('users').doc(userId).update(updates);
}

export async function deleteUser(userId: string) {
  await adminDb.collection('users').doc(userId).delete();
}

// ==================== TRANSACTIONS ====================

export async function getAllTransactions() {
  const snapshot = await adminDb
    .collection('transactions')
    .orderBy('date', 'desc')
    .get();
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

export async function getTransactionsByUser(userId: string) {
  const snapshot = await adminDb
    .collection('transactions')
    .where('userId', '==', userId)
    .orderBy('date', 'desc')
    .get();
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

export async function getPendingTransactions() {
  const snapshot = await adminDb
    .collection('transactions')
    .where('status', '==', 'pending')
    .orderBy('date', 'desc')
    .get();
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

export async function approveTransaction(transactionId: string, adminId: string) {
  await adminDb.collection('transactions').doc(transactionId).update({
    status: 'approved',
    approvedBy: adminId,
    approvedAt: Timestamp.now(),
  });
}

export async function rejectTransaction(transactionId: string, adminId: string) {
  await adminDb.collection('transactions').doc(transactionId).update({
    status: 'rejected',
    approvedBy: adminId,
    approvedAt: Timestamp.now(),
  });
}

// ==================== ANNOUNCEMENTS ====================

export async function getAllAnnouncements() {
  const snapshot = await adminDb
    .collection('announcements')
    .orderBy('createdAt', 'desc')
    .get();
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

export async function createAnnouncement(data: any, adminId: string) {
  const docRef = await adminDb.collection('announcements').add({
    ...data,
    createdBy: adminId,
    createdAt: Timestamp.now(),
  });
  return docRef.id;
}

export async function updateAnnouncement(announcementId: string, updates: any) {
  await adminDb.collection('announcements').doc(announcementId).update(updates);
}

export async function deleteAnnouncement(announcementId: string) {
  await adminDb.collection('announcements').doc(announcementId).delete();
}

// ==================== EVENTS ====================

export async function getAllEvents() {
  const snapshot = await adminDb
    .collection('events')
    .orderBy('date', 'asc')
    .get();
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

export async function createEvent(data: any, adminId: string) {
  const docRef = await adminDb.collection('events').add({
    ...data,
    createdBy: adminId,
    createdAt: Timestamp.now(),
  });
  return docRef.id;
}

export async function updateEvent(eventId: string, updates: any) {
  await adminDb.collection('events').doc(eventId).update(updates);
}

export async function deleteEvent(eventId: string) {
  await adminDb.collection('events').doc(eventId).delete();
}

// ==================== LOANS ====================

export async function getAllLoans() {
  const snapshot = await adminDb
    .collection('loans')
    .orderBy('requestDate', 'desc')
    .get();
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

export async function getPendingLoans() {
  const snapshot = await adminDb
    .collection('loans')
    .where('status', '==', 'pending')
    .orderBy('requestDate', 'desc')
    .get();
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

export async function approveLoan(loanId: string, adminId: string) {
  const loanDoc = await adminDb.collection('loans').doc(loanId).get();
  const loanData = loanDoc.data();
  
  if (!loanData) throw new Error('Loan not found');
  
  const dueDate = new Date();
  dueDate.setMonth(dueDate.getMonth() + loanData.duration);
  
  await adminDb.collection('loans').doc(loanId).update({
    status: 'approved',
    approvedBy: adminId,
    approvedDate: Timestamp.now(),
    dueDate: Timestamp.fromDate(dueDate),
  });
}

export async function rejectLoan(loanId: string, adminId: string) {
  await adminDb.collection('loans').doc(loanId).update({
    status: 'rejected',
    approvedBy: adminId,
    approvedDate: Timestamp.now(),
  });
}

// ==================== DEPOSITS ====================

export async function getAllDeposits() {
  const snapshot = await adminDb
    .collection('deposits')
    .orderBy('date', 'desc')
    .get();
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

export async function getPendingDeposits() {
  const snapshot = await adminDb
    .collection('deposits')
    .where('status', '==', 'pending')
    .orderBy('date', 'desc')
    .get();
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
}

export async function approveDeposit(depositId: string, adminId: string) {
  await adminDb.collection('deposits').doc(depositId).update({
    status: 'approved',
    approvedBy: adminId,
    approvedAt: Timestamp.now(),
  });
}

export async function rejectDeposit(depositId: string, adminId: string) {
  await adminDb.collection('deposits').doc(depositId).update({
    status: 'rejected',
    approvedBy: adminId,
    approvedAt: Timestamp.now(),
  });
}
