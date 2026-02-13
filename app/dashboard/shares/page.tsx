'use client';

import { useState, useEffect } from 'react';
import { FaDownload, FaCheck, FaTimes, FaCoins, FaSpinner } from 'react-icons/fa';
import toast from 'react-hot-toast';
import { auth, db } from '@/lib/firebase-client';
import {
  collection,
  getDocs,
  doc,
  updateDoc,
  getDoc,
  setDoc,
  Timestamp,
  query,
  orderBy,
  where,
} from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { getAdminUser } from '@/utils/auth';

interface SharesDeposit {
  id: string;
  userId: string;
  memberId: string;
  memberName?: string;
  cardNumber?: string;
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  date: string;
  receiptUrl?: string;
  approvedBy?: string;
  approvedAt?: string;
  source?: 'savings_split' | 'direct';
}

export default function SharesPage() {
  const [deposits, setDeposits] = useState<SharesDeposit[]>([]);
  const [members, setMembers] = useState<Map<string, any>>(new Map());
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>(
    'pending'
  );
  const [loading, setLoading] = useState(true);
  const [authReady, setAuthReady] = useState(false);
  const [approving, setApproving] = useState<string | null>(null);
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
      fetchDeposits();
      fetchMembers();
    }
  }, [authReady]);

  const fetchMembers = async () => {
    try {
      const membersSnapshot = await getDocs(collection(db, 'users'));
      const membersMap = new Map();
      membersSnapshot.docs.forEach((doc) => {
        membersMap.set(doc.id, doc.data());
      });
      setMembers(membersMap);
    } catch (error) {
      console.error('Error fetching members:', error);
    }
  };

  const fetchDeposits = async () => {
    try {
      // Get all savings deposits (shares come from the 70/30 split)
      // Remove orderBy to avoid composite index requirement
      const savingsQuery = query(
        collection(db, 'deposits'),
        where('type', '==', 'savings')
      );
      const snapshot = await getDocs(savingsQuery);
      
      // Process deposits and fetch member names if needed
      const data = await Promise.all(
        snapshot.docs.map(async (docSnapshot) => {
          const data = docSnapshot.data();
          let memberName = data.memberName || 'Unknown Member';
          let cardNumber = data.cardNumber || '';
          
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
                // Also get card number if missing
                if (!cardNumber && userData.cardNumber) {
                  cardNumber = userData.cardNumber;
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
            cardNumber,
            amount: (data.amount || 0) * 0.3, // Show only the shares portion (30%)
            date: data.date?.toDate?.()?.toISOString() || new Date().toISOString(),
            approvedAt: data.approvedAt?.toDate?.()?.toISOString(),
            source: 'savings_split',
          };
        })
      );
      
      // Sort in memory
      const sortedData = data.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()) as SharesDeposit[];
      
      setDeposits(sortedData);
    } catch (error) {
      console.error('Error fetching share deposits:', error);
      toast.error('Failed to load shares deposits');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (deposit: SharesDeposit) => {
    if (
      !confirm(
        `Approve ₦${deposit.amount.toFixed(2)} shares contribution from this member?`
      )
    ) {
      return;
    }

    setApproving(deposit.id);
    try {
      console.log('Approving shares deposit:', deposit);
      console.log('Member ID:', deposit.memberId);
      console.log('User ID:', deposit.userId);

      // Try to get user by memberId first (Firestore document ID)
      let userRef = doc(db, 'users', deposit.memberId);
      let userSnap = await getDoc(userRef);
      
      // If not found by memberId, try to find by userId (Firebase Auth UID)
      if (!userSnap.exists() && deposit.memberId !== deposit.userId) {
        console.log('User not found by memberId, trying userId:', deposit.userId);
        const usersQuery = query(collection(db, 'users'), where('uid', '==', deposit.userId));
        const usersSnapshot = await getDocs(usersQuery);
        
        if (!usersSnapshot.empty) {
          userRef = doc(db, 'users', usersSnapshot.docs[0].id);
          userSnap = usersSnapshot.docs[0];
          console.log('Found user by userId:', usersSnapshot.docs[0].id);
        }
      }
      
      if (!userSnap.exists()) {
        console.error('User not found. Deposit:', deposit);
        toast.error(`User not found. MemberId: ${deposit.memberId}`);
        return;
      }

      const userData = userSnap.data();
      console.log('Current user data:', userData);
      
      const currentShares = userData.sharesBalance || 0;

      console.log('Updating shares balance:', {
        currentShares,
        newShares: currentShares + deposit.amount,
      });

      // Update deposit status
      const depositRef = doc(db, 'deposits', deposit.id);
      await updateDoc(depositRef, {
        status: 'approved',
        approvedBy: adminUser?.id || 'admin',
        approvedAt: Timestamp.now(),
      });

      // Update user document with new shares balance
      await updateDoc(userRef, {
        sharesBalance: currentShares + deposit.amount,
      });

      console.log('Shares balance updated successfully');
      toast.success(`Approved! Added ₦${deposit.amount.toFixed(2)} to member's shares`);
      fetchDeposits();
    } catch (error) {
      console.error('Error approving deposit:', error);
      toast.error(`Failed to approve deposit: ${error}`);
    } finally {
      setApproving(null);
    }
  };

  const handleReject = async (deposit: SharesDeposit) => {
    const reason = prompt('Please provide a reason for rejection:');
    if (!reason) return;

    setApproving(deposit.id);
    try {
      const depositRef = doc(db, 'deposits', deposit.id);
      await updateDoc(depositRef, {
        status: 'rejected',
        approvedBy: adminUser?.id || 'admin',
        approvedAt: Timestamp.now(),
        rejectionReason: reason,
      });
      toast.success('Deposit rejected');
      fetchDeposits();
    } catch (error) {
      console.error('Error rejecting deposit:', error);
      toast.error('Failed to reject deposit');
    } finally {
      setApproving(null);
    }
  };

  const filteredDeposits = deposits.filter((d) => {
    if (filter !== 'all' && d.status !== filter) return false;
    return true;
  });

  const totalSharesValue = filteredDeposits.reduce((sum, d) => sum + d.amount, 0);
  const pendingSharesValue = deposits
    .filter((d) => d.status === 'pending')
    .reduce((sum, d) => sum + d.amount, 0);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <div className="text-center">
          <FaSpinner className="text-4xl text-blue-600 animate-spin mx-auto mb-4" />
          <p>Loading shares data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <FaCoins className="text-2xl text-purple-600" />
            <h1 className="text-3xl font-bold text-gray-900">Shares Management</h1>
          </div>
          <p className="text-gray-600">
            Monitor member share contributions from savings deposits (30% of each approved savings deposit).
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white p-6 rounded-lg shadow">
            <p className="text-gray-600 text-sm mb-2">Total Contributions</p>
            <p className="text-2xl font-bold text-gray-900">{deposits.length}</p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <p className="text-gray-600 text-sm mb-2">Pending Approval</p>
            <p className="text-2xl font-bold text-yellow-600">
              {deposits.filter((d) => d.status === 'pending').length}
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <p className="text-gray-600 text-sm mb-2">Pending Amount</p>
            <p className="text-2xl font-bold text-yellow-600">
              ₦{pendingSharesValue.toFixed(2)}
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow">
            <p className="text-gray-600 text-sm mb-2">Approved</p>
            <p className="text-2xl font-bold text-green-600">
              {deposits.filter((d) => d.status === 'approved').length}
            </p>
          </div>
        </div>

        {/* Info Box */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <p className="text-blue-900 text-sm">
            <strong>ℹ️ Note:</strong> Shares are automatically created from savings deposits (30% of each deposit).
            When a member deposits ₦1000 in savings, ₦300 is allocated to shares. Approving here confirms the
            share allocation.
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 mb-6">
          {(['all', 'pending', 'approved', 'rejected'] as const).map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded-lg font-medium transition ${
                filter === status
                  ? 'bg-purple-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>

        {/* Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-100 border-b">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                    Member
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                    Shares Amount
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                    Original Deposit
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                    Receipt
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredDeposits.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center">
                      <p className="text-gray-500">
                        {filter === 'pending'
                          ? 'No pending share contributions'
                          : 'No shares data found'}
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredDeposits.map((deposit) => (
                    <tr key={deposit.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {new Date(deposit.date).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        <div>
                          <p className="font-medium">{deposit.memberName || 'Unknown Member'}</p>
                          {deposit.cardNumber && (
                            <p className="text-xs text-gray-500">Card: {deposit.cardNumber}</p>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm font-semibold text-purple-600">
                        ₦{deposit.amount.toFixed(2)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        ₦{(deposit.amount * 3.33).toFixed(2)}
                        <span className="text-xs text-gray-500 ml-1">(30% of total)</span>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        {deposit.receiptUrl ? (
                          <a
                            href={deposit.receiptUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 flex items-center gap-1"
                          >
                            <FaDownload size={14} />
                            View
                          </a>
                        ) : (
                          <span className="text-gray-400">No receipt</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            deposit.status === 'pending'
                              ? 'bg-yellow-100 text-yellow-800'
                              : deposit.status === 'approved'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {deposit.status.charAt(0).toUpperCase() +
                            deposit.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        {deposit.status === 'pending' ? (
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleApprove(deposit)}
                              disabled={approving === deposit.id}
                              className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 flex items-center gap-1"
                            >
                              {approving === deposit.id ? (
                                <FaSpinner className="animate-spin" />
                              ) : (
                                <FaCheck size={14} />
                              )}
                              Approve
                            </button>
                            <button
                              onClick={() => handleReject(deposit)}
                              disabled={approving === deposit.id}
                              className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50 flex items-center gap-1"
                            >
                              {approving === deposit.id ? (
                                <FaSpinner className="animate-spin" />
                              ) : (
                                <FaTimes size={14} />
                              )}
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-gray-400">No actions</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
