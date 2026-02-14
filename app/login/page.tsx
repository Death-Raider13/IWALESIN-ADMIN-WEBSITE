"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FaUser, FaLock } from "react-icons/fa";
import toast from "react-hot-toast";
import { setAuthToken, setAdminUser } from "@/utils/auth";
import { UserRole } from "@/types";
import { signInWithCustomToken } from "firebase/auth";
import { auth } from "@/lib/firebase-client";

export default function LoginPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    identifier: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Call the API route for authentication
      // The API route handles both card number and email login
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          identifier: formData.identifier.trim(),
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        toast.error(data.error || 'Login failed');
        setLoading(false);
        return;
      }

      // Sign in with custom token to authenticate Firebase client SDK
      try {
        await signInWithCustomToken(auth, data.token);
        console.log('Firebase client SDK authenticated');
      } catch (firebaseError: any) {
        console.error('Firebase client auth error:', firebaseError);
        toast.error('Authentication failed. Please try again.');
        setLoading(false);
        return;
      }

      // Store authentication token for API calls
      setAuthToken(data.token);
      
      // Store user info
      setAdminUser({
        id: data.user.uid,
        name: data.user.displayName || 'Admin User',
        email: data.user.email || '',
        role: UserRole.HIGHEST_MEMBER,
        phoneNumber: data.user.phoneNumber || '',
        createdAt: new Date().toISOString(),
      });

      toast.success('Welcome back!');
      router.push("/dashboard");
    } catch (error: any) {
      console.error('Login error:', error);
      toast.error('Login failed. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-600 to-green-800 p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-6 md:p-8 w-full max-w-md">
        <div className="text-center mb-6 md:mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-green-700 mb-2">
            Iwalesin Admin
          </h1>
          <p className="text-gray-600 text-sm md:text-base">Sign in to manage the cooperative</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 md:space-y-6">
          <div>
            <label className="block text-xs md:text-sm font-medium text-gray-700 mb-2">
              Card Number / Email
            </label>
            <div className="relative">
              <FaUser className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                required
                className="w-full pl-10 pr-4 py-2 md:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm md:text-base"
                placeholder="2026-IWALESIN-001"
                value={formData.identifier}
                onChange={(e) =>
                  setFormData({ ...formData, identifier: e.target.value })
                }
              />
            </div>
            <p className="mt-1 text-xs text-gray-500">
              Use your card number (YYYY-IWALESIN-XXX) or email address
            </p>
          </div>

          <div>
            <label className="block text-xs md:text-sm font-medium text-gray-700 mb-2">
              Password
            </label>
            <div className="relative">
              <FaLock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="password"
                required
                className="w-full pl-10 pr-4 py-2 md:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm md:text-base"
                placeholder="••••••••"
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-600 text-white py-2 md:py-3 text-sm md:text-base font-medium rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="mt-6 text-center text-xs md:text-sm text-gray-600">
          <p>Iwalesin Cooperative Society</p>
          <p className="mt-1">Administrative Access Only</p>
        </div>
      </div>
    </div>
  );
}
