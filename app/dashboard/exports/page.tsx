'use client';

import { useState, useEffect } from 'react';
import { collection, getDocs, query, orderBy, where, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase-client';
import { exportToCSV, exportToExcel, exportToPDF, exportAnnouncementsToExcel, exportEventsToExcel } from '@/utils/export';
import toast from 'react-hot-toast';

export default function ExportsPage() {
  const [exportType, setExportType] = useState('members');
  const [dateRange, setDateRange] = useState({
    startDate: '',
    endDate: '',
  });
  const [isExporting, setIsExporting] = useState(false);
  const [recentExports, setRecentExports] = useState<any[]>([]);

  useEffect(() => {
    loadRecentExports();
  }, []);

  const loadRecentExports = () => {
    // In a real app, you'd fetch this from a database
    const stored = localStorage.getItem('recentExports');
    if (stored) {
      setRecentExports(JSON.parse(stored));
    }
  };

  const addRecentExport = (type: string, format: string) => {
    const newExport = {
      id: Date.now(),
      type,
      format: format.toUpperCase(),
      date: new Date().toLocaleDateString(),
      timestamp: new Date(),
    };

    const updated = [newExport, ...recentExports].slice(0, 5);
    setRecentExports(updated);
    localStorage.setItem('recentExports', JSON.stringify(updated));
  };

  const handleExport = async (format: 'csv' | 'excel' | 'pdf') => {
    setIsExporting(true);
    try {
      let data: any[] = [];

      // Fetch data from Firestore based on export type
      const startDate = dateRange.startDate ? new Date(dateRange.startDate) : null;
      const endDate = dateRange.endDate ? new Date(dateRange.endDate) : null;

      switch (exportType) {
        case 'members':
          const usersSnap = await getDocs(collection(db, 'users'));
          data = usersSnap.docs.map(doc => ({
            'Full Name': doc.data().fullName || '',
            'Card Number': doc.data().cardNumber || '',
            Email: doc.data().email || '',
            'Phone Number': doc.data().phoneNumber || '',
            'Joined Date': doc.data().dateJoined ? new Date(doc.data().dateJoined.toDate?.() || doc.data().dateJoined).toLocaleDateString() : '',
            Role: doc.data().role || 'member',
          }));
          break;

        case 'transactions':
          const transSnap = await getDocs(
            query(
              collection(db, 'transactions'),
              orderBy('date', 'desc')
            )
          );
          data = transSnap.docs
            .map(doc => {
              const docData = doc.data();
              const docDate = docData.date?.toDate?.() || docData.date;
              return {
                ...docData,
                date: docDate instanceof Date ? docDate.toLocaleDateString() : new Date(docDate).toLocaleDateString(),
              };
            })
            .filter(item => {
              if (!startDate || !endDate) return true;
              const itemDate = new Date(item.date);
              return itemDate >= startDate && itemDate <= endDate;
            });
          break;

        case 'loans':
          const loansSnap = await getDocs(
            query(collection(db, 'loans'), orderBy('requestDate', 'desc'))
          );
          data = loansSnap.docs.map(doc => ({
            'Member ID': doc.data().userId || '',
            Amount: doc.data().amount || 0,
            Duration: `${doc.data().duration || 0} months`,
            Status: doc.data().status || 'pending',
            'Request Date': doc.data().requestDate?.toDate?.()?.toLocaleDateString() || '',
            Purpose: doc.data().purpose || '',
          }));
          break;

        case 'savings':
          const savingsSnap = await getDocs(
            query(
              collection(db, 'deposits'),
              where('type', '==', 'savings'),
              orderBy('date', 'desc')
            )
          );
          data = savingsSnap.docs.map(doc => ({
            'Member ID': doc.data().memberId || '',
            Amount: doc.data().amount || 0,
            Type: doc.data().type || 'savings',
            Status: doc.data().status || 'pending',
            'Date': doc.data().date?.toDate?.()?.toLocaleDateString() || '',
          }));
          break;

        case 'shares':
          const sharesSnap = await getDocs(
            query(
              collection(db, 'deposits'),
              where('type', '==', 'shares'),
              orderBy('date', 'desc')
            )
          );
          data = sharesSnap.docs.map(doc => ({
            'Member ID': doc.data().memberId || '',
            Amount: doc.data().amount || 0,
            Type: doc.data().type || 'shares',
            Status: doc.data().status || 'pending',
            'Date': doc.data().date?.toDate?.()?.toLocaleDateString() || '',
          }));
          break;

        case 'announcements':
          const annSnap = await getDocs(
            query(collection(db, 'announcements'), orderBy('createdAt', 'desc'))
          );
          const announcements = annSnap.docs.map(doc => ({
            id: doc.id,
            title: doc.data().title,
            content: doc.data().content,
            type: doc.data().type,
            createdBy: doc.data().createdBy,
            createdByName: doc.data().createdByName,
            createdAt: doc.data().createdAt?.toDate?.() || new Date(),
          }));
          if (format === 'excel') {
            exportAnnouncementsToExcel(announcements);
          } else {
            data = announcements.map(a => ({
              Title: a.title,
              Type: a.type,
              'Created By': a.createdByName || a.createdBy || 'Unknown',
              'Created Date': a.createdAt.toLocaleDateString(),
            }));
          }
          break;

        case 'events':
          const eventsSnap = await getDocs(
            query(collection(db, 'events'), orderBy('eventDate', 'desc'))
          );
          const events = eventsSnap.docs.map(doc => ({
            id: doc.id,
            title: doc.data().title,
            description: doc.data().description,
            eventDate: doc.data().eventDate?.toDate?.() || new Date(),
            location: doc.data().location,
            time: doc.data().time,
            createdBy: doc.data().createdBy,
          }));
          if (format === 'excel') {
            exportEventsToExcel(events);
          } else {
            data = events.map(e => ({
              Title: e.title,
              'Event Date': e.eventDate.toLocaleDateString(),
              'Event Time': e.time || 'Not specified',
              Location: e.location || 'Not specified',
            }));
          }
          break;
      }

      // Export based on format
      if (format === 'csv') {
        if (data.length === 0) {
          toast.error('No data to export');
          setIsExporting(false);
          return;
        }
        exportToCSV(data, exportType);
      } else if (format === 'excel') {
        if (exportType !== 'announcements' && exportType !== 'events') {
          if (data.length === 0) {
            toast.error('No data to export');
            setIsExporting(false);
            return;
          }
          exportToExcel(data, exportType);
        }
      } else if (format === 'pdf') {
        if (exportType !== 'announcements' && exportType !== 'events') {
          if (data.length === 0) {
            toast.error('No data to export');
            setIsExporting(false);
            return;
          }
          exportToPDF(data, exportType);
        } else {
          toast('PDF export generates an HTML document that can be printed to PDF', {
            icon: 'ℹ️',
          });
          setIsExporting(false);
          return;
        }
      }

      addRecentExport(exportType, format);
      toast.success(`${exportType} exported as ${format.toUpperCase()}`);
    } catch (error: any) {
      console.error('Export error:', error);
      toast.error(`Failed to export ${exportType}`);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Export Data</h1>

      <div className="bg-white rounded-lg shadow p-6 max-w-2xl">
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium mb-2">Select Data Type</label>
            <select
              value={exportType}
              onChange={(e) => setExportType(e.target.value)}
              className="w-full px-4 py-2 border rounded-lg"
            >
              <option value="members">Members Information</option>
              <option value="transactions">Transactions</option>
              <option value="loans">Loans</option>
              <option value="savings">Savings</option>
              <option value="shares">Shares</option>
              <option value="announcements">Announcements</option>
              <option value="events">Events</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Date Range (Optional)</label>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Start Date</label>
                <input
                  type="date"
                  value={dateRange.startDate}
                  onChange={(e) => setDateRange({...dateRange, startDate: e.target.value})}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">End Date</label>
                <input
                  type="date"
                  value={dateRange.endDate}
                  onChange={(e) => setDateRange({...dateRange, endDate: e.target.value})}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-3">Export Format</label>
            <div className="grid grid-cols-3 gap-4">
              <button
                onClick={() => handleExport('csv')}
                disabled={isExporting}
                className={`p-4 border-2 border-gray-300 rounded-lg hover:border-green-600 hover:bg-green-50 transition-colors ${isExporting ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <div className="text-center">
                  <div className="text-3xl mb-2">📄</div>
                  <div className="font-medium">CSV</div>
                  <div className="text-xs text-gray-500">Comma Separated</div>
                </div>
              </button>
              <button
                onClick={() => handleExport('excel')}
                disabled={isExporting}
                className={`p-4 border-2 border-gray-300 rounded-lg hover:border-green-600 hover:bg-green-50 transition-colors ${isExporting ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <div className="text-center">
                  <div className="text-3xl mb-2">📊</div>
                  <div className="font-medium">Excel</div>
                  <div className="text-xs text-gray-500">Spreadsheet</div>
                </div>
              </button>
              <button
                onClick={() => handleExport('pdf')}
                disabled={isExporting}
                className={`p-4 border-2 border-gray-300 rounded-lg hover:border-green-600 hover:bg-green-50 transition-colors ${isExporting ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <div className="text-center">
                  <div className="text-3xl mb-2">📑</div>
                  <div className="font-medium">PDF</div>
                  <div className="text-xs text-gray-500">Document</div>
                </div>
              </button>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="font-medium text-blue-900 mb-2">Export Information</h3>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• CSV format is best for importing into other systems</li>
              <li>• Excel format includes formatting and formulas</li>
              <li>• PDF format is best for printing and archiving (coming soon)</li>
              <li>• All timestamps are converted to local date format</li>
            </ul>
          </div>
        </div>
      </div>

      {recentExports.length > 0 && (
        <div className="mt-6 bg-white rounded-lg shadow p-6 max-w-2xl">
          <h2 className="text-lg font-semibold mb-4">Recent Exports</h2>
          <div className="space-y-3">
            {recentExports.map((exp) => (
              <div key={exp.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <div className="font-medium capitalize">{exp.type} Data Export</div>
                  <div className="text-sm text-gray-500">Exported on {exp.date} • {exp.format} Format</div>
                </div>
                <div className="text-sm text-gray-500">✓</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
