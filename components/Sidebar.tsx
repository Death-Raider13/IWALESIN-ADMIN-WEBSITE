'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [userRole, setUserRole] = useState<'SENIOR_MEMBER' | 'admin'>('SENIOR_MEMBER');
  const [userName, setUserName] = useState('Admin User');

  useEffect(() => {
    // Get user info from localStorage
    const userStr = localStorage.getItem('adminUser');
    if (userStr) {
      const user = JSON.parse(userStr);
      setUserRole(user.role);
      setUserName(user.name);
    }
  }, []);

  const menuItems = [
    { href: '/dashboard', label: 'Dashboard', icon: '📊' },
    { href: '/dashboard/members', label: 'Members', icon: '👥' },
    { href: '/dashboard/deposits', label: 'Deposits', icon: '💰' },
    { href: '/dashboard/savings', label: 'Savings', icon: '🏦' },
    { href: '/dashboard/shares', label: 'Shares', icon: '📈' },
    { href: '/dashboard/loans', label: 'Loans', icon: '🏦' },
    { href: '/dashboard/repayments', label: 'Repayments', icon: '💳' },
    { href: '/dashboard/announcements', label: 'Announcements', icon: '📢' },
    { href: '/dashboard/events', label: 'Events', icon: '📅' },
    { href: '/dashboard/exports', label: 'Export Data', icon: '📥' },
  ];

  const handleLogout = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('adminUser');
    router.push('/login');
  };

  return (
    <aside className="w-64 bg-white border-r min-h-screen flex flex-col">
      <div className="p-6 border-b">
        <h2 className="text-xl font-bold text-green-700">IWALESIN Admin</h2>
        <p className="text-sm text-gray-600 mt-2">{userName}</p>
        <p className="text-xs text-gray-500 mt-1">
          {userRole === 'admin' ? 'Highest Member' : 'Senior Member'}
        </p>
      </div>
      <nav className="flex-1 px-3 py-4">
        {menuItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg mb-1 transition-colors ${
              pathname === item.href
                ? 'bg-green-50 text-green-700 font-medium'
                : 'text-gray-700 hover:bg-gray-50'
            }`}
          >
            <span className="text-xl">{item.icon}</span>
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>
      <div className="p-4 border-t">
        <button 
          onClick={handleLogout}
          className="w-full text-left px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
        >
          🚪 Logout
        </button>
      </div>
    </aside>
  );
}
