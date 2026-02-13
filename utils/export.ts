/**
 * Export utilities for generating CSV, Excel, and PDF files
 */

export const exportToCSV = (data: any[], filename: string) => {
  if (data.length === 0) return;

  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(','),
    ...data.map(row => 
      headers.map(header => {
        const value = row[header];
        // Escape commas and quotes
        if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value;
      }).join(',')
    )
  ].join('\n');

  downloadFile(csvContent, `${filename}.csv`, 'text/csv');
};

export const exportToJSON = (data: any[], filename: string) => {
  const jsonContent = JSON.stringify(data, null, 2);
  downloadFile(jsonContent, `${filename}.json`, 'application/json');
};

// Export as Excel (using CSV format with .xlsx extension)
export const exportToExcel = (data: any[], filename: string) => {
  if (data.length === 0) return;

  const headers = Object.keys(data[0]);
  const csvContent = [
    headers.join(','),
    ...data.map(row => 
      headers.map(header => {
        const value = row[header];
        if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value;
      }).join(',')
    )
  ].join('\n');

  downloadFile(csvContent, `${filename}.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
};

// Export as PDF (HTML table with basic styling)
export const exportToPDF = (data: any[], filename: string) => {
  if (data.length === 0) return;

  const headers = Object.keys(data[0]);
  
  // Create HTML table
  let htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>${filename}</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          margin: 20px;
          color: #333;
        }
        h1 {
          color: #2c3e50;
          text-align: center;
          margin-bottom: 20px;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 20px;
        }
        th {
          background-color: #3498db;
          color: white;
          padding: 12px;
          text-align: left;
          font-weight: bold;
          border: 1px solid #2980b9;
        }
        td {
          padding: 10px 12px;
          border: 1px solid #bdc3c7;
        }
        tr:nth-child(even) {
          background-color: #ecf0f1;
        }
        tr:hover {
          background-color: #d5dbdb;
        }
        .footer {
          text-align: center;
          font-size: 12px;
          color: #7f8c8d;
          margin-top: 20px;
        }
      </style>
    </head>
    <body>
      <h1>${filename.charAt(0).toUpperCase() + filename.slice(1)} Report</h1>
      <table>
        <thead>
          <tr>
            ${headers.map(h => `<th>${h}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${data.map(row => `
            <tr>
              ${headers.map(h => `<td>${row[h] || ''}</td>`).join('')}
            </tr>
          `).join('')}
        </tbody>
      </table>
      <div class="footer">
        <p>Generated on ${new Date().toLocaleString()}</p>
        <p>IWALESIN Co-operative System</p>
      </div>
    </body>
    </html>
  `;

  const blob = new Blob([htmlContent], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  // Alternative: Print to PDF using browser's print dialog
  // Uncomment below to use system print dialog instead
  // const printWindow = window.open(url, '', 'width=800,height=600');
  // if (printWindow) {
  //   printWindow.print();
  // }
};

// Wrapper function for announcements export
export const exportAnnouncementsToExcel = (announcements: any[]) => {
  const formattedData = announcements.map(announcement => ({
    Title: announcement.title,
    Type: announcement.type,
    'Created By': announcement.createdByName || 'Unknown',
    'Created Date': new Date(announcement.createdAt).toLocaleDateString(),
    Content: announcement.content?.substring(0, 100) || '',
  }));
  
  exportToExcel(formattedData, 'announcements');
};

// Wrapper function for events export
export const exportEventsToExcel = (events: any[]) => {
  const formattedData = events.map(event => ({
    Title: event.title,
    'Event Date': new Date(event.eventDate).toLocaleDateString(),
    'Event Time': event.time || 'Not specified',
    Location: event.location || 'Not specified',
    'Created By': event.createdBy || 'Unknown',
    Description: event.description?.substring(0, 100) || '',
  }));
  
  exportToExcel(formattedData, 'events');
};

// Generic export function for any data
export const exportDataToExcel = (data: any[], filename: string, formatFn?: (item: any) => any) => {
  const formattedData = formatFn ? data.map(formatFn) : data;
  exportToExcel(formattedData, filename);
};

const downloadFile = (content: string, filename: string, mimeType: string) => {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const formatDateForExport = (date: string | Date): string => {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const formatCurrencyForExport = (amount: number): string => {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
  }).format(amount);
};
