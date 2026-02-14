'use client';

import { useState, useEffect } from 'react';
import { Member } from '@/types';
import { generateCardNumber } from '@/utils/cardNumber';
import { db } from '@/lib/firebase-client';
import { collection, deleteDoc, doc, getDocs } from 'firebase/firestore';
import AddMemberModal from '@/components/AddMemberModal';
import EditMemberModal from '@/components/EditMemberModal';
import { getAdminUser } from '@/utils/auth';

export default function MembersPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const userRole = getAdminUser()?.role;
  const canManageMembers = userRole === 'admin';
  const isHighestMember = userRole === 'admin'; // Only Highest Member can delete

  useEffect(() => {
    fetchMembers();
  }, []);

  const fetchMembers = async () => {
    try {
      const usersSnapshot = await getDocs(collection(db, 'users'));
      const membersData = usersSnapshot.docs.map(doc => {
        const data = doc.data();
        console.log('Member data:', data); // Debug log
        
        // Handle both fullName and firstName/lastName formats
        let firstName = data.firstName || '';
        let lastName = data.lastName || '';
        
        if (!firstName && !lastName && data.fullName) {
          // Split fullName into firstName and lastName
          const nameParts = data.fullName.split(' ');
          firstName = nameParts[0] || '';
          lastName = nameParts.slice(1).join(' ') || '';
        }
        
        return {
          id: doc.id,
          ...data,
          firstName,
          lastName,
        };
      }) as Member[];
      console.log('All members:', membersData); // Debug log
      setMembers(membersData);
    } catch (error) {
      console.error('Failed to fetch members:', error);
    }
  };

  const handleView = (member: Member) => {
    const fullName = `${member.firstName || ''} ${member.lastName || ''}`.trim();
    alert(
      `Member Details\n\nName: ${fullName || 'N/A'}\nCard Number: ${member.cardNumber || 'N/A'}\nEmail: ${member.email || 'N/A'}\nPhone: ${member.phoneNumber || 'N/A'}\nStatus: ${member.status || 'unknown'}`
    );
  };

  const handleEdit = (member: Member) => {
    if (!canManageMembers) return;
    setSelectedMember(member);
    setShowEditModal(true);
  };

  const handleDelete = async (member: Member) => {
    if (!isHighestMember) return;
    const ok = window.confirm(`Delete member ${member.firstName || ''} ${member.lastName || ''}?`);
    if (!ok) return;
    setLoading(true);
    try {
      await deleteDoc(doc(db, 'users', member.id));
      await fetchMembers();
    } catch (error) {
      console.error('Failed to delete member:', error);
      alert('Failed to delete member');
    } finally {
      setLoading(false);
    }
  };

  const filteredMembers = members.filter(member => {
    const firstName = member.firstName || '';
    const lastName = member.lastName || '';
    const cardNumber = member.cardNumber || '';
    const fullName = `${firstName} ${lastName}`.toLowerCase();
    return fullName.includes(searchTerm.toLowerCase()) ||
           cardNumber.toLowerCase().includes(searchTerm.toLowerCase());
  });

  return (
    <div className="p-4 md:p-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <h1 className="text-xl md:text-2xl font-bold">Members Management</h1>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 text-sm md:text-base w-full md:w-auto"
        >
          Add New Member
        </button>
      </div>

      <div className="mb-6">
        <input
          type="text"
          placeholder="Search by name or card number..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full px-3 md:px-4 py-2 border rounded-lg text-sm md:text-base"
        />
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Card Number</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Phone</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {filteredMembers.map((member) => (
              <tr key={member.id}>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                  {member.cardNumber || 'N/A'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {member.firstName || ''} {member.lastName || ''}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">{member.email || 'N/A'}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">{member.phoneNumber || 'N/A'}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-2 py-1 text-xs rounded-full ${
                    member.status === 'active' ? 'bg-green-100 text-green-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {member.status || 'unknown'}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <button
                    onClick={() => handleView(member)}
                    className="text-blue-600 hover:text-blue-800 mr-3"
                  >
                    View
                  </button>
                  <button
                    onClick={() => handleEdit(member)}
                    disabled={!canManageMembers}
                    className="mr-3 text-green-600 hover:text-green-800"
                    title="Edit member"
                  >
                    Edit
                  </button>
                  {isHighestMember && (
                    <button
                      onClick={() => handleDelete(member)}
                      disabled={loading}
                      className="text-red-600 hover:text-red-800 disabled:opacity-50"
                      title="Delete member (Highest Member only)"
                    >
                      Delete
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredMembers.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            No members found
          </div>
        )}
      </div>

      {/* Mobile Card View */}
      <div className="md:hidden space-y-4">
        {filteredMembers.length === 0 ? (
          <div className="text-center py-8 text-gray-500 bg-white rounded-lg">
            No members found
          </div>
        ) : (
          filteredMembers.map((member) => (
            <div key={member.id} className="bg-white rounded-lg shadow p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1">
                  <p className="text-xs font-semibold text-gray-500 uppercase">Card Number</p>
                  <p className="text-sm font-medium">{member.cardNumber || 'N/A'}</p>
                </div>
                <span className={`px-2 py-1 text-xs rounded-full whitespace-nowrap ${
                  member.status === 'active' ? 'bg-green-100 text-green-800' :
                  'bg-red-100 text-red-800'
                }`}>
                  {member.status || 'unknown'}
                </span>
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase">Name</p>
                <p className="text-sm">{member.firstName || ''} {member.lastName || ''}</p>
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase">Email</p>
                <p className="text-sm break-all">{member.email || 'N/A'}</p>
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase">Phone</p>
                <p className="text-sm">{member.phoneNumber || 'N/A'}</p>
              </div>

              <div className="flex gap-2 pt-2 border-t">
                <button
                  onClick={() => handleView(member)}
                  className="flex-1 text-blue-600 hover:text-blue-800 py-1 text-xs font-medium rounded hover:bg-blue-50"
                >
                  View
                </button>
                <button
                  onClick={() => handleEdit(member)}
                  disabled={!canManageMembers}
                  className="flex-1 text-green-600 hover:text-green-800 py-1 text-xs font-medium rounded hover:bg-green-50 disabled:opacity-50"
                >
                  Edit
                </button>
                {isHighestMember && (
                  <button
                    onClick={() => handleDelete(member)}
                    disabled={loading}
                    className="flex-1 text-red-600 hover:text-red-800 py-1 text-xs font-medium rounded hover:bg-red-50 disabled:opacity-50"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {showAddModal && (
        <AddMemberModal
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            setShowAddModal(false);
            fetchMembers();
          }}
        />
      )}

      {showEditModal && selectedMember && (
        <EditMemberModal
          member={selectedMember}
          onClose={() => {
            setShowEditModal(false);
            setSelectedMember(null);
          }}
          onSuccess={() => {
            setShowEditModal(false);
            setSelectedMember(null);
            fetchMembers();
          }}
        />
      )}
    </div>
  );
}
