import React, { useEffect, useState } from 'react';
import API from '../api';

const emptyForm = {
  itemName: '', quantityOut: '', totalQuantityOut: '', stockOutDate: '',
};

export default function StockOut() {
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [stockItems, setStockItems] = useState([]);

  const fetchRecords = async () => {
    const res = await API.get('/stockout');
    setRecords(res.data);
  };

  const fetchStockItems = async () => {
    try {
      const res = await API.get('/stockout/items');
      setStockItems(res.data); // each item: { itemName, available }
    } catch {
      setStockItems([]);
    }
  };

  useEffect(() => { fetchRecords(); fetchStockItems(); }, []);

  const validate = () => {
    const { itemName, quantityOut, totalQuantityOut, stockOutDate } = form;
    if (!itemName.trim()) return 'Please select an item.';
    const qOut = Number(quantityOut);
    const tqOut = Number(totalQuantityOut);
    if (!quantityOut || qOut <= 0) return 'Quantity Out must be a positive number.';
    if (!totalQuantityOut || tqOut <= 0) return 'Total Quantity Out must be a positive number.';
    if (tqOut < qOut) return 'Total Quantity Out must be greater than or equal to Quantity Out.';
    if (!stockOutDate) return 'Date is required.';
    if (new Date(stockOutDate) > new Date()) return 'Date cannot be in the future.';
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    const validationError = validate();
    if (validationError) { setError(validationError); return; }
    try {
      if (editId) {
        await API.put(`/stockout/${editId}`, form);
        setSuccess('Record updated successfully');
      } else {
        await API.post('/stockout', form);
        setSuccess('Stock out recorded successfully');
      }
      setForm(emptyForm);
      setEditId(null);
      setShowForm(false);
      fetchRecords();
    } catch (err) {
      setError(err.response?.data?.message || 'Error saving record');
    }
  };

  const today = new Date().toLocaleDateString('en-CA');

  const handleEdit = (rec) => {
    setForm({
      itemName: rec.itemName,
      quantityOut: rec.quantityOut,
      totalQuantityOut: rec.totalQuantityOut,
      stockOutDate: rec.stockOutDate ? new Date(rec.stockOutDate).toLocaleDateString('en-CA') : '',
    });
    setEditId(rec.stockOut_id);
    setShowForm(true);
    setError(''); setSuccess('');
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this record?')) return;
    await API.delete(`/stockout/${id}`);
    fetchRecords();
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-black">Stock Out Records</h2>
        <button
          onClick={() => { setShowForm(!showForm); setForm(emptyForm); setEditId(null); setError(''); setSuccess(''); fetchStockItems(); }}
          className="text-white px-4 py-2 rounded-lg text-sm font-semibold"
          style={{ background: '#1D4ED8' }}
        >
          {showForm ? 'Cancel' : '+ Add Stock Out'}
        </button>
      </div>

      {error && <div className="bg-red-100 text-red-700 px-4 py-2 rounded mb-4 text-sm">{error}</div>}
      {success && <div className="bg-green-100 text-green-700 px-4 py-2 rounded mb-4 text-sm">{success}</div>}

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow p-6 mb-8 grid grid-cols-1 md:grid-cols-2 gap-4" style={{ border: '1px solid #c7d2fe' }}>
          <div>
            <label className="block text-sm font-semibold text-black mb-1">Item Name</label>
            <select
              required
              className="w-full rounded-lg px-3 py-2 focus:outline-none text-black text-sm"
              style={{ border: '2px solid #1D4ED8' }}
              value={form.itemName}
              onChange={(e) => setForm({ ...form, itemName: e.target.value })}
            >
              <option value="">-- Select Item --</option>
              {stockItems.map(item => (
                <option key={item.itemName} value={item.itemName}>
                  {item.itemName} (Available: {item.available})
                </option>
              ))}
            </select>
            {stockItems.length === 0 && (
              <p className="text-xs text-red-500 mt-1">No items in stock. Add items via Stock In first.</p>
            )}
          </div>
          {[
            { label: 'Quantity Out', key: 'quantityOut', type: 'number', required: true },
            { label: 'Total Quantity Out', key: 'totalQuantityOut', type: 'number', required: true },
            { label: 'Date', key: 'stockOutDate', type: 'date', required: true, max: today },
          ].map(({ label, key, type, required, max }) => (
            <div key={key}>
              <label className="block text-sm font-semibold text-black mb-1">{label}</label>
              <input
                type={type}
                required={required}
                max={max}
                className="w-full rounded-lg px-3 py-2 focus:outline-none text-black text-sm"
                style={{ border: '2px solid #1D4ED8' }}
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              />
            </div>
          ))}
          <div className="md:col-span-2">
            <button type="submit" className="text-white px-6 py-2 rounded-lg text-sm font-semibold" style={{ background: '#312E81' }}>
              {editId ? 'Update Record' : 'Save Record'}
            </button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto rounded-xl shadow">
        <table className="min-w-full bg-white">
          <thead className="text-white text-sm" style={{ background: '#312E81' }}>
            <tr>
              {['#', 'Item Name', 'Qty Out', 'Total Qty Out', 'Date', 'Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {records.map((r, i) => (
              <tr key={r.stockOut_id} style={{ background: i % 2 === 0 ? '#EEF2FF' : '#ffffff' }}>
                <td className="px-4 py-3 text-sm text-black">{i + 1}</td>
                <td className="px-4 py-3 text-sm font-semibold text-black">{r.itemName}</td>
                <td className="px-4 py-3 text-sm text-black">{r.quantityOut}</td>
                <td className="px-4 py-3 text-sm text-black">{r.totalQuantityOut}</td>
                <td className="px-4 py-3 text-sm text-black">{r.stockOutDate ? new Date(r.stockOutDate).toLocaleDateString('en-CA') : '-'}</td>
                <td className="px-4 py-3 text-sm flex gap-2">
                  <button onClick={() => handleEdit(r)} className="text-white px-3 py-1 rounded text-xs font-medium" style={{ background: '#1D4ED8' }}>Edit</button>
                  <button onClick={() => handleDelete(r.stockOut_id)} className="text-white px-3 py-1 rounded text-xs font-medium" style={{ background: '#312E81' }}>Delete</button>
                </td>
              </tr>
            ))}
            {records.length === 0 && (
              <tr><td colSpan={6} className="text-center py-6 text-gray-400">No records found</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
