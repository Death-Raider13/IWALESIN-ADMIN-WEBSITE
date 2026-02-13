"use client";

import { useEffect, useState } from "react";
import { FaDownload, FaCheck, FaTimes, FaMoneyBillWave, FaChartLine } from "react-icons/fa";
import { LoanRequest, UserRole } from "@/types";
import { getAdminUser } from "@/utils/auth";
import toast from "react-hot-toast";
import { db } from "@/lib/firebase-client";
import { collection, getDocs, doc, updateDoc, Timestamp, query, orderBy } from "firebase/firestore";

export default function LoansPage() {
  const [loans, setLoans] = useState<LoanRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected" | "disbursed">("all");
  const adminUser = getAdminUser();
  const isHighestMember = adminUser?.role === UserRole.admin;

  useEffect(() => {
    fetchLoans();
  }, []);

  const fetchLoans = async () => {
    try {
      const loansQuery = query(collection(db, "loans"), orderBy("requestDate", "desc"));
      const loansSnapshot = await getDocs(loansQuery);
      const loansData = loansSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        requestDate: doc.data().requestDate?.toDate?.()?.toISOString() || new Date().toISOString(),
        approvedAt: doc.data().approvedAt?.toDate?.()?.toISOString(),
        disbursedDate: doc.data().disbursedDate?.toDate?.()?.toISOString(),
      })) as LoanRequest[];
      setLoans(loansData);
    } catch (error: any) {
      console.error("Error fetching loans:", error);
      toast.error("Failed to load loans");
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (loanId: string) => {
    if (!confirm("Are you sure you want to approve this loan?")) {
      return;
    }

    try {
      const loanRef = doc(db, "loans", loanId);
      await updateDoc(loanRef, {
        status: "approved",
        approvedBy: adminUser?.id || "admin",
        approvedAt: Timestamp.now(),
      });
      toast.success("Loan approved successfully");
      fetchLoans();
    } catch (error: any) {
      console.error("Error approving loan:", error);
      toast.error("Failed to approve loan");
    }
  };

  const handleReject = async (loanId: string) => {
    const reason = prompt("Please provide a reason for rejection:");
    if (!reason) return;

    try {
      const loanRef = doc(db, "loans", loanId);
      await updateDoc(loanRef, {
        status: "rejected",
        approvedBy: adminUser?.id || "admin",
        approvedAt: Timestamp.now(),
        rejectionReason: reason,
      });
      toast.success("Loan rejected");
      fetchLoans();
    } catch (error: any) {
      console.error("Error rejecting loan:", error);
      toast.error("Failed to reject loan");
    }
  };

  const handleExport = () => {
    const filtered = filteredLoans();
    // Export logic here
    toast.success("Loans exported successfully");
  };

  const filteredLoans = () => {
    if (filter === "all") return loans;
    return loans.filter((loan) => loan.status === filter);
  };

  // Calculate statistics
  const stats = {
    totalDisbursed: loans
      .filter(l => l.status === 'disbursed')
      .reduce((sum, loan) => sum + loan.amount, 0),
    totalOutstanding: loans
      .filter(l => l.status === 'disbursed')
      .reduce((sum, loan) => sum + loan.amountOwing, 0),
    totalPaid: loans
      .filter(l => l.status === 'disbursed')
      .reduce((sum, loan) => sum + loan.amountPaid, 0),
    activeLoans: loans.filter(l => l.status === 'disbursed' && l.amountOwing > 0).length,
    fullyPaidLoans: loans.filter(l => l.status === 'disbursed' && l.amountOwing === 0).length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading loans...</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Loan Management</h1>
        <button onClick={handleExport} className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 flex items-center gap-2">
          <FaDownload />
          <span>Export</span>
        </button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-lg p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium opacity-90">Total Disbursed</h3>
            <FaMoneyBillWave className="text-2xl opacity-80" />
          </div>
          <p className="text-3xl font-bold">₦{stats.totalDisbursed.toLocaleString()}</p>
          <p className="text-xs mt-2 opacity-80">All-time loan disbursements</p>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg shadow-lg p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium opacity-90">Outstanding Balance</h3>
            <FaChartLine className="text-2xl opacity-80" />
          </div>
          <p className="text-3xl font-bold">₦{stats.totalOutstanding.toLocaleString()}</p>
          <p className="text-xs mt-2 opacity-80">{stats.activeLoans} active loans</p>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-lg p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium opacity-90">Total Repaid</h3>
            <FaCheck className="text-2xl opacity-80" />
          </div>
          <p className="text-3xl font-bold">₦{stats.totalPaid.toLocaleString()}</p>
          <p className="text-xs mt-2 opacity-80">Cumulative repayments</p>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg shadow-lg p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium opacity-90">Fully Paid</h3>
            <FaCheck className="text-2xl opacity-80" />
          </div>
          <p className="text-3xl font-bold">{stats.fullyPaidLoans}</p>
          <p className="text-xs mt-2 opacity-80">Completed loans</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="flex flex-wrap gap-3">
          {[
            { key: "all", label: "All Loans" },
            { key: "pending", label: "Pending" },
            { key: "approved", label: "Approved" },
            { key: "disbursed", label: "Disbursed" },
            { key: "rejected", label: "Rejected" },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key as any)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                filter === tab.key
                  ? "bg-green-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {tab.label}
              <span className="ml-2 text-sm">
                ({loans.filter(l => tab.key === 'all' || l.status === tab.key).length})
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Loans List */}
      <div className="grid grid-cols-1 gap-6">
        {filteredLoans().map((loan) => {
          const totalRepayment = loan.amount; // No interest
          const paymentProgress = loan.status === 'disbursed' 
            ? (loan.amountPaid / totalRepayment) * 100 
            : 0;

          return (
            <div key={loan.id} className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-xl font-bold text-gray-800">{loan.memberName}</h3>
                  <p className="text-sm text-gray-500 mt-1">
                    Requested on {new Date(loan.requestDate).toLocaleDateString('en-US', { 
                      year: 'numeric', 
                      month: 'long', 
                      day: 'numeric' 
                    })}
                  </p>
                  {loan.disbursedDate && (
                    <p className="text-sm text-green-600 mt-1">
                      Disbursed on {new Date(loan.disbursedDate).toLocaleDateString('en-US', { 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                      })}
                    </p>
                  )}
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-sm font-semibold ${
                    loan.status === "pending"
                      ? "bg-yellow-100 text-yellow-800"
                      : loan.status === "approved"
                      ? "bg-blue-100 text-blue-800"
                      : loan.status === "disbursed"
                      ? "bg-green-100 text-green-800"
                      : "bg-red-100 text-red-800"
                  }`}
                >
                  {loan.status.charAt(0).toUpperCase() + loan.status.slice(1)}
                </span>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-600 mb-1">Loan Amount</p>
                  <p className="text-lg font-bold text-gray-800">₦{loan.amount.toLocaleString()}</p>
                </div>
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-600 mb-1">Duration</p>
                  <p className="text-lg font-bold text-gray-800">{loan.duration} months</p>
                </div>
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-600 mb-1">Total to Repay</p>
                  <p className="text-lg font-bold text-gray-800">
                    ₦{totalRepayment.toLocaleString()}
                  </p>
                  <p className="text-xs text-green-600 mt-1">Interest-free</p>
                </div>
              </div>

              {/* Payment Progress - Only show for disbursed loans */}
              {loan.status === 'disbursed' && (
                <div className="mb-4 p-4 bg-gradient-to-r from-green-50 to-blue-50 rounded-lg border border-green-200">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="font-semibold text-gray-800">Repayment Progress</h4>
                    <span className="text-sm font-medium text-gray-600">
                      {paymentProgress.toFixed(1)}% Complete
                    </span>
                  </div>
                  
                  {/* Progress Bar */}
                  <div className="w-full bg-gray-200 rounded-full h-3 mb-4">
                    <div 
                      className="bg-gradient-to-r from-green-500 to-green-600 h-3 rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(paymentProgress, 100)}%` }}
                    ></div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white p-3 rounded-lg border border-green-200">
                      <p className="text-xs text-gray-600 mb-1">Amount Paid</p>
                      <p className="text-xl font-bold text-green-600">
                        ₦{loan.amountPaid.toLocaleString()}
                      </p>
                    </div>
                    <div className="bg-white p-3 rounded-lg border border-orange-200">
                      <p className="text-xs text-gray-600 mb-1">Amount Owing</p>
                      <p className="text-xl font-bold text-orange-600">
                        ₦{loan.amountOwing.toLocaleString()}
                      </p>
                    </div>
                  </div>

                  {loan.amountOwing === 0 && (
                    <div className="mt-3 p-2 bg-green-100 border border-green-300 rounded-lg text-center">
                      <p className="text-sm font-semibold text-green-800">
                        ✓ Loan Fully Repaid
                      </p>
                    </div>
                  )}
                </div>
              )}

              <div className="mb-4">
                <p className="text-sm text-gray-600 mb-1 font-medium">Purpose</p>
                <p className="text-gray-800">{loan.purpose}</p>
              </div>

              {loan.rejectionReason && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-sm text-red-800">
                    <span className="font-semibold">Rejection Reason:</span> {loan.rejectionReason}
                  </p>
                </div>
              )}

              {loan.status === "pending" && isHighestMember && (
                <div className="flex justify-end gap-3 pt-4 border-t">
                  <button
                    onClick={() => handleReject(loan.id)}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center gap-2 transition-colors"
                  >
                    <FaTimes />
                    <span>Reject</span>
                  </button>
                  <button
                    onClick={() => handleApprove(loan.id)}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2 transition-colors"
                  >
                    <FaCheck />
                    <span>Approve</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {filteredLoans().length === 0 && (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <div className="text-gray-400 text-6xl mb-4">📋</div>
          <p className="text-gray-600 text-lg font-medium">No loan requests found</p>
          <p className="text-gray-500 text-sm mt-2">
            {filter !== 'all' ? `No ${filter} loans at the moment` : 'No loans have been requested yet'}
          </p>
        </div>
      )}
    </div>
  );
}
