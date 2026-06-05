import React, { useEffect, useState } from 'react';
import API from '../api';

export default function Dashboard() {
  const [summary, setSummary] = useState([]);
  const [stockIn, setStockIn] = useState([]);
  const [stockOut, setStockOut] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [s, si, so] = await Promise.all([
          API.get('/reports/summary'),
          API.get('/stockin'),
          API.get('/stockout'),
        ]);
        setSummary(s.data);
        setStockIn(si.data);
        setStockOut(so.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const totalIn = stockIn.reduce((a, b) => a + b.quantityIn, 0);
  const totalOut = stockOut.reduce((a, b) => a + b.quantityOut, 0);

  if (loading) return <div className="flex justify-center mt-20 text-black text-lg font-semibold">Loading...</div>;

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <h2 className="text-2xl font-bold text-black mb-6">Dashboard</h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <div className="text-white rounded-xl p-6 shadow-lg" style={{ background: '#1D4ED8' }}>
          <p className="text-sm uppercase tracking-wide text-indigo-200">Total Stock In</p>
          <p className="text-4xl font-bold mt-2">{totalIn}</p>
        </div>
        <div className="text-white rounded-xl p-6 shadow-lg" style={{ background: '#312E81' }}>
          <p className="text-sm uppercase tracking-wide text-indigo-200">Total Stock Out</p>
          <p className="text-4xl font-bold mt-2">{totalOut}</p>
        </div>
        <div className="text-white rounded-xl p-6 shadow-lg" style={{ background: '#1e1b4b' }}>
          <p className="text-sm uppercase tracking-wide text-indigo-200">Items Tracked</p>
          <p className="text-4xl font-bold mt-2">{summary.length}</p>
        </div>
      </div>

      <h3 className="text-xl font-semibold text-black mb-3">Stock Summary by Item</h3>
      <div className="overflow-x-auto rounded-xl shadow">
        <table className="min-w-full bg-white">
          <thead className="text-white text-sm" style={{ background: '#312E81' }}>
            <tr>
              <th className="px-4 py-3 text-left">#</th>
              <th className="px-4 py-3 text-left">Item Name</th>
              <th className="px-4 py-3 text-left">Total In</th>
              <th className="px-4 py-3 text-left">Total Out</th>
              <th className="px-4 py-3 text-left">Current Stock</th>
            </tr>
          </thead>
          <tbody>
            {summary.map((row, i) => (
              <tr key={i} style={{ background: i % 2 === 0 ? '#EEF2FF' : '#ffffff' }}>
                <td className="px-4 py-3 text-sm text-black">{i + 1}</td>
                <td className="px-4 py-3 text-sm font-semibold text-black">{row.itemName}</td>
                <td className="px-4 py-3 text-sm text-black">{row.totalIn}</td>
                <td className="px-4 py-3 text-sm text-black">{row.totalOut}</td>
                <td className={`px-4 py-3 text-sm font-bold ${row.currentStock < 5 ? 'text-red-600' : 'text-green-600'}`}>
                  {row.currentStock}
                </td>
              </tr>
            ))}
            {summary.length === 0 && (
              <tr><td colSpan={5} className="text-center py-6 text-gray-400">No data available</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
