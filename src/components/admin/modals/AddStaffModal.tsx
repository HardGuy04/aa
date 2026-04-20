'use client';
import { useState } from 'react';

interface Props {
  onClose: () => void;
  onSave: (staff: any) => void;
}

export default function AddStaffModal({ onClose, onSave }: Props) {
  const [form, setForm] = useState({ name: '', email: '',password: '', role: 'staff' });
 
  const handleSubmit = (e: any) => {
    e.preventDefault();
    onSave(form);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
      <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-8 max-w-md w-full">
        <h3 className="text-2xl font-bold mb-6">Thêm nhân viên mới</h3>
        
        <input
          placeholder="Họ và tên"
          value={form.name}
          onChange={e => setForm({ ...form, name: e.target.value })}
          className="w-full border rounded-xl px-4 py-3 mb-4"
          required
        />
        <input
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={e => setForm({ ...form, email: e.target.value })}
          className="w-full border rounded-xl px-4 py-3 mb-4"
          required
        />
        <input
          type="password"
          placeholder="Mật khẩu"
          value={form.password}
          onChange={(e) => setForm({...form, password: e.target.value})}
          className="px-4 py-2 border rounded-lg"
        />
        
        <select
          value={form.role}
          onChange={e => setForm({ ...form, role: e.target.value })}
          className="w-full border rounded-xl px-4 py-3 mb-6"
        >
          <option value="staff">Nhân viên kho</option>
          <option value="admin">Admin</option>
        </select>

        <div className="flex gap-4">
          <button type="button" onClick={onClose} className="flex-1 py-4 border rounded-2xl">Hủy</button>
          <button type="submit" className="flex-1 py-4 bg-blue-600 text-white rounded-2xl">Thêm ngay</button>
        </div>
      </form>
    </div>
  );
}