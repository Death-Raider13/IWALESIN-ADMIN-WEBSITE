'use client';

import { useState } from 'react';
import { FaTimes } from 'react-icons/fa';
import { doc, updateDoc, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase-client';
import { Member } from '@/types';
import toast from 'react-hot-toast';

interface EditMemberModalProps {
  member: Member;
  onClose: () => void;
  onSuccess: () => void;
}

export default function EditMemberModal({ member, onClose, onSuccess }: EditMemberModalProps) {
  const [formData, setFormData] = useState({
    firstName: member.firstName,
    lastName: member.lastName,
    email: member.email,
    phoneNumber: member.phoneNumber,
    address: member.address,
    dateOfBirth: member.dateOfBirth.split('T')[0],
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Update member document directly
      await updateDoc(doc(db, 'users', member.id), {
        firstName: formData.firstName,
        lastName: formData.lastName,
        fullName: `${formData.firstName} ${formData.lastName}`,
        email: formData.email,
        phoneNumber: formData.phoneNumber,
        address: formData.address,
        dateOfBirth: formData.dateOfBirth,
        updatedAt: Timestamp.now(),
      });

      toast.success('Member updated successfully');
      onSuccess();
    } catch (error) {
      console.error('Error updating member:', error);
      toast.error('Failed to update member');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg p-4 md:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4 md:mb-6">
          <h2 className="text-xl md:text-2xl font-bold text-gray-800">Edit Member</h2>
          <button onClick={onClose} className="text-gray-600 hover:text-gray-800">
            <FaTimes className="text-lg md:text-xl" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs md:text-sm font-medium text-gray-700 mb-2">
                First Name *
              </label>
              <input
                type="text"
                required
                className="w-full border rounded-lg p-2 md:p-3 focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm md:text-base"
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs md:text-sm font-medium text-gray-700 mb-2">
                Last Name *
              </label>
              <input
                type="text"
                required
                className="w-full border rounded-lg p-2 md:p-3 focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm md:text-base"
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs md:text-sm font-medium text-gray-700 mb-2">
              Email *
            </label>
            <input
              type="email"
              required
              className="w-full border rounded-lg p-2 md:p-3 focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm md:text-base"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs md:text-sm font-medium text-gray-700 mb-2">
              Phone Number *
            </label>
            <input
              type="tel"
              required
              className="w-full border rounded-lg p-2 md:p-3 focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm md:text-base"
              value={formData.phoneNumber}
              onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs md:text-sm font-medium text-gray-700 mb-2">
              Address *
            </label>
            <textarea
              required
              className="w-full border rounded-lg p-2 md:p-3 focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm md:text-base"
              rows={3}
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs md:text-sm font-medium text-gray-700 mb-2">
              Date of Birth *
            </label>
            <input
              type="date"
              required
              className="w-full border rounded-lg p-2 md:p-3 focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm md:text-base"
              value={formData.dateOfBirth}
              onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
            />
          </div>

          <div className="flex flex-col md:flex-row justify-end gap-3 md:gap-4 mt-6">
            <button 
              type="button" 
              onClick={onClose} 
              className="px-4 md:px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm md:text-base order-2 md:order-1"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={loading} 
              className="px-4 md:px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 text-sm md:text-base order-1 md:order-2"
            >
              {loading ? 'Updating...' : 'Update Member'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
