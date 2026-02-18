"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FaUser, FaLock } from "react-icons/fa";
import toast from "react-hot-toast";
import { setAuthToken, setAdminUser } from "@/utils/auth";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth, db } from "@/lib/firebase-client";
import { collection, query, where, getDocs, limit as firestoreLimit } from "firebase/firestore";

export default function LoginPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    identifier: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);

  const normalizeCardNumber = (input: string) => {
    return input.trim().replace(/\s+/g, "").toUpperCase();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      let email = formData.identifier.trim();
      let userData: any = null;

      // If identifier is not an email, find user by card number
      if (!email.includes('@')) {
        email = normalizeCardNumber(email);

        // Validate card number format
        const cardPattern = /^\d{4}-IWALESIN-\d{3}$/;
        if (!cardPattern.test(email)) {
          toast.error('Invalid format. Use: YYYY-IWALESIN-XXX or email');
          setLoading(false);
          return;
        }

        // Find user by card number
        try {
          const usersRef = collection(db, 'users');
          const q = query(usersRef, where('cardNumber', '==', email), firestoreLimit(1));
          const querySnapshot = await getDocs(q);
          
          if (querySnapshot.empty) {
            toast.error('Card number not found');
            setLoading(false);
            return;
          }
          
          const doc = querySnapshot.docs[0];
          userData = { id: doc.id, ...doc.data() };
          email = userData.email;
        } catch (error: any) {
          console.error('Error fetching user:', error);
          toast.error('Error finding user. Please try with email.');
          setLoading(false);
          return;
        }
      }

      // Sign in with Firebase
      try {
        const userCredential = await signInWithEmailAndPassword(
          auth,
          email,
          formData.password
        );

        const user = userCredential.user;
        const token = await user.getIdToken();

        // If we don't have userData yet (logged in with email), fetch it
        if (!userData && user.email) {
          const usersRef = collection(db, 'users');
          const q = query(usersRef, where('email', '==', user.email), firestoreLimit(1));
          const querySnapshot = await getDocs(q);
          
          if (!querySnapshot.empty) {
            const doc = querySnapshot.docs[0];
            userData = { id: doc.id, ...doc.data() };
          }
        }

        setAuthToken(token);
        setAdminUser({
          id: user.uid,
          name: userData?.fullName || 'Admin User',
          email: user.email || '',
          role: userData?.role || 'admin',
          phoneNumber: userData?.phoneNumber || '',
          createdAt: new Date().toISOString(),
        });

        toast.success('Welcome back!');
        router.push("/dashboard");
      } catch (authError: any) {
        console.error('Auth error:', authError);
        
        let errorMessage = 'Invalid email or password';
        if (authError.code === 'auth/user-not-found') {
          errorMessage = 'User not found';
        } else if (authError.code === 'auth/wrong-password') {
          errorMessage = 'Incorrect password';
        } else if (authError.code === 'auth/invalid-credential') {
          errorMessage = 'Invalid email or password';
        } else if (authError.code === 'auth/too-many-requests') {
          errorMessage = 'Too many attempts. Please try again later';
        }
        
        toast.error(errorMessage);
        setLoading(false);
      }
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
