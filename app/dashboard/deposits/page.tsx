'use client';

import { useState, useEffect } from 'react';
import { FaDownload, FaCheck, FaTimes, FaMoneyBillWave, FaArrowUp, FaArrowDown } from 'react-icons/fa';
import toast from 'react-hot-toast';
import { auth, db } from '@/lib/firebase-client';
import { collection, getDocs, doc, updateDoc, setDoc, getDoc, Timestamp, query, orderBy, where } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { getAdminUser } from '@/utils/auth';

interface DepositTransaction {
  id: string;
  memberId: string;
  memberName: string;
  cardNumber: string;
  amount: number;
  type: 'deposit' | 'withdrawal' | 'savings' | 'shares' | 'deposits';
  status: 'pending' | 'completed' | 'rejected';
  date: string;
  receiptUrl?: string;
  notes?: string;
  processedBy?: string;
  processedAt?: string;
}

export default function DepositsPage() {
  const [transactions, setTransactions] = useState<DepositTransaction[]>([]);
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed' | 'rejected'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'deposit' | 'withdrawal' | 'savings' | 'shares' | 'deposits'>('all');
  const [loading, setLoading] = useState(true);
  const [authReady, setAuthReady] = useState(false);
  const adminUser = getAdminUser();

  // Wait for auth state to be restored before fetching data
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthReady(true);
      if (!user) {
        // User is not authenticated, redirect to login
        window.location.href = '/login';
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (authReady) {
      fetchTransactions();
    }
  }, [authReady]);

  const fetchTransactions = async () => {
    try {
      const depositsQuery = query(collection(db, "deposits"), orderBy("date", "desc"));
      const depositsSnapshot = await getDocs(depositsQuery);
      const depositsData = await Promise.all(
        depositsSnapshot.docs.map(async (docSnapshot) => {
          const data = docSnapshot.data();
          let memberName = data.memberName || 'Unknown Member';
          
          // If memberName is "Unknown Member" or empty, try to fetch from users collection
          if (!memberName || memberName === 'Unknown Member') {
            try {
              // Try to get user by memberId first
              let userDoc = await getDoc(doc(db, "users", data.memberId));
              
              // If not found, try to find by userId
              if (!userDoc.exists() && data.userId) {
                const usersQuery = query(collection(db, "users"), where("uid", "==", data.userId));
                const usersSnapshot = await getDocs(usersQuery);
                if (!usersSnapshot.empty) {
                  userDoc = usersSnapshot.docs[0];
                }
              }
              
              if (userDoc.exists()) {
                const userData = userDoc.data();
                // Try different name field combinations
                if (userData.fullName) {
                  memberName = userData.fullName;
                } else if (userData.name) {
                  memberName = userData.name;
                } else if (userData.firstName || userData.lastName) {
                  memberName = `${userData.firstName || ''} ${userData.lastName || ''}`.trim();
                }
              }
            } catch (error) {
              console.error('Error fetching user name:', error);
            }
          }
          
          return {
            id: docSnapshot.id,
            ...data,
            memberName,
            date: data.date?.toDate?.()?.toISOString() || new Date().toISOString(),
            processedAt: data.processedAt?.toDate?.()?.toISOString(),
          };
        })
      );
      setTransactions(depositsData as DepositTransaction[]);
    } catch (error) {
      console.error("Error fetching deposits:", error);
      toast.error('Failed to load transactions');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (transactionId: string) => {
    if (!confirm('Are you sure you want to approve this transaction?')) {
      return;
    }

    try {
      // Get the transaction details
      const transaction = transactions.find(t => t.id === transactionId);
      if (!transaction) {
        toast.error('Transaction not found');
        return;
      }

      console.log('Approving transaction:', transaction);
      console.log('Member ID:', transaction.memberId);

      // Update deposit status
      const transactionRef = doc(db, "deposits", transactionId);
      await updateDoc(transactionRef, {
        status: "completed",
        processedBy: adminUser?.id || "admin",
        processedAt: Timestamp.now(),
      });

      // Find user by memberId (which is the Firestore document ID)
      let userRef = doc(db, "users", transaction.memberId);
      let userDoc = await getDoc(userRef);
      
      // If not found by memberId, try to find by userId (Firebase Auth UID)
      if (!userDoc.exists() && transaction.memberId !== (transaction as any).userId) {
        console.log('User not found by memberId, trying userId:', (transaction as any).userId);
        const usersQuery = query(collection(db, "users"), where("uid", "==", (transaction as any).userId));
        const usersSnapshot = await getDocs(usersQuery);
        
        if (!usersSnapshot.empty) {
          userRef = doc(db, "users", usersSnapshot.docs[0].id);
          userDoc = usersSnapshot.docs[0];
          console.log('Found user by userId:', usersSnapshot.docs[0].id);
        }
      }
      
      if (!userDoc.exists()) {
        console.error('User not found. Transaction:', transaction);
        toast.error(`User not found. MemberId: ${transaction.memberId}`);
        return;
      }

      const userData = userDoc.data();
      console.log('Current user data:', userData);
      
      let currentSavings = userData.savingsBalance || 0;
      let currentShares = userData.sharesBalance || 0;
      let currentDeposits = userData.depositsBalance || 0;

      // Calculate new balances based on transaction type
      const updates: any = {};

      if (transaction.type === 'savings') {
        // 70% to savings, 30% to shares
        updates.savingsBalance = currentSavings + (transaction.amount * 0.7);
        updates.sharesBalance = currentShares + (transaction.amount * 0.3);
        console.log('Savings split - 70% to savings, 30% to shares:', updates);
      } else if (transaction.type === 'shares') {
        updates.sharesBalance = currentShares + transaction.amount;
        console.log('Adding to shares:', updates);
      } else if (transaction.type === 'deposit' || transaction.type === 'deposits') {
        updates.depositsBalance = currentDeposits + transaction.amount;
        console.log('Adding to deposits:', updates);
      } else if (transaction.type === 'withdrawal') {
        updates.depositsBalance = Math.max(0, currentDeposits - transaction.amount);
        console.log('Subtracting from deposits:', updates);
      }

      // Update the user document
      await updateDoc(userRef, updates);
      console.log('Balance updated successfully');

      toast.success('Transaction approved and balance updated successfully');
      fetchTransactions();
    } catch (error) {
      console.error("Error approving transaction:", error);
      toast.error(`Failed to approve transaction: ${error}`);
    }
  };

  const handleReject = async (transactionId: string) => {
    const reason = prompt('Please provide a reason for rejection:');
    if (!reason) return;

    try {
      const transactionRef = doc(db, "deposits", transactionId);
      await updateDoc(transactionRef, {
        status: "rejected",
        processedBy: adminUser?.id || "admin",
        processedAt: Timestamp.now(),
        rejectionReason: reason,
      });
      toast.success('Transaction rejected');
      fetchTransactions();
    } catch (error) {
      console.error("Error rejecting transaction:", error);
      toast.error('Failed to reject transaction');
    }
  };

  const filteredTransactions = transactions.filter(t => {
    if (filter !== 'all' && t.status !== filter) return false;
    if (typeFilter !== 'all' && t.type !== typeFilter) return false;
    return true;
  });

  // Calculate statistics
  const stats = {
    totalDeposits: transactions
      .filter(t => t.type === 'deposit' && t.status === 'completed')
      .reduce((sum, t) => sum + t.amount, 0),
    totalWithdrawals: transactions
      .filter(t => t.type === 'withdrawal' && t.status === 'completed')
      .reduce((sum, t) => sum + t.amount, 0),
    pendingDeposits: transactions.filter(t => t.type === 'deposit' && t.status === 'pending').length,
    pendingWithdrawals: transactions.filter(t => t.type === 'withdrawal' && t.status === 'pending').length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading deposits...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Deposits Management</h1>
          <p className="text-gray-600 mt-1">Manage member deposits and withdrawals</p>
        </div>
        <button className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 flex items-center gap-2">
          <FaDownload />
          <span>Export</span>
        </button>
      </div>

      {/* Info Banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <div className="flex items-start gap-3">
          <div className="text-blue-600 text-xl">💡</div>
          <div>
            <h3 className="font-semibold text-blue-900 mb-1">About Deposits</h3>
            <p className="text-sm text-blue-800">
              Deposits are personal funds that members can withdraw anytime. They do NOT count towards loan eligibility. 
              Only Savings and Shares count for loans.
            </p>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-lg p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium opacity-90">Total Deposits</h3>
            <FaArrowDown className="text-2xl opacity-80" />
          </div>
          <p className="text-3xl font-bold">₦{stats.totalDeposits.toLocaleString()}</p>
          <p className="text-xs mt-2 opacity-80">Completed deposits</p>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg shadow-lg p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium opacity-90">Total Withdrawals</h3>
            <FaArrowUp className="text-2xl opacity-80" />
          </div>
          <p className="text-3xl font-bold">₦{stats.totalWithdrawals.toLocaleString()}</p>
          <p className="text-xs mt-2 opacity-80">Completed withdrawals</p>
        </div>

        <div className="bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-lg shadow-lg p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium opacity-90">Pending Deposits</h3>
            <FaMoneyBillWave className="text-2xl opacity-80" />
          </div>
          <p className="text-3xl font-bold">{stats.pendingDeposits}</p>
          <p className="text-xs mt-2 opacity-80">Awaiting verification</p>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg shadow-lg p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium opacity-90">Pending Withdrawals</h3>
            <FaMoneyBillWave className="text-2xl opacity-80" />
          </div>
          <p className="text-3xl font-bold">{stats.pendingWithdrawals}</p>
          <p className="text-xs mt-2 opacity-80">Awaiting processing</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="flex flex-wrap gap-3 mb-4">
          <div className="flex gap-2">
            <span className="text-sm font-medium text-gray-700 self-center">Status:</span>
            {['all', 'pending', 'completed', 'rejected'].map((status) => (
              <button
                key={status}
                onClick={() => setFilter(status as any)}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  filter === status
                    ? 'bg-green-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <span className="text-sm font-medium text-gray-700 self-center">Type:</span>
            {['all', 'deposit', 'withdrawal'].map((type) => (
              <button
                key={type}
                onClick={() => setTypeFilter(type as any)}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  typeFilter === type
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Transactions List */}
      <div className="grid grid-cols-1 gap-4">
        {filteredTransactions.map((transaction) => (
          <div key={transaction.id} className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
            <div className="flex justify-between items-start mb-4">
              <div className="flex items-start gap-4">
                <div className={`p-3 rounded-full ${
                  transaction.type === 'deposit' 
                    ? 'bg-green-100' 
                    : 'bg-orange-100'
                }`}>
                  {transaction.type === 'deposit' ? (
                    <FaArrowDown className={`text-xl ${
                      transaction.type === 'deposit' ? 'text-green-600' : 'text-orange-600'
                    }`} />
                  ) : (
                    <FaArrowUp className="text-xl text-orange-600" />
                  )}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-800">{transaction.memberName}</h3>
                  <p className="text-sm text-gray-500">Card: {transaction.cardNumber}</p>
                  <p className="text-sm text-gray-500 mt-1">
                    {new Date(transaction.date).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className={`text-2xl font-bold ${
                  transaction.type === 'deposit' ? 'text-green-600' : 'text-orange-600'
                }`}>
                  {transaction.type === 'deposit' ? '+' : '-'}₦{transaction.amount.toLocaleString()}
                </p>
                <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold mt-2 ${
                  transaction.status === 'pending'
                    ? 'bg-yellow-100 text-yellow-800'
                    : transaction.status === 'completed'
                    ? 'bg-green-100 text-green-800'
                    : 'bg-red-100 text-red-800'
                }`}>
                  {transaction.status.charAt(0).toUpperCase() + transaction.status.slice(1)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-4 text-sm text-gray-600 mb-4">
              <span className={`px-3 py-1 rounded-full font-medium ${
                transaction.type === 'deposit'
                  ? 'bg-green-50 text-green-700'
                  : 'bg-orange-50 text-orange-700'
              }`}>
                {transaction.type === 'deposit' ? 'Deposit' : 'Withdrawal'}
              </span>
            </div>

            {transaction.receiptUrl && (
              <div className="mb-4">
                <a
                  href={transaction.receiptUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 text-sm flex items-center gap-2"
                >
                  <span>📎</span>
                  View Payment Receipt
                </a>
              </div>
            )}

            {transaction.processedBy && (
              <div className="mb-4 p-3 bg-gray-50 rounded-lg text-sm">
                <p className="text-gray-600">
                  Processed by <span className="font-semibold">{transaction.processedBy}</span> on{' '}
                  {new Date(transaction.processedAt!).toLocaleDateString()}
                </p>
              </div>
            )}

            {transaction.status === 'pending' && (
              <div className="flex justify-end gap-3 pt-4 border-t">
                <button
                  onClick={() => handleReject(transaction.id)}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center gap-2 transition-colors"
                >
                  <FaTimes />
                  <span>Reject</span>
                </button>
                <button
                  onClick={() => handleApprove(transaction.id)}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2 transition-colors"
                >
                  <FaCheck />
                  <span>Approve</span>
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {filteredTransactions.length === 0 && (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <div className="text-gray-400 text-6xl mb-4">💰</div>
          <p className="text-gray-600 text-lg font-medium">No transactions found</p>
          <p className="text-gray-500 text-sm mt-2">
            {filter !== 'all' || typeFilter !== 'all'
              ? 'Try adjusting your filters'
              : 'No deposit or withdrawal transactions yet'}
          </p>
        </div>
      )}
    </div>
  );
}
