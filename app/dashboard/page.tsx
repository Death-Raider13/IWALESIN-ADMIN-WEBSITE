"use client";

import { useEffect, useState } from "react";
import { FaUsers, FaCheckCircle, FaMoneyBillWave, FaPiggyBank } from "react-icons/fa";
import { DashboardStats } from "@/types";
import toast from "react-hot-toast";
import { auth, db } from "@/lib/firebase-client";
import { collection, getDocs, query, where, orderBy, limit } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [authReady, setAuthReady] = useState(false);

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
      fetchStats();
    }
  }, [authReady]);

  const fetchStats = async () => {
    try {
      // Fetch all users
      const usersSnapshot = await getDocs(collection(db, "users"));
      const users = usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      const totalMembers = users.length;
      const activeMembers = users.filter((u: any) => u.status === "active").length;

      // Fetch pending transactions
      const pendingTransactionsQuery = query(
        collection(db, "transactions"),
        where("status", "==", "pending")
      );
      const pendingTransactionsSnapshot = await getDocs(pendingTransactionsQuery);
      const pendingApprovals = pendingTransactionsSnapshot.size;

      // Fetch pending loans
      const pendingLoansQuery = query(
        collection(db, "loans"),
        where("status", "==", "pending")
      );
      const pendingLoansSnapshot = await getDocs(pendingLoansQuery);
      const pendingLoans = pendingLoansSnapshot.size;

      // Calculate financial totals
      let totalSavings = 0;
      let totalShares = 0;
      let totalLoans = 0;
      let totalDeposits = 0;

      for (const user of users) {
        totalSavings += (user as any).savingsBalance || 0;
        totalShares += (user as any).sharesBalance || 0;
        totalLoans += (user as any).loanBalance || 0;
        totalDeposits += (user as any).depositsBalance || 0;
      }

      // Fetch recent members
      const recentMembersQuery = query(
        collection(db, "users"),
        orderBy("dateJoined", "desc"),
        limit(5)
      );
      const recentMembersSnapshot = await getDocs(recentMembersQuery);
      const recentMembers = recentMembersSnapshot.docs.map(doc => {
        const data = doc.data();
        console.log('Recent member data:', data); // Debug log
        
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
          cardNumber: data.cardNumber || 'N/A',
          firstName,
          lastName,
          email: data.email || 'N/A',
          phoneNumber: data.phoneNumber || 'N/A',
          address: data.address || '',
          dateOfBirth: data.dateOfBirth || '',
          dateJoined: data.dateJoined?.toDate?.()?.toISOString() || new Date().toISOString(),
          nin: data.nin || '',
          nextOfKin: data.nextOfKin || '',
          nextOfKinPhone: data.nextOfKinPhone || '',
          nextOfKinNin: data.nextOfKinNin || '',
          profilePhotoUrl: data.profilePhotoUrl || '',
          savingsBalance: data.savingsBalance || 0,
          sharesBalance: data.sharesBalance || 0,
          loanBalance: data.loanBalance || 0,
          status: data.status || 'active',
          role: data.role || 'member',
          uid: data.uid || '',
        };
      });

      setStats({
        totalMembers,
        activeMembers,
        pendingApprovals,
        pendingLoans,
        totalSavings,
        totalShares,
        totalLoans,
        recentMembers,
      });
    } catch (error: any) {
      console.error("Error fetching stats:", error);
      toast.error("Failed to load dashboard stats");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-xl text-gray-600">Loading...</div>
      </div>
    );
  }

  const statCards = [
    {
      title: "Total Members",
      value: stats?.totalMembers || 0,
      icon: FaUsers,
      color: "bg-blue-500",
    },
    {
      title: "Active Members",
      value: stats?.activeMembers || 0,
      icon: FaUsers,
      color: "bg-green-500",
    },
    {
      title: "Pending Approvals",
      value: stats?.pendingApprovals || 0,
      icon: FaCheckCircle,
      color: "bg-yellow-500",
    },
    {
      title: "Pending Loans",
      value: stats?.pendingLoans || 0,
      icon: FaMoneyBillWave,
      color: "bg-orange-500",
    },
  ];

  const financialCards = [
    {
      title: "Total Savings",
      value: `₦${(stats?.totalSavings || 0).toLocaleString()}`,
      icon: FaPiggyBank,
      color: "bg-primary",
    },
    {
      title: "Total Shares",
      value: `₦${(stats?.totalShares || 0).toLocaleString()}`,
      icon: FaPiggyBank,
      color: "bg-secondary",
    },
    {
      title: "Total Loans",
      value: `₦${(stats?.totalLoans || 0).toLocaleString()}`,
      icon: FaMoneyBillWave,
      color: "bg-accent",
    },
  ];

  return (
    <div>
      <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-6 md:mb-8">Dashboard</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-6 md:mb-8">
        {statCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <div key={index} className="card">
              <div className="flex items-center justify-between gap-3">
                <div className="flex-1">
                  <p className="text-gray-600 text-xs md:text-sm mb-1">{card.title}</p>
                  <p className="text-2xl md:text-3xl font-bold text-gray-800">{card.value}</p>
                </div>
                <div className={`${card.color} p-2 md:p-4 rounded-lg flex-shrink-0`}>
                  <Icon className="text-white text-xl md:text-2xl" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 mb-6 md:mb-8">
        {financialCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <div key={index} className="card">
              <div className="flex items-center justify-between gap-3">
                <div className="flex-1">
                  <p className="text-gray-600 text-xs md:text-sm mb-1">{card.title}</p>
                  <p className="text-xl md:text-2xl font-bold text-gray-800">{card.value}</p>
                </div>
                <div className={`${card.color} p-2 md:p-4 rounded-lg flex-shrink-0`}>
                  <Icon className="text-white text-xl md:text-2xl" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="card">
        <h2 className="text-lg md:text-xl font-bold text-gray-800 mb-4">Recent Members</h2>
        {stats?.recentMembers && stats.recentMembers.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm md:text-base">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 md:py-3 px-2 md:px-4 text-xs md:text-sm">Card Number</th>
                  <th className="text-left py-2 md:py-3 px-2 md:px-4 text-xs md:text-sm">Name</th>
                  <th className="text-left py-2 md:py-3 px-2 md:px-4 text-xs md:text-sm hidden sm:table-cell">Email</th>
                  <th className="text-left py-2 md:py-3 px-2 md:px-4 text-xs md:text-sm">Join Date</th>
                  <th className="text-left py-2 md:py-3 px-2 md:px-4 text-xs md:text-sm">Status</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentMembers.map((member) => (
                  <tr key={member.id} className="border-b hover:bg-gray-50">
                    <td className="py-2 md:py-3 px-2 md:px-4 text-xs md:text-sm">{member.cardNumber || 'N/A'}</td>
                    <td className="py-2 md:py-3 px-2 md:px-4 text-xs md:text-sm">
                      {member.firstName || ''} {member.lastName || ''}
                    </td>
                    <td className="py-2 md:py-3 px-2 md:px-4 text-xs md:text-sm hidden sm:table-cell">{member.email || 'N/A'}</td>
                    <td className="py-2 md:py-3 px-2 md:px-4 text-xs md:text-sm">
                      {new Date(member.dateJoined).toLocaleDateString()}
                    </td>
                    <td className="py-2 md:py-3 px-2 md:px-4">
                      <span
                        className={`px-2 py-1 rounded-full text-xs ${
                          member.status === "active"
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {member.status || 'unknown'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-gray-600 text-sm md:text-base">No recent members</p>
        )}
      </div>
    </div>
  );
}
