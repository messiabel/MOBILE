import React, { useEffect, useState } from 'react';
import { jsPDF } from 'jspdf';
import API from '../api';

export default function Reports() {
  const [summary, setSummary] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    API.get('/reports/summary').then(res => {
      setSummary(res.data);
      setLoading(false);
    });
  }, []);

  const filtered = summary.filter(r =>
    r.itemName.toLowerCase().includes(search.toLowerCase())
  );

  const handlePrintPDF = () => {
    const doc = new jsPDF();
    const title = 'Stock Report';
    const marginLeft = 14;
    let cursorY = 22;
    const lineHeight = 8;
    const pageHeight = doc.internal.pageSize.getHeight();

    doc.setFontSize(18);
    doc.text(title, marginLeft, cursorY);
    cursorY += 10;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    const columns = ['#', 'Item Name', 'Total In', 'Total Out', 'Current Stock', 'Status'];
    const colX = [marginLeft, 24, 90, 118, 145, 175];
    columns.forEach((text, index) => doc.text(text, colX[index], cursorY));

    doc.setFont('helvetica', 'normal');
    cursorY += lineHeight;

    filtered.forEach((row, index) => {
      if (cursorY > pageHeight - 20) {
        doc.addPage();
        cursorY = 20;
        doc.setFont('helvetica', 'bold');
        columns.forEach((text, colIndex) => doc.text(text, colX[colIndex], cursorY));
        doc.setFont('helvetica', 'normal');
        cursorY += lineHeight;
      }

      const status = row.currentStock <= 0 ? 'Out of Stock' : row.currentStock < 5 ? 'Low Stock' : 'In Stock';
      doc.text(`${index + 1}`, colX[0], cursorY);
      doc.text(row.itemName, colX[1], cursorY, { maxWidth: 60 });
      doc.text(`${row.totalIn}`, colX[2], cursorY);
      doc.text(`${row.totalOut}`, colX[3], cursorY);
      doc.text(`${row.currentStock}`, colX[4], cursorY);
      doc.text(status, colX[5], cursorY);
      cursorY += lineHeight;
    });

    doc.save('stock-report.pdf');
  };

  if (loading) return <div className="flex justify-center mt-20 text-black text-lg font-semibold">Loading...</div>;

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <h2 className="text-2xl font-bold text-black mb-6">Stock Report</h2>

      <div className="mb-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <input
          type="text"
          placeholder="Search item..."
          className="rounded-lg px-4 py-2 text-sm w-full md:w-64 focus:outline-none text-black"
          style={{ border: '2px solid #1D4ED8' }}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button
          type="button"
          onClick={handlePrintPDF}
          className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 text-sm font-semibold"
        >
          Download PDF
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl shadow">
        <table className="min-w-full bg-white">
          <thead className="text-white text-sm" style={{ background: '#312E81' }}>
            <tr>
              <th className="px-4 py-3 text-left">#</th>
              <th className="px-4 py-3 text-left">Item Name</th>
              <th className="px-4 py-3 text-left">Total In</th>
              <th className="px-4 py-3 text-left">Total Out</th>
              <th className="px-4 py-3 text-left">Current Stock</th>
              <th className="px-4 py-3 text-left">Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row, i) => (
              <tr key={i} style={{ background: i % 2 === 0 ? '#EEF2FF' : '#ffffff' }}>
                <td className="px-4 py-3 text-sm text-black">{i + 1}</td>
                <td className="px-4 py-3 text-sm font-semibold text-black">{row.itemName}</td>
                <td className="px-4 py-3 text-sm text-black">{row.totalIn}</td>
                <td className="px-4 py-3 text-sm text-black">{row.totalOut}</td>
                <td className="px-4 py-3 text-sm font-bold text-black">{row.currentStock}</td>
                <td className="px-4 py-3 text-sm">
                  <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                    row.currentStock <= 0
                      ? 'bg-red-100 text-red-700'
                      : row.currentStock < 5
                      ? 'bg-yellow-100 text-yellow-700'
                      : 'bg-indigo-100 text-indigo-800'
                  }`}>
                    {row.currentStock <= 0 ? 'Out of Stock' : row.currentStock < 5 ? 'Low Stock' : 'In Stock'}
                  </span>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={6} className="text-center py-6 text-gray-400">No records found</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="text-white rounded-xl p-4 shadow" style={{ background: '#1D4ED8' }}>
          <p className="text-sm text-indigo-200">Total Items Tracked</p>
          <p className="text-2xl font-bold">{summary.length}</p>
        </div>
        <div className="text-white rounded-xl p-4 shadow" style={{ background: '#312E81' }}>
          <p className="text-sm text-indigo-200">Low Stock Items</p>
          <p className="text-2xl font-bold">{summary.filter(r => r.currentStock > 0 && r.currentStock < 5).length}</p>
        </div>
        <div className="text-white rounded-xl p-4 shadow" style={{ background: '#1e1b4b' }}>
          <p className="text-sm text-indigo-200">Out of Stock Items</p>
          <p className="text-2xl font-bold">{summary.filter(r => r.currentStock <= 0).length}</p>
        </div>
      </div>
    </div>
  );
}
