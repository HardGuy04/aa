'use client';

import { useEffect, useMemo, useState } from 'react';
import AddStaffModal from '@/components/admin/modals/AddStaffModal';
import './users.css';

type User = {
  id: number | string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  isActive?: boolean;
};

export default function UsersPage() {
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

  const [users, setUsers] = useState<User[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | number | null>(null);
  const [error, setError] = useState('');

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const getToken = () => {
    if (typeof window === 'undefined') return null;

    return (
      localStorage.getItem('token') ||
      localStorage.getItem('accessToken') ||
      sessionStorage.getItem('token') ||
      sessionStorage.getItem('accessToken')
    );
  };

  const buildHeaders = (isJson = false) => {
    const token = getToken();

    return {
      ...(isJson ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  const normalizeUser = (item: any): User => {
    return {
      id: item?.id ?? item?._id ?? '',
      firstName:
        item?.firstName ??
        item?.first_name ??
        item?.name?.split(' ')?.slice(0, -1)?.join(' ') ??
        '',
      lastName:
        item?.lastName ??
        item?.last_name ??
        item?.name?.split(' ')?.slice(-1)?.join(' ') ??
        '',
      email: item?.email ?? '',
      role: item?.role ?? item?.userRole ?? 'USER',
      isActive:
        typeof item?.isActive === 'boolean'
          ? item.isActive
          : typeof item?.active === 'boolean'
          ? item.active
          : true,
    };
  };

  const extractUsers = (data: any): User[] => {
    if (Array.isArray(data)) return data.map(normalizeUser);
    if (Array.isArray(data?.data)) return data.data.map(normalizeUser);
    if (Array.isArray(data?.items)) return data.items.map(normalizeUser);
    if (Array.isArray(data?.users)) return data.users.map(normalizeUser);
    return [];
  };

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError('');

      const res = await fetch(`${API_BASE_URL}/api/users`, {
        method: 'GET',
        headers: buildHeaders(),
        cache: 'no-store',
      });

      if (!res.ok) {
        throw new Error(`Lấy danh sách người dùng thất bại (${res.status})`);
      }

      const data = await res.json();
      const normalizedUsers = extractUsers(data);
      setUsers(normalizedUsers);
    } catch (err: any) {
      console.error('Fetch users error:', err);
      setError(err?.message || 'Không thể tải danh sách người dùng');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleDeleteUser = async (user: User) => {
    const fullName = `${user.firstName} ${user.lastName}`.trim();

    if (!window.confirm(`Bạn có chắc muốn xóa người dùng ${fullName || user.email}?`)) {
      return;
    }

    try {
      setDeletingId(user.id);
      setError('');

      const res = await fetch(`${API_BASE_URL}/api/users/${user.id}`, {
        method: 'DELETE',
        headers: buildHeaders(),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Xóa người dùng thất bại (${res.status})`);
      }

      await fetchUsers();
    } catch (err: any) {
      console.error('Delete user error:', err);
      setError(err?.message || 'Xóa người dùng thất bại');
    } finally {
      setDeletingId(null);
    }
  };

  const handleAddStaff = async (newStaff: any) => {
    try {
      setIsSubmitting(true);
      setError('');

      const payload = {
        firstName: newStaff?.firstName ?? '',
        lastName: newStaff?.lastName ?? '',
        email: newStaff?.email ?? '',
        password: newStaff?.password ?? '',
        role: newStaff?.role ?? 'STAFF',
      };

      const res = await fetch(`${API_BASE_URL}/api/users`, {
        method: 'POST',
        headers: buildHeaders(true),
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Thêm nhân viên thất bại (${res.status})`);
      }

      setShowAddModal(false);
      setCurrentPage(1);
      await fetchUsers();
    } catch (err: any) {
      console.error('Create user error:', err);
      setError(err?.message || 'Thêm nhân viên thất bại');
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(users.length / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedUsers = useMemo(() => {
    return users.slice(
      (safeCurrentPage - 1) * pageSize,
      safeCurrentPage * pageSize,
    );
  }, [users, safeCurrentPage, pageSize]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
    if (currentPage < 1) setCurrentPage(1);
  }, [currentPage, totalPages]);

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setPageSize(Number(e.target.value));
    setCurrentPage(1);
  };

  const renderPageNumbers = () => {
    const pages: JSX.Element[] = [];
    const maxVisible = 7;

    if (totalPages <= maxVisible) {
      for (let p = 1; p <= totalPages; p++) {
        pages.push(
          <button
            key={p}
            onClick={() => setCurrentPage(p)}
            className={`px-4 py-2 border rounded font-medium min-w-[40px] ${
              safeCurrentPage === p
                ? 'bg-blue-600 text-white border-blue-600'
                : 'hover:bg-gray-100 border-gray-300'
            }`}
          >
            {p}
          </button>
        );
      }
    } else {
      let start = Math.max(1, safeCurrentPage - 3);
      let end = Math.min(totalPages, start + maxVisible - 1);

      if (start > 1) {
        pages.push(
          <button
            key={1}
            onClick={() => setCurrentPage(1)}
            className="px-4 py-2 border rounded border-gray-300"
          >
            1
          </button>
        );

        pages.push(<span key="start">...</span>);
      }

      for (let p = start; p <= end; p++) {
        pages.push(
          <button
            key={p}
            onClick={() => setCurrentPage(p)}
            className={`px-4 py-2 border rounded font-medium ${
              safeCurrentPage === p
                ? 'bg-blue-600 text-white border-blue-600'
                : 'hover:bg-gray-100 border-gray-300'
            }`}
          >
            {p}
          </button>
        );
      }

      if (end < totalPages) {
        pages.push(<span key="end">...</span>);

        pages.push(
          <button
            key={totalPages}
            onClick={() => setCurrentPage(totalPages)}
            className="px-4 py-2 border rounded border-gray-300"
          >
            {totalPages}
          </button>
        );
      }
    }

    return pages;
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Quản lý Người dùng</h1>

        <div className="flex gap-3">
          <button
            onClick={() => setShowAddModal(true)}
            className="butonadd"
            disabled={isSubmitting || loading}
          >
            + Thêm nhân viên
          </button>
        </div>
      </div>

      {error && (
        <div
          style={{
            marginBottom: '16px',
            padding: '12px 16px',
            background: '#ffe5e5',
            color: '#c62828',
            borderRadius: '8px',
            border: '1px solid #f3b4b4',
          }}
        >
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl overflow-hidden shadow border">
        <table className="w-full text-sm">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-4 text-left">Họ tên</th>
              <th className="p-4 text-left">Email</th>
              <th className="p-4 text-left">Mật khẩu</th>
              <th className="p-4 text-left">Vai trò</th>
              <th className="p-4 text-center">Trạng thái</th>
              <th className="p-4 text-center">Thao tác</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="p-6 text-center text-gray-500">
                  Đang tải dữ liệu...
                </td>
              </tr>
            ) : paginatedUsers.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-6 text-center text-gray-500">
                  Không có người dùng nào
                </td>
              </tr>
            ) : (
              paginatedUsers.map((u) => (
                <tr key={u.id} className="border-t hover:bg-gray-50">
                  <td className="p-4">
                    {[u.firstName, u.lastName].filter(Boolean).join(' ').trim() || '—'}
                  </td>

                  <td className="p-4">{u.email || '—'}</td>

                  <td className="p-4 text-xs font-mono">********</td>

                  <td className="p-4">{u.role}</td>

                  <td className="p-4 text-center">
                    <span
                      className={`px-3 py-1 rounded-full text-xs ${
                        u.isActive
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {u.isActive ? 'Hoạt động' : 'Đã khóa'}
                    </span>
                  </td>

                  <td className="p-4 text-center">
                    <button
                      onClick={() => handleDeleteUser(u)}
                      disabled={deletingId === u.id}
                      className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-xs"
                    >
                      {deletingId === u.id ? 'Đang xóa...' : 'Xóa'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-6 flex justify-between items-center">
        <div>
          Trang {safeCurrentPage} / {totalPages}
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            className="px-3 py-1 border rounded"
            disabled={safeCurrentPage === 1}
          >
            ‹
          </button>

          {renderPageNumbers()}

          <button
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            className="px-3 py-1 border rounded"
            disabled={safeCurrentPage === totalPages}
          >
            ›
          </button>
        </div>

        <select
          value={pageSize}
          onChange={handlePageSizeChange}
          className="border px-2 py-1 rounded"
        >
          <option value={10}>10</option>
          <option value={20}>20</option>
          <option value={30}>30</option>
          <option value={50}>50</option>
        </select>
      </div>

      {showAddModal && (
        <AddStaffModal
          onClose={() => {
            if (isSubmitting) return;
            setShowAddModal(false);
          }}
          onSave={handleAddStaff}
        />
      )}
    </div>
  );
}