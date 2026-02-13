'use client';

import { useEffect, useState } from 'react';
import { collection, query, where, getDocs, doc, updateDoc, deleteDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase-client';
import { FaCheck, FaTimes } from 'react-icons/fa';
import { MemberUpdate } from '@/types';
import toast from 'react-hot-toast';
import ProtectedRoute from '@/components/ProtectedRoute';

export default function ApprovalsPage() {
  return (
    <ProtectedRoute>
      <ApprovalsContent />
    </ProtectedRoute>
  );
}

function ApprovalsContent() {
  const [updates, setUpdates] = useState<MemberUpdate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPendingUpdates();
  }, []);

  const fetchPendingUpdates = async () => {
    try {
      setLoading(true);
      const updatesRef = collection(db, 'memberUpdates');
      const q = query(updatesRef, where('status', '==', 'pending'));
      const snapshot = await getDocs(q);
      
      const updatesData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
      })) as MemberUpdate[];
      
      setUpdates(updatesData);
    } catch (error) {
      console.error('Error fetching approvals:', error);
      toast.error('Failed to load pending approvals');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (update: MemberUpdate) => {
    if (!confirm('Are you sure you want to approve this request?')) {
      return;
    }

    try {
      const adminUser = JSON.parse(localStorage.getItem('adminUser') || '{}');

      if (update.updateType === 'edit' && update.newData) {
        // Update the member document
        await updateDoc(doc(db, 'users', update.memberId), update.newData);
      } else if (update.updateType === 'delete') {
        // Delete the member document
        await deleteDoc(doc(db, 'users', update.memberId));
      }

      // Update the approval status
      await updateDoc(doc(db, 'memberUpdates', update.id), {
        status: 'approved',
        approvedBy: adminUser.id || adminUser.email,
        approvedAt: Timestamp.now(),
      });

      toast.success('Request approved successfully');
      fetchPendingUpdates();
    } catch (error) {
      console.error('Error approving request:', error);
      toast.error('Failed to approve request');
    }
  };

  const handleReject = async (updateId: string) => {
    const reason = prompt('Please provide a reason for rejection:');
    if (!reason) return;

    try {
      const adminUser = JSON.parse(localStorage.getItem('adminUser') || '{}');
      
      await updateDoc(doc(db, 'memberUpdates', updateId), {
        status: 'rejected',
        approvedBy: adminUser.id || adminUser.email,
        approvedAt: Timestamp.now(),
        reason: reason,
      });

      toast.success('Request rejected');
      fetchPendingUpdates();
    } catch (error) {
      console.error('Error rejecting request:', error);
      toast.error('Failed to reject request');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading approvals...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold text-gray-800 mb-8">Pending Approvals</h1>

      {updates.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <div className="text-6xl mb-4">✅</div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No Pending Approvals</h3>
          <p className="text-gray-600">All requests have been processed</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {updates.map((update) => (
            <div key={update.id} className="bg-white rounded-lg shadow p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-bold text-gray-800">
                    {update.updateType === 'edit' ? 'Member Update Request' : 'Member Deletion Request'}
                  </h3>
                  <p className="text-sm text-gray-600 mt-1">
                    Requested by: {update.requestedBy} on{' '}
                    {new Date(update.requestedAt).toLocaleString()}
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-sm font-semibold ${
                    update.updateType === 'edit'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-red-100 text-red-800'
                  }`}
                >
                  {update.updateType}
                </span>
              </div>

              {update.updateType === 'edit' && update.previousData && update.newData && (
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <h4 className="font-semibold text-gray-700 mb-2">Previous Data</h4>
                    <div className="bg-gray-50 p-4 rounded-lg space-y-2 text-sm">
                      {Object.entries(update.previousData).map(([key, value]) => (
                        <div key={key}>
                          <span className="font-medium">{key}:</span> {String(value)}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-700 mb-2">New Data</h4>
                    <div className="bg-green-50 p-4 rounded-lg space-y-2 text-sm">
                      {Object.entries(update.newData).map(([key, value]) => (
                        <div key={key}>
                          <span className="font-medium">{key}:</span> {String(value)}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {update.updateType === 'delete' && update.previousData && (
                <div className="mb-4">
                  <h4 className="font-semibold text-gray-700 mb-2">Member to be Deleted</h4>
                  <div className="bg-red-50 p-4 rounded-lg space-y-2 text-sm">
                    {Object.entries(update.previousData).map(([key, value]) => (
                      <div key={key}>
                        <span className="font-medium">{key}:</span> {String(value)}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end space-x-4">
                <button
                  onClick={() => handleReject(update.id)}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center space-x-2"
                >
                  <FaTimes />
                  <span>Reject</span>
                </button>
                <button
                  onClick={() => handleApprove(update)}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center space-x-2"
                >
                  <FaCheck />
                  <span>Approve</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
