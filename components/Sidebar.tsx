'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export default function Sidebar({ isOpen = true, onClose }: SidebarProps) {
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

  const handleNavClick = () => {
    // Close sidebar on mobile when a link is clicked
    if (onClose && typeof window !== 'undefined' && window.innerWidth < 768) {
      onClose();
    }
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 md:hidden z-30"
          onClick={onClose}
        />
      )}
      
      {/* Sidebar */}
      <aside 
        className={`fixed md:static w-64 bg-white border-r h-screen md:min-h-screen flex flex-col transition-all duration-300 z-40 
          ${isOpen ? 'left-0' : '-left-64'} md:left-0`}
      >
        <div className="p-4 md:p-6 border-b flex-shrink-0">
          <h2 className="text-lg md:text-xl font-bold text-green-700">IWALESIN</h2>
          <p className="text-xs md:text-sm text-gray-600 mt-2">{userName}</p>
          <p className="text-xs text-gray-500 mt-1">
            {userRole === 'admin' ? 'Highest Member' : 'Senior Member'}
          </p>
        </div>
        <nav className="flex-1 px-2 md:px-3 py-4 space-y-1 overflow-y-auto">
          {menuItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={handleNavClick}
              className={`flex items-center gap-2 md:gap-3 px-3 md:px-4 py-2 md:py-3 rounded-lg transition-colors text-sm md:text-base ${
                pathname === item.href
                  ? 'bg-green-50 text-green-700 font-medium'
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <span className="text-lg md:text-xl flex-shrink-0">{item.icon}</span>
              <span className="hidden md:inline">{item.label}</span>
              <span className="md:hidden text-xs whitespace-nowrap overflow-hidden text-ellipsis">
                {item.label}
              </span>
            </Link>
          ))}
        </nav>
        <div className="p-3 md:p-4 border-t flex-shrink-0">
          <button 
            onClick={() => {
              handleLogout();
              onClose?.();
            }}
            className="w-full text-left px-3 md:px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors text-sm md:text-base"
          >
            🚪 Logout
          </button>
        </div>
      </aside>
    </>
  );
}
