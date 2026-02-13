'use client';

import { useEffect, useState } from 'react';
import { collection, query, where, getDocs, doc, updateDoc, getDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase-client';
import ProtectedRoute from '@/components/ProtectedRoute';

interface LoanRepayment {
  id: string;
  loanId: string;
  userId: string;
  memberName: string;
  cardNumber: string;
  amount: number;
  receiptUrl: string;
  paymentDate: any;
  status: 'pending' | 'verified' | 'rejected';
  verifiedBy?: string;
  verifiedAt?: any;
  rejectionReason?: string;
}

interface Loan {
  id: string;
  amount: number;
  totalPaid: number;
  remainingBalance: number;
  durationWeeks: number;
  purpose: string;
}

export default function RepaymentsPage() {
  return (
    <ProtectedRoute>
      <RepaymentsContent />
    </ProtectedRoute>
  );
}

function RepaymentsContent() {
  const [repayments, setRepayments] = useState<LoanRepayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'verified' | 'rejected'>('pending');
  const [selectedRepayment, setSelectedRepayment] = useState<LoanRepayment | null>(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    fetchRepayments();
  }, [filter]);

  const fetchRepayments = async () => {
    try {
      setLoading(true);
      const repaymentsRef = collection(db, 'loanRepayments');
      let q;

      if (filter === 'all') {
        q = query(repaymentsRef);
      } else {
        q = query(repaymentsRef, where('status', '==', filter));
      }

      const snapshot = await getDocs(q);
      const repaymentsData: LoanRepayment[] = [];

      for (const docSnap of snapshot.docs) {
        const data = docSnap.data();
        
        console.log('Repayment data:', data);
        
        // Try to get member details by userId first
        let userDoc = await getDoc(doc(db, 'users', data.userId));
        let userData = userDoc.data();
        
        // If not found by userId, try to find by uid field
        if (!userData) {
          console.log('User not found by userId, trying to find by uid:', data.userId);
          const usersQuery = query(collection(db, 'users'), where('uid', '==', data.userId));
          const usersSnapshot = await getDocs(usersQuery);
          
          if (!usersSnapshot.empty) {
            userData = usersSnapshot.docs[0].data();
            console.log('Found user by uid:', userData);
          }
        }

        repaymentsData.push({
          id: docSnap.id,
          loanId: data.loanId,
          userId: data.userId,
          memberName: userData?.fullName || `${userData?.firstName || ''} ${userData?.lastName || ''}`.trim() || 'Unknown Member',
          cardNumber: userData?.cardNumber || 'N/A',
          amount: data.amount,
          receiptUrl: data.receiptUrl,
          paymentDate: data.paymentDate,
          status: data.status,
          verifiedBy: data.verifiedBy,
          verifiedAt: data.verifiedAt,
          rejectionReason: data.rejectionReason,
        });
      }

      // Sort by payment date (newest first)
      repaymentsData.sort((a, b) => {
        const dateA = a.paymentDate?.toDate?.() || new Date(0);
        const dateB = b.paymentDate?.toDate?.() || new Date(0);
        return dateB.getTime() - dateA.getTime();
      });

      console.log('Fetched repayments:', repaymentsData);
      setRepayments(repaymentsData);
    } catch (error) {
      console.error('Error fetching repayments:', error);
      alert('Failed to fetch repayments');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyRepayment = async (repaymentId: string, loanId: string, amount: number) => {
    if (!confirm('Are you sure you want to verify this payment?')) return;

    try {
      setProcessing(true);
      const adminUser = JSON.parse(localStorage.getItem('adminUser') || '{}');

      // Get loan details
      const loanDoc = await getDoc(doc(db, 'loans', loanId));
      if (!loanDoc.exists()) {
        throw new Error('Loan not found');
      }

      const loanData = loanDoc.data();
      const currentTotalPaid = loanData.totalPaid || 0;
      const newTotalPaid = currentTotalPaid + amount;
      const newRemainingBalance = loanData.amount - newTotalPaid;

      // Update repayment status
      await updateDoc(doc(db, 'loanRepayments', repaymentId), {
        status: 'verified',
        verifiedBy: adminUser.id || adminUser.email,
        verifiedAt: Timestamp.now(),
      });

      // Update loan balance
      await updateDoc(doc(db, 'loans', loanId), {
        totalPaid: newTotalPaid,
        remainingBalance: newRemainingBalance,
        lastPaymentDate: Timestamp.now(),
        consecutiveDefaults: 0, // Reset defaults on successful payment
        status: newRemainingBalance <= 0 ? 'completed' : loanData.status,
      });

      alert('Payment verified successfully!');
      fetchRepayments();
    } catch (error) {
      console.error('Error verifying repayment:', error);
      alert('Failed to verify payment');
    } finally {
      setProcessing(false);
    }
  };

  const handleRejectRepayment = async (repaymentId: string) => {
    if (!rejectionReason.trim()) {
      alert('Please provide a rejection reason');
      return;
    }

    if (!confirm('Are you sure you want to reject this payment?')) return;

    try {
      setProcessing(true);
      const adminUser = JSON.parse(localStorage.getItem('adminUser') || '{}');

      await updateDoc(doc(db, 'loanRepayments', repaymentId), {
        status: 'rejected',
        verifiedBy: adminUser.id || adminUser.email,
        verifiedAt: Timestamp.now(),
        rejectionReason: rejectionReason,
      });

      alert('Payment rejected');
      setSelectedRepayment(null);
      setRejectionReason('');
      fetchRepayments();
    } catch (error) {
      console.error('Error rejecting repayment:', error);
      alert('Failed to reject payment');
    } finally {
      setProcessing(false);
    }
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'N/A';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      pending: 'bg-yellow-100 text-yellow-800',
      verified: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800',
    };
    return styles[status as keyof typeof styles] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Loan Repayments</h1>
        <p className="text-gray-600 mt-2">Verify and manage loan repayment submissions</p>
      </div>

      {/* Filter Tabs */}
      <div className="mb-6 flex gap-2">
        {(['all', 'pending', 'verified', 'rejected'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              filter === tab
                ? 'bg-green-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
            {tab === 'pending' && repayments.filter(r => r.status === 'pending').length > 0 && (
              <span className="ml-2 bg-white text-green-600 px-2 py-0.5 rounded-full text-xs">
                {repayments.filter(r => r.status === 'pending').length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Repayments Table */}
      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
          <p className="mt-4 text-gray-600">Loading repayments...</p>
        </div>
      ) : repayments.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <div className="text-6xl mb-4">💳</div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No Repayments Found</h3>
          <p className="text-gray-600">
            {filter === 'pending' 
              ? 'No pending repayments to verify'
              : `No ${filter} repayments`}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Member
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Payment Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {repayments.map((repayment) => (
                <tr key={repayment.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">{repayment.memberName}</div>
                      <div className="text-sm text-gray-500">{repayment.cardNumber}</div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-semibold text-gray-900">
                      ₦{repayment.amount.toLocaleString()}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{formatDate(repayment.paymentDate)}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadge(repayment.status)}`}>
                      {repayment.status}
                    </span>
                    {repayment.status === 'rejected' && repayment.rejectionReason && (
                      <div className="text-xs text-red-600 mt-1">{repayment.rejectionReason}</div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <div className="flex gap-2 items-center">
                      <button
                        onClick={() => {
                          setSelectedRepayment(repayment);
                          setShowReceiptModal(true);
                        }}
                        className="text-blue-600 hover:text-blue-900 font-medium underline"
                      >
                        View Receipt
                      </button>
                      {repayment.status === 'pending' && (
                        <>
                          <button
                            onClick={() => handleVerifyRepayment(repayment.id, repayment.loanId, repayment.amount)}
                            disabled={processing}
                            className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            ✓ Confirm
                          </button>
                          <button
                            onClick={() => setSelectedRepayment(repayment)}
                            disabled={processing}
                            className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            ✕ Reject
                          </button>
                        </>
                      )}
                      {repayment.status === 'verified' && (
                        <span className="text-green-600 text-xs">
                          Verified by {repayment.verifiedBy}
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Receipt Modal */}
      {showReceiptModal && selectedRepayment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] overflow-auto">
            <div className="p-6 border-b flex justify-between items-center">
              <h2 className="text-xl font-bold">Payment Receipt</h2>
              <button
                onClick={() => {
                  setShowReceiptModal(false);
                  setSelectedRepayment(null);
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>
            <div className="p-6">
              <div className="mb-4">
                <p className="text-sm text-gray-600">Member: <span className="font-semibold text-gray-900">{selectedRepayment.memberName}</span></p>
                <p className="text-sm text-gray-600">Amount: <span className="font-semibold text-gray-900">₦{selectedRepayment.amount.toLocaleString()}</span></p>
                <p className="text-sm text-gray-600">Date: <span className="font-semibold text-gray-900">{formatDate(selectedRepayment.paymentDate)}</span></p>
              </div>
              <img
                src={selectedRepayment.receiptUrl}
                alt="Payment Receipt"
                className="w-full rounded-lg border"
              />
            </div>
          </div>
        </div>
      )}

      {/* Rejection Modal */}
      {selectedRepayment && !showReceiptModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full">
            <div className="p-6 border-b">
              <h2 className="text-xl font-bold">Reject Payment</h2>
            </div>
            <div className="p-6">
              <p className="text-sm text-gray-600 mb-4">
                Rejecting payment from <span className="font-semibold">{selectedRepayment.memberName}</span> for ₦{selectedRepayment.amount.toLocaleString()}
              </p>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Rejection Reason *
              </label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                className="w-full border rounded-lg p-3 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                rows={4}
                placeholder="Enter reason for rejection..."
              />
            </div>
            <div className="p-6 border-t flex justify-end gap-3">
              <button
                onClick={() => {
                  setSelectedRepayment(null);
                  setRejectionReason('');
                }}
                className="px-4 py-2 border rounded-lg hover:bg-gray-50"
                disabled={processing}
              >
                Cancel
              </button>
              <button
                onClick={() => handleRejectRepayment(selectedRepayment.id)}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                disabled={processing || !rejectionReason.trim()}
              >
                {processing ? 'Rejecting...' : 'Reject Payment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
