'use client';

import { useEffect, useState } from 'react';
import { collection, getDocs, doc, updateDoc, Timestamp, query, orderBy, addDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase-client';
import ProtectedRoute from '@/components/ProtectedRoute';

interface Loan {
  id: string;
  userId: string;
  memberName: string;
  cardNumber: string;
  amount: number;
  durationWeeks: number;
  weeklyPayment: number;
  purpose: string;
  status: 'form_fee_pending' | 'processing_fee_pending' | 'pending' | 'approved' | 'collected' | 'completed' | 'rejected';
  requestDate: any;
  approvedDate?: any;
  collectedDate?: any;
  totalPaid: number;
  remainingBalance: number;
  missedPayments: number;
  consecutiveDefaults: number;
  nextPaymentDue?: any;
  lastPaymentDate?: any;
  guarantors: Array<{
    name: string;
    cardNumber: string;
  }>;
  // Form Fee
  formFeeAmount: number;
  formFeeStatus: 'pending' | 'verified' | 'rejected';
  formFeeReceiptUrl: string;
  formFeePaidAt?: any;
  formFeeVerifiedBy?: string;
  formFeeVerifiedAt?: any;
  // Processing Fee
  processingFeeAmount: number;
  processingFeeStatus: 'not_paid' | 'pending' | 'verified' | 'rejected';
  processingFeeReceiptUrl?: string;
  processingFeePaidAt?: any;
  processingFeeVerifiedBy?: string;
  processingFeeVerifiedAt?: any;
}

export default function LoansPage() {
  return (
    <ProtectedRoute>
      <LoansContent />
    </ProtectedRoute>
  );
}

function LoansContent() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'form_fee_pending' | 'processing_fee_pending' | 'pending' | 'approved' | 'collected' | 'completed' | 'defaults'>('all');
  const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null);
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [warningMessage, setWarningMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [receiptUrl, setReceiptUrl] = useState('');

  useEffect(() => {
    fetchLoans();
  }, []);

  const fetchLoans = async () => {
    try {
      setLoading(true);
      const loansQuery = query(collection(db, 'loans'), orderBy('requestDate', 'desc'));
      const snapshot = await getDocs(loansQuery);
      const loansData: Loan[] = [];

      for (const docSnap of snapshot.docs) {
        const data = docSnap.data();
        
        // Get member details
        const usersSnapshot = await getDocs(collection(db, 'users'));
        const userDoc = usersSnapshot.docs.find(u => u.id === data.userId || u.data().uid === data.userId);
        const userData = userDoc?.data();

        loansData.push({
          id: docSnap.id,
          userId: data.userId,
          memberName: userData?.fullName || `${userData?.firstName} ${userData?.lastName}` || 'Unknown',
          cardNumber: userData?.cardNumber || 'N/A',
          amount: data.amount,
          durationWeeks: data.durationWeeks || data.duration || 0,
          weeklyPayment: data.weeklyPayment || data.monthlyPayment || 0,
          purpose: data.purpose,
          status: data.status,
          requestDate: data.requestDate,
          approvedDate: data.approvedDate,
          collectedDate: data.collectedDate,
          totalPaid: data.totalPaid || 0,
          remainingBalance: data.remainingBalance || data.amount,
          missedPayments: data.missedPayments || 0,
          consecutiveDefaults: data.consecutiveDefaults || 0,
          nextPaymentDue: data.nextPaymentDue,
          lastPaymentDate: data.lastPaymentDate,
          guarantors: data.guarantors || [],
          // Form Fee
          formFeeAmount: data.formFeeAmount || 500,
          formFeeStatus: data.formFeeStatus || 'pending',
          formFeeReceiptUrl: data.formFeeReceiptUrl || '',
          formFeePaidAt: data.formFeePaidAt,
          formFeeVerifiedBy: data.formFeeVerifiedBy,
          formFeeVerifiedAt: data.formFeeVerifiedAt,
          // Processing Fee
          processingFeeAmount: data.processingFeeAmount || 0,
          processingFeeStatus: data.processingFeeStatus || 'not_paid',
          processingFeeReceiptUrl: data.processingFeeReceiptUrl,
          processingFeePaidAt: data.processingFeePaidAt,
          processingFeeVerifiedBy: data.processingFeeVerifiedBy,
          processingFeeVerifiedAt: data.processingFeeVerifiedAt,
        });
      }

      setLoans(loansData);
    } catch (error) {
      console.error('Error fetching loans:', error);
      alert('Failed to fetch loans');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyFormFee = async (loanId: string, approve: boolean) => {
    const reason = approve ? null : prompt('Please provide a reason for rejection:');
    if (!approve && !reason) return;

    try {
      const adminUser = JSON.parse(localStorage.getItem('adminUser') || '{}');
      const updateData: any = {
        formFeeStatus: approve ? 'verified' : 'rejected',
        formFeeVerifiedBy: adminUser.id || adminUser.email,
        formFeeVerifiedAt: Timestamp.now(),
      };

      if (approve) {
        updateData.status = 'processing_fee_pending';
      } else {
        updateData.status = 'rejected';
        updateData.formFeeRejectionReason = reason;
      }

      await updateDoc(doc(db, 'loans', loanId), updateData);
      
      alert(approve ? 'Form fee verified! Member can now pay processing fee.' : 'Form fee rejected');
      fetchLoans();
    } catch (error) {
      console.error('Error verifying form fee:', error);
      alert('Failed to verify form fee');
    }
  };

  const handleVerifyProcessingFee = async (loanId: string, approve: boolean) => {
    const reason = approve ? null : prompt('Please provide a reason for rejection:');
    if (!approve && !reason) return;

    try {
      const adminUser = JSON.parse(localStorage.getItem('adminUser') || '{}');
      const updateData: any = {
        processingFeeStatus: approve ? 'verified' : 'rejected',
        processingFeeVerifiedBy: adminUser.id || adminUser.email,
        processingFeeVerifiedAt: Timestamp.now(),
      };

      if (approve) {
        updateData.status = 'pending';
      } else {
        updateData.processingFeeRejectionReason = reason;
      }

      await updateDoc(doc(db, 'loans', loanId), updateData);
      
      alert(approve ? 'Processing fee verified! Loan is now ready for approval.' : 'Processing fee rejected');
      fetchLoans();
    } catch (error) {
      console.error('Error verifying processing fee:', error);
      alert('Failed to verify processing fee');
    }
  };

  const handleApprove = async (loanId: string) => {
    if (!confirm('Are you sure you want to approve this loan?')) return;

    try {
      const adminUser = JSON.parse(localStorage.getItem('adminUser') || '{}');
      await updateDoc(doc(db, 'loans', loanId), {
        status: 'approved',
        approvedBy: adminUser.id || adminUser.email,
        approvedDate: Timestamp.now(),
      });
      alert('Loan approved! Member must visit office to collect.');
      fetchLoans();
    } catch (error) {
      console.error('Error approving loan:', error);
      alert('Failed to approve loan');
    }
  };

  const handleReject = async (loanId: string) => {
    const reason = prompt('Please provide a reason for rejection:');
    if (!reason) return;

    try {
      const adminUser = JSON.parse(localStorage.getItem('adminUser') || '{}');
      await updateDoc(doc(db, 'loans', loanId), {
        status: 'rejected',
        approvedBy: adminUser.id || adminUser.email,
        approvedDate: Timestamp.now(),
        rejectionReason: reason,
      });
      alert('Loan rejected');
      fetchLoans();
    } catch (error) {
      console.error('Error rejecting loan:', error);
      alert('Failed to reject loan');
    }
  };

  const handleMarkCollected = async (loanId: string) => {
    if (!confirm('Confirm that the member has collected the loan cheque?')) return;

    try {
      const adminUser = JSON.parse(localStorage.getItem('adminUser') || '{}');
      const loan = loans.find(l => l.id === loanId);
      if (!loan) return;

      // Calculate next payment due (1 week from collection)
      const nextDue = new Date();
      nextDue.setDate(nextDue.getDate() + 7);

      await updateDoc(doc(db, 'loans', loanId), {
        status: 'collected',
        collectedDate: Timestamp.now(),
        collectedBy: adminUser.id || adminUser.email,
        nextPaymentDue: Timestamp.fromDate(nextDue),
      });
      alert('Loan marked as collected. Member can now make repayments.');
      fetchLoans();
    } catch (error) {
      console.error('Error marking loan as collected:', error);
      alert('Failed to mark loan as collected');
    }
  };

  const handleSendWarning = async () => {
    if (!selectedLoan || !warningMessage.trim()) {
      alert('Please enter a warning message');
      return;
    }

    try {
      setSending(true);
      const adminUser = JSON.parse(localStorage.getItem('adminUser') || '{}');

      // Create targeted announcement for the member
      await addDoc(collection(db, 'announcements'), {
        title: '⚠️ Loan Payment Default Warning',
        message: warningMessage,
        type: 'default_warning',
        targetUserId: selectedLoan.userId,
        isUrgent: true,
        createdBy: adminUser.id || adminUser.email,
        createdByName: adminUser.name || 'Admin',
        createdAt: Timestamp.now(),
      });

      alert('Warning sent successfully! Member will see it in their app.');
      setShowWarningModal(false);
      setSelectedLoan(null);
      setWarningMessage('');
    } catch (error) {
      console.error('Error sending warning:', error);
      alert('Failed to send warning');
    } finally {
      setSending(false);
    }
  };

  const filteredLoans = () => {
    if (filter === 'all') return loans;
    if (filter === 'defaults') {
      return loans.filter(l => l.consecutiveDefaults >= 3 && l.status === 'collected');
    }
    return loans.filter(l => l.status === filter);
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'N/A';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      form_fee_pending: 'bg-yellow-100 text-yellow-800',
      processing_fee_pending: 'bg-blue-100 text-blue-800',
      pending: 'bg-purple-100 text-purple-800',
      approved: 'bg-green-100 text-green-800',
      collected: 'bg-teal-100 text-teal-800',
      completed: 'bg-gray-100 text-gray-800',
      rejected: 'bg-red-100 text-red-800',
    };
    return styles[status as keyof typeof styles] || 'bg-gray-100 text-gray-800';
  };

  const getStatusLabel = (status: string) => {
    const labels = {
      form_fee_pending: 'Form Fee Review',
      processing_fee_pending: 'Processing Fee Review',
      pending: 'Loan Review',
      approved: 'Approved',
      collected: 'Collected',
      completed: 'Completed',
      rejected: 'Rejected',
    };
    return labels[status as keyof typeof labels] || status;
  };

  const defaultLoans = loans.filter(l => l.consecutiveDefaults >= 3 && l.status === 'collected');

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Loan Management</h1>
        <p className="text-gray-600 mt-2">Manage loan requests and track repayments</p>
      </div>

      {/* Default Warning Alert */}
      {defaultLoans.length > 0 && (
        <div className="mb-6 bg-red-50 border-l-4 border-red-500 p-4 rounded-lg">
          <div className="flex items-start">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-500" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3 flex-1">
              <h3 className="text-sm font-medium text-red-800">
                {defaultLoans.length} Member{defaultLoans.length > 1 ? 's' : ''} with 3+ Consecutive Defaults
              </h3>
              <p className="mt-1 text-sm text-red-700">
                These members have missed 3 or more consecutive payments. Consider sending a warning.
              </p>
              <button
                onClick={() => setFilter('defaults')}
                className="mt-2 text-sm font-medium text-red-800 hover:text-red-900 underline"
              >
                View Defaulting Loans →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="mb-6 flex gap-2 flex-wrap">
        {(['all', 'form_fee_pending', 'processing_fee_pending', 'pending', 'approved', 'collected', 'completed', 'defaults'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              filter === tab
                ? 'bg-green-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {tab === 'form_fee_pending' ? 'Form Fee' : 
             tab === 'processing_fee_pending' ? 'Processing Fee' :
             tab.charAt(0).toUpperCase() + tab.slice(1).replace('_', ' ')}
            {tab === 'defaults' && defaultLoans.length > 0 && (
              <span className="ml-2 bg-red-500 text-white px-2 py-0.5 rounded-full text-xs">
                {defaultLoans.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Loans List */}
      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
          <p className="mt-4 text-gray-600">Loading loans...</p>
        </div>
      ) : filteredLoans().length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <div className="text-6xl mb-4">🏦</div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No Loans Found</h3>
          <p className="text-gray-600">
            {filter === 'defaults' 
              ? 'No loans with 3+ consecutive defaults'
              : `No ${filter} loans`}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredLoans().map((loan) => (
            <div key={loan.id} className={`bg-white rounded-lg shadow p-6 ${loan.consecutiveDefaults >= 3 && loan.status === 'collected' ? 'border-2 border-red-300' : ''}`}>
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-xl font-bold text-gray-900">{loan.memberName}</h3>
                  <p className="text-sm text-gray-600">{loan.cardNumber}</p>
                  {loan.consecutiveDefaults >= 3 && loan.status === 'collected' && (
                    <div className="mt-2 inline-flex items-center px-2 py-1 bg-red-100 text-red-800 text-xs font-semibold rounded">
                      ⚠️ {loan.consecutiveDefaults} Consecutive Defaults
                    </div>
                  )}
                </div>
                <span className={`px-3 py-1 rounded-full text-sm font-semibold ${getStatusBadge(loan.status)}`}>
                  {getStatusLabel(loan.status)}
                </span>
              </div>

              {/* Fee Status Section */}
              {(loan.status === 'form_fee_pending' || loan.status === 'processing_fee_pending') && (
                <div className="mb-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <h4 className="font-semibold text-gray-800 mb-3">Fee Payment Status</h4>
                  
                  {/* Form Fee */}
                  <div className="mb-3 pb-3 border-b border-blue-200">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-medium">Form Fee</span>
                      <span className={`px-2 py-1 rounded text-xs font-semibold ${
                        loan.formFeeStatus === 'verified' ? 'bg-green-100 text-green-800' :
                        loan.formFeeStatus === 'rejected' ? 'bg-red-100 text-red-800' :
                        'bg-yellow-100 text-yellow-800'
                      }`}>
                        {loan.formFeeStatus === 'verified' ? '✓ Verified' :
                         loan.formFeeStatus === 'rejected' ? '✗ Rejected' :
                         '⏳ Pending'}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600">Amount: ₦{loan.formFeeAmount.toLocaleString()}</p>
                    {loan.formFeeReceiptUrl && (
                      <button
                        onClick={() => {
                          setReceiptUrl(loan.formFeeReceiptUrl);
                          setShowReceiptModal(true);
                        }}
                        className="mt-2 text-xs text-blue-600 hover:text-blue-800 underline"
                      >
                        View Receipt
                      </button>
                    )}
                    {loan.status === 'form_fee_pending' && loan.formFeeStatus === 'pending' && (
                      <div className="mt-2 flex gap-2">
                        <button
                          onClick={() => handleVerifyFormFee(loan.id, true)}
                          className="px-3 py-1 bg-green-600 text-white rounded text-xs hover:bg-green-700"
                        >
                          Verify
                        </button>
                        <button
                          onClick={() => handleVerifyFormFee(loan.id, false)}
                          className="px-3 py-1 bg-red-600 text-white rounded text-xs hover:bg-red-700"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Processing Fee */}
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-medium">Processing Fee</span>
                      <span className={`px-2 py-1 rounded text-xs font-semibold ${
                        loan.processingFeeStatus === 'verified' ? 'bg-green-100 text-green-800' :
                        loan.processingFeeStatus === 'rejected' ? 'bg-red-100 text-red-800' :
                        loan.processingFeeStatus === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-gray-100 text-gray-600'
                      }`}>
                        {loan.processingFeeStatus === 'verified' ? '✓ Verified' :
                         loan.processingFeeStatus === 'rejected' ? '✗ Rejected' :
                         loan.processingFeeStatus === 'pending' ? '⏳ Pending' :
                         '⊘ Not Paid'}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600">Amount: ₦{loan.processingFeeAmount.toLocaleString()}</p>
                    {loan.processingFeeReceiptUrl && (
                      <button
                        onClick={() => {
                          setReceiptUrl(loan.processingFeeReceiptUrl!);
                          setShowReceiptModal(true);
                        }}
                        className="mt-2 text-xs text-blue-600 hover:text-blue-800 underline"
                      >
                        View Receipt
                      </button>
                    )}
                    {loan.status === 'processing_fee_pending' && loan.processingFeeStatus === 'pending' && (
                      <div className="mt-2 flex gap-2">
                        <button
                          onClick={() => handleVerifyProcessingFee(loan.id, true)}
                          className="px-3 py-1 bg-green-600 text-white rounded text-xs hover:bg-green-700"
                        >
                          Verify
                        </button>
                        <button
                          onClick={() => handleVerifyProcessingFee(loan.id, false)}
                          className="px-3 py-1 bg-red-600 text-white rounded text-xs hover:bg-red-700"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <div>
                  <p className="text-xs text-gray-600">Loan Amount</p>
                  <p className="text-lg font-bold">₦{loan.amount.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600">Duration</p>
                  <p className="text-lg font-bold">{loan.durationWeeks} weeks</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600">Weekly Payment</p>
                  <p className="text-lg font-bold">₦{loan.weeklyPayment.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-600">Purpose</p>
                  <p className="text-sm font-medium">{loan.purpose}</p>
                </div>
              </div>

              {(loan.status === 'collected' || loan.status === 'completed') && (
                <div className="mb-4 p-4 bg-gray-50 rounded-lg">
                  <div className="flex justify-between items-center mb-2">
                    <h4 className="font-semibold text-gray-800">Repayment Progress</h4>
                    <span className="text-sm text-gray-600">
                      {((loan.totalPaid / loan.amount) * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 mb-3">
                    <div
                      className="bg-green-600 h-2 rounded-full"
                      style={{ width: `${Math.min((loan.totalPaid / loan.amount) * 100, 100)}%` }}
                    ></div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-600">Paid</p>
                      <p className="font-bold text-green-600">₦{loan.totalPaid.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Balance</p>
                      <p className="font-bold text-orange-600">₦{loan.remainingBalance.toLocaleString()}</p>
                    </div>
                  </div>
                  {loan.missedPayments > 0 && (
                    <div className="mt-2 text-xs text-red-600">
                      Missed Payments: {loan.missedPayments}
                    </div>
                  )}
                </div>
              )}

              {loan.guarantors && loan.guarantors.length > 0 && (
                <div className="mb-4 p-3 bg-blue-50 rounded-lg">
                  <p className="text-xs font-semibold text-gray-700 mb-2">Guarantors:</p>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    {loan.guarantors.map((g, i) => (
                      <div key={i}>
                        <p className="font-medium">{g.name}</p>
                        <p className="text-xs text-gray-600">{g.cardNumber}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-2 flex-wrap">
                {loan.status === 'pending' && loan.formFeeStatus === 'verified' && loan.processingFeeStatus === 'verified' && (
                  <>
                    <button
                      onClick={() => handleApprove(loan.id)}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                    >
                      Approve Loan
                    </button>
                    <button
                      onClick={() => handleReject(loan.id)}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                    >
                      Reject Loan
                    </button>
                  </>
                )}
                {loan.status === 'approved' && (
                  <button
                    onClick={() => handleMarkCollected(loan.id)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    Mark as Collected
                  </button>
                )}
                {loan.consecutiveDefaults >= 3 && loan.status === 'collected' && (
                  <button
                    onClick={() => {
                      setSelectedLoan(loan);
                      setWarningMessage(`Dear ${loan.memberName},\n\nThis is to notify you that you have defaulted on your loan repayment for 3 consecutive weeks. Your loan of ₦${loan.amount.toLocaleString()} has an outstanding balance of ₦${loan.remainingBalance.toLocaleString()}.\n\nPlease make your payment immediately to avoid further penalties. Continued default may result in additional charges and action against your guarantors.\n\nThank you for your cooperation.`);
                      setShowWarningModal(true);
                    }}
                    className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700"
                  >
                    Send Warning
                  </button>
                )}
              </div>

              <div className="mt-3 text-xs text-gray-500">
                Requested: {formatDate(loan.requestDate)}
                {loan.collectedDate && ` • Collected: ${formatDate(loan.collectedDate)}`}
                {loan.lastPaymentDate && ` • Last Payment: ${formatDate(loan.lastPaymentDate)}`}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Warning Modal */}
      {showWarningModal && selectedLoan && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-auto">
            <div className="p-6 border-b">
              <h2 className="text-xl font-bold">Send Default Warning</h2>
              <p className="text-sm text-gray-600 mt-1">
                Warning will be sent to {selectedLoan.memberName} ({selectedLoan.cardNumber})
              </p>
            </div>
            <div className="p-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Warning Message
              </label>
              <textarea
                value={warningMessage}
                onChange={(e) => setWarningMessage(e.target.value)}
                className="w-full border rounded-lg p-3 focus:ring-2 focus:ring-green-500 focus:border-transparent"
                rows={10}
                placeholder="Enter warning message..."
              />
              <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm text-yellow-800">
                  <strong>Note:</strong> This warning will appear as an urgent announcement in the member's app.
                </p>
              </div>
            </div>
            <div className="p-6 border-t flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowWarningModal(false);
                  setSelectedLoan(null);
                  setWarningMessage('');
                }}
                className="px-4 py-2 border rounded-lg hover:bg-gray-50"
                disabled={sending}
              >
                Cancel
              </button>
              <button
                onClick={handleSendWarning}
                className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50"
                disabled={sending || !warningMessage.trim()}
              >
                {sending ? 'Sending...' : 'Send Warning'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {showReceiptModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] overflow-auto">
            <div className="p-6 border-b flex justify-between items-center">
              <h2 className="text-xl font-bold">Payment Receipt</h2>
              <button
                onClick={() => {
                  setShowReceiptModal(false);
                  setReceiptUrl('');
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-6">
              <img src={receiptUrl} alt="Payment Receipt" className="w-full h-auto rounded-lg" />
            </div>
            <div className="p-6 border-t flex justify-end">
              <button
                onClick={() => {
                  setShowReceiptModal(false);
                  setReceiptUrl('');
                }}
                className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
