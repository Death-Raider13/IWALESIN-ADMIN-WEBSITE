"use client";

import { useState } from "react";
import { FaTimes } from "react-icons/fa";
import toast from "react-hot-toast";
import { db } from "@/lib/firebase-client";
import { collection, addDoc, Timestamp } from "firebase/firestore";
import { getAdminUser } from "@/utils/auth";

interface AddAnnouncementModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export default function AddAnnouncementModal({ onClose, onSuccess }: AddAnnouncementModalProps) {
  const [formData, setFormData] = useState({
    title: "",
    content: "",
    type: "general" as "general" | "meeting" | "event" | "urgent",
    eventDate: "",
    eventLocation: "",
  });
  const [loading, setLoading] = useState(false);
  const adminUser = getAdminUser();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await addDoc(collection(db, "announcements"), {
        title: formData.title,
        content: formData.content,
        type: formData.type,
        eventDate: formData.eventDate ? Timestamp.fromDate(new Date(formData.eventDate)) : null,
        eventLocation: formData.eventLocation || null,
        createdBy: adminUser?.id || "admin",
        createdByName: adminUser?.name || "Admin",
        createdAt: Timestamp.now(),
      });
      toast.success("Announcement created successfully");
      onSuccess();
    } catch (error: any) {
      console.error("Error creating announcement:", error);
      toast.error("Failed to create announcement");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Create Announcement</h2>
          <button onClick={onClose} className="text-gray-600 hover:text-gray-800">
            <FaTimes className="text-xl" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Title *
            </label>
            <input
              type="text"
              required
              className="input-field"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Type *
            </label>
            <select
              required
              className="input-field"
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
            >
              <option value="general">General</option>
              <option value="meeting">Meeting</option>
              <option value="event">Event</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Content *
            </label>
            <textarea
              required
              className="input-field"
              rows={6}
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
            />
          </div>

          {(formData.type === "meeting" || formData.type === "event") && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Event Date & Time
                </label>
                <input
                  type="datetime-local"
                  className="input-field"
                  value={formData.eventDate}
                  onChange={(e) => setFormData({ ...formData, eventDate: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Event Location
                </label>
                <input
                  type="text"
                  className="input-field"
                  value={formData.eventLocation}
                  onChange={(e) => setFormData({ ...formData, eventLocation: e.target.value })}
                />
              </div>
            </>
          )}

          <div className="flex justify-end space-x-4 mt-6">
            <button type="button" onClick={onClose} className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn-primary disabled:opacity-50">
              {loading ? "Creating..." : "Create Announcement"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
