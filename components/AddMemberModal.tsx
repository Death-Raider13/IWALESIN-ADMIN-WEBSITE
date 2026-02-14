"use client";

import { useState } from "react";
import { FaTimes, FaUpload } from "react-icons/fa";
import toast from "react-hot-toast";
import { db } from "@/lib/firebase-client";
import { collection, getDocs } from "firebase/firestore";

interface AddMemberModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export default function AddMemberModal({ onClose, onSuccess }: AddMemberModalProps) {
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phoneNumber: "",
    address: "",
    dateOfBirth: "",
    dateJoined: "", // New field for when they actually joined
    nin: "",
    nextOfKin: "",
    nextOfKinPhone: "",
    nextOfKinNin: "",
  });
  const [profileImage, setProfileImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast.error('Please select an image file');
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image size should be less than 5MB');
        return;
      }

      setProfileImage(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const uploadToCloudinary = async (file: File): Promise<string> => {
    const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

    if (!cloudName || !uploadPreset) {
      throw new Error('Cloudinary configuration missing');
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', uploadPreset);
    formData.append('folder', 'iwalesin/profiles');

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      {
        method: 'POST',
        body: formData,
      }
    );

    if (!response.ok) {
      throw new Error('Failed to upload image');
    }

    const data = await response.json();
    return data.secure_url;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      let profilePhotoUrl = "";

      // Upload profile image to Cloudinary if provided
      if (profileImage) {
        setUploadingImage(true);
        try {
          profilePhotoUrl = await uploadToCloudinary(profileImage);
          toast.success('Profile image uploaded successfully');
        } catch (error) {
          console.error('Error uploading image:', error);
          toast.error('Failed to upload profile image');
          setUploadingImage(false);
          setLoading(false);
          return;
        }
        setUploadingImage(false);
      }

      // Get all existing card numbers to find the highest sequence number
      const usersSnapshot = await getDocs(collection(db, "users"));
      
      // Extract all sequence numbers from existing card numbers
      let maxSequence = 0;
      usersSnapshot.docs.forEach(doc => {
        const cardNumber = doc.data().cardNumber;
        if (cardNumber) {
          // Extract the sequence number from format: YYYY-IWALESIN-XXX
          const match = cardNumber.match(/-IWALESIN-(\d+)$/);
          if (match) {
            const sequence = parseInt(match[1], 10);
            if (sequence > maxSequence) {
              maxSequence = sequence;
            }
          }
        }
      });
      
      // Generate next sequence number
      const nextSequence = maxSequence + 1;
      const paddedNumber = String(nextSequence).padStart(3, '0');
      
      // Extract year from dateJoined
      const joinYear = new Date(formData.dateJoined).getFullYear();
      const cardNumber = `${joinYear}-IWALESIN-${paddedNumber}`;

      // Use card number as the default password
      const defaultPassword = cardNumber;

      // Call API route to create member using Admin SDK
      const response = await fetch('/api/members/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          phoneNumber: formData.phoneNumber,
          address: formData.address,
          dateOfBirth: formData.dateOfBirth,
          dateJoined: formData.dateJoined,
          nin: formData.nin,
          nextOfKin: formData.nextOfKin,
          nextOfKinPhone: formData.nextOfKinPhone,
          nextOfKinNin: formData.nextOfKinNin,
          profilePhotoUrl,
          cardNumber,
          defaultPassword,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to create member');
      }

      toast.success(`Member added successfully!\n\nCard Number: ${cardNumber}\nPassword: ${defaultPassword}\n\nPlease share these credentials with the member.`, {
        duration: 10000,
      });
      onSuccess();
    } catch (error: any) {
      console.error("Error adding member:", error);
      toast.error(error.message || "Failed to add member");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg p-4 md:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4 md:mb-6">
          <h2 className="text-xl md:text-2xl font-bold text-gray-800">Add New Member</h2>
          <button onClick={onClose} className="text-gray-600 hover:text-gray-800">
            <FaTimes className="text-lg md:text-xl" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Profile Picture Upload */}
          <div className="flex flex-col items-center mb-4 md:mb-6">
            <label className="block text-xs md:text-sm font-medium text-gray-700 mb-2">
              Profile Picture
            </label>
            <div className="relative">
              {imagePreview ? (
                <div className="relative">
                  <img
                    src={imagePreview}
                    alt="Profile preview"
                    className="w-24 h-24 md:w-32 md:h-32 rounded-full object-cover border-4 border-gray-200"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setProfileImage(null);
                      setImagePreview("");
                    }}
                    className="absolute top-0 right-0 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                  >
                    <FaTimes className="text-xs" />
                  </button>
                </div>
              ) : (
                <div className="w-24 h-24 md:w-32 md:h-32 rounded-full bg-gray-100 flex items-center justify-center border-2 border-dashed border-gray-300">
                  <FaUpload className="text-gray-400 text-lg md:text-2xl" />
                </div>
              )}
            </div>
            <input
              type="file"
              id="profileImage"
              accept="image/*"
              onChange={handleImageChange}
              className="hidden"
            />
            <label
              htmlFor="profileImage"
              className="mt-3 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 cursor-pointer text-xs md:text-sm"
            >
              {imagePreview ? 'Change Photo' : 'Upload Photo'}
            </label>
            <p className="text-xs text-gray-500 mt-2">Max size: 5MB (JPG, PNG)</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs md:text-sm font-medium text-gray-700 mb-2">
                First Name *
              </label>
              <input
                type="text"
                required
                className="input-field"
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
                className="input-field"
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
              className="input-field"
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
              className="input-field"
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
              className="input-field"
              rows={3}
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs md:text-sm font-medium text-gray-700 mb-2">
                Date of Birth *
              </label>
              <input
                type="date"
                required
                className="input-field"
                value={formData.dateOfBirth}
                onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs md:text-sm font-medium text-gray-700 mb-2">
                Date Joined *
              </label>
              <input
                type="date"
                required
                className="input-field"
                value={formData.dateJoined}
                onChange={(e) => setFormData({ ...formData, dateJoined: e.target.value })}
              />
              <p className="text-xs text-gray-500 mt-1">Year will be used for card number</p>
            </div>
          </div>

          <div>
            <label className="block text-xs md:text-sm font-medium text-gray-700 mb-2">
              NIN (National Identification Number) *
            </label>
            <input
              type="text"
              required
              className="input-field"
              placeholder="12345678901"
              maxLength={11}
              value={formData.nin}
              onChange={(e) => setFormData({ ...formData, nin: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs md:text-sm font-medium text-gray-700 mb-2">
                Next of Kin Name *
              </label>
              <input
                type="text"
                required
                className="input-field"
                value={formData.nextOfKin}
                onChange={(e) => setFormData({ ...formData, nextOfKin: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs md:text-sm font-medium text-gray-700 mb-2">
                Next of Kin Phone *
              </label>
              <input
                type="tel"
                required
                className="input-field"
                value={formData.nextOfKinPhone}
                onChange={(e) => setFormData({ ...formData, nextOfKinPhone: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs md:text-sm font-medium text-gray-700 mb-2">
              Next of Kin NIN *
            </label>
            <input
              type="text"
              required
              className="input-field"
              placeholder="12345678901"
              maxLength={11}
              value={formData.nextOfKinNin}
              onChange={(e) => setFormData({ ...formData, nextOfKinNin: e.target.value })}
            />
          </div>

          <div className="flex flex-col md:flex-row justify-end gap-3 md:gap-4 mt-6">
            <button type="button" onClick={onClose} className="px-4 md:px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm md:text-base order-2 md:order-1">
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={loading || uploadingImage} 
              className="btn-primary disabled:opacity-50 flex items-center justify-center gap-2 text-sm md:text-base order-1 md:order-2"
            >
              {uploadingImage ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Uploading Image...
                </>
              ) : loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Adding Member...
                </>
              ) : (
                "Add Member"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
