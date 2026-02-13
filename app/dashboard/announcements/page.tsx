"use client";

import { useEffect, useState } from "react";
import { FaPlus, FaEdit, FaTrash, FaDownload } from "react-icons/fa";
import { Announcement } from "@/types";
import toast from "react-hot-toast";
import { exportAnnouncementsToExcel } from "@/utils/export";
import AddAnnouncementModal from "@/components/AddAnnouncementModal";
import EditAnnouncementModal from "@/components/EditAnnouncementModal";
import { auth, db } from "@/lib/firebase-client";
import { collection, getDocs, doc, deleteDoc, query, orderBy } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";

export default function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [authReady, setAuthReady] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null);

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
      fetchAnnouncements();
    }
  }, [authReady]);

  const fetchAnnouncements = async () => {
    try {
      const announcementsQuery = query(collection(db, "announcements"), orderBy("createdAt", "desc"));
      const announcementsSnapshot = await getDocs(announcementsQuery);
      const announcementsData = announcementsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
        eventDate: doc.data().eventDate?.toDate?.()?.toISOString(),
      })) as Announcement[];
      setAnnouncements(announcementsData);
    } catch (error: any) {
      console.error("Error fetching announcements:", error);
      toast.error("Failed to load announcements");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (announcement: Announcement) => {
    setSelectedAnnouncement(announcement);
    setShowEditModal(true);
  };

  const handleDelete = async (announcementId: string) => {
    if (!confirm("Are you sure you want to delete this announcement?")) {
      return;
    }

    try {
      await deleteDoc(doc(db, "announcements", announcementId));
      toast.success("Announcement deleted successfully");
      fetchAnnouncements();
    } catch (error: any) {
      console.error("Error deleting announcement:", error);
      toast.error("Failed to delete announcement");
    }
  };

  const handleExport = () => {
    exportAnnouncementsToExcel(announcements);
    toast.success("Announcements exported successfully");
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "urgent":
        return "bg-red-100 text-red-800";
      case "meeting":
        return "bg-blue-100 text-blue-800";
      case "event":
        return "bg-purple-100 text-purple-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-full">Loading...</div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Announcements</h1>
        <div className="flex space-x-4">
          <button onClick={handleExport} className="btn-secondary flex items-center space-x-2">
            <FaDownload />
            <span>Export</span>
          </button>
          <button onClick={() => setShowAddModal(true)} className="btn-primary flex items-center space-x-2">
            <FaPlus />
            <span>Create Announcement</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {announcements.map((announcement) => (
          <div key={announcement.id} className="card">
            <div className="flex justify-between items-start mb-4">
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-2">
                  <h3 className="text-xl font-bold text-gray-800">{announcement.title}</h3>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getTypeColor(announcement.type)}`}>
                    {announcement.type}
                  </span>
                </div>
                <p className="text-sm text-gray-600">
                  By {announcement.createdByName} on{" "}
                  {new Date(announcement.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => handleEdit(announcement)}
                  className="text-blue-600 hover:text-blue-800 p-2"
                >
                  <FaEdit />
                </button>
                <button
                  onClick={() => handleDelete(announcement.id)}
                  className="text-red-600 hover:text-red-800 p-2"
                >
                  <FaTrash />
                </button>
              </div>
            </div>

            <p className="text-gray-700 mb-4 whitespace-pre-wrap">{announcement.content}</p>

            {(announcement.eventDate || announcement.eventLocation) && (
              <div className="bg-blue-50 p-4 rounded-lg">
                {announcement.eventDate && (
                  <p className="text-sm text-gray-700">
                    <span className="font-semibold">Date:</span>{" "}
                    {new Date(announcement.eventDate).toLocaleString()}
                  </p>
                )}
                {announcement.eventLocation && (
                  <p className="text-sm text-gray-700 mt-1">
                    <span className="font-semibold">Location:</span> {announcement.eventLocation}
                  </p>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {announcements.length === 0 && (
        <div className="card text-center py-12">
          <p className="text-gray-600 text-lg">No announcements yet</p>
        </div>
      )}

      {showAddModal && (
        <AddAnnouncementModal
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            setShowAddModal(false);
            fetchAnnouncements();
          }}
        />
      )}

      {showEditModal && selectedAnnouncement && (
        <EditAnnouncementModal
          announcement={selectedAnnouncement}
          onClose={() => {
            setShowEditModal(false);
            setSelectedAnnouncement(null);
          }}
          onSuccess={() => {
            setShowEditModal(false);
            setSelectedAnnouncement(null);
            fetchAnnouncements();
          }}
        />
      )}
    </div>
  );
}
