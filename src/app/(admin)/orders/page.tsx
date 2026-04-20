'use client';

import { useEffect, useMemo, useState } from 'react';
import './orders.css';

type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'shipped'
  | 'shipping'
  | 'delivered'
  | 'cancelled'
  | string;

interface Order {
  id: string | number;
  userId: string | number;
  totalAmount: number;
  status: OrderStatus;
  shippingAddress?: string;
  createdAt?: string;
  updatedAt?: string;
  customerName?: string;
}

export default function OrdersPage() {
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [loading, setLoading] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | number | null>(null);
  const [error, setError] = useState('');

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

  const normalizeOrder = (item: any): Order => {
    return {
      id: item?.id ?? item?._id ?? '',
      userId: item?.userId ?? item?.user?.id ?? item?.customerId ?? '',
      totalAmount: Number(item?.totalAmount ?? item?.total ?? item?.finalAmount ?? 0),
      status: item?.status ?? 'pending',
      shippingAddress: item?.shippingAddress ?? item?.address ?? '',
      createdAt: item?.createdAt ?? item?.created_at ?? '',
      updatedAt: item?.updatedAt ?? item?.updated_at ?? '',
      customerName:
        item?.customerName ??
        item?.user?.name ??
        item?.customer?.name ??
        item?.fullName ??
        '',
    };
  };

  const extractOrders = (data: any): Order[] => {
    if (Array.isArray(data)) return data.map(normalizeOrder);
    if (Array.isArray(data?.data)) return data.data.map(normalizeOrder);
    if (Array.isArray(data?.items)) return data.items.map(normalizeOrder);
    if (Array.isArray(data?.orders)) return data.orders.map(normalizeOrder);
    return [];
  };

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError('');

      const res = await fetch(`${API_BASE_URL}/api/orders`, {
        method: 'GET',
        headers: buildHeaders(),
        cache: 'no-store',
      });

      if (!res.ok) {
        throw new Error(`Lấy danh sách đơn hàng thất bại (${res.status})`);
      }

      const data = await res.json();
      const normalizedOrders = extractOrders(data);
      setOrders(normalizedOrders);
    } catch (err: any) {
      console.error('Fetch orders error:', err);
      setError(err?.message || 'Không thể tải danh sách đơn hàng');
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const updateOrderStatus = async (id: string | number, status: string) => {
    try {
      setActionLoadingId(id);
      setError('');

      const res = await fetch(`${API_BASE_URL}/api/orders/${id}/status`, {
        method: 'PATCH',
        headers: buildHeaders(true),
        body: JSON.stringify({ status }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Cập nhật trạng thái đơn hàng thất bại (${res.status})`);
      }

      await fetchOrders();
    } catch (err: any) {
      console.error('Update order status error:', err);
      setError(err?.message || 'Cập nhật trạng thái đơn hàng thất bại');
    } finally {
      setActionLoadingId(null);
    }
  };

  const confirmOrder = async (id: string | number) => {
    await updateOrderStatus(id, 'confirmed');
  };

  const cancelOrder = async (id: string | number) => {
    const confirmed = window.confirm('Bạn có chắc muốn huỷ đơn hàng này?');
    if (!confirmed) return;

    await updateOrderStatus(id, 'cancelled');
  };

  const filtered = useMemo(() => {
    if (filter === 'all') return orders;
    return orders.filter((o) => String(o.status).toLowerCase() === filter);
  }, [orders, filter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginated = useMemo(() => {
    return filtered.slice(
      (safeCurrentPage - 1) * pageSize,
      safeCurrentPage * pageSize
    );
  }, [filtered, safeCurrentPage, pageSize]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
    if (currentPage < 1) setCurrentPage(1);
  }, [currentPage, totalPages]);

  const handleFilterChange = (s: string) => {
    setFilter(s);
    setCurrentPage(1);
  };

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setPageSize(Number(e.target.value));
    setCurrentPage(1);
  };

  const renderStatus = (order: Order) => {
    const status = String(order.status).toLowerCase();

    if (status === 'cancelled') {
      return (
        <span className="px-4 py-1 rounded-full text-xs font-semibold bg-red-500 text-white">
          ❌ Đã huỷ
        </span>
      );
    }

    if (status === 'pending') {
      return (
        <span className="px-4 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-700">
          ⏳ Chờ duyệt
        </span>
      );
    }

    if (status === 'confirmed') {
      return (
        <span className="px-4 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">
          ✔ Đã xác nhận
        </span>
      );
    }

    if (status === 'shipped' || status === 'shipping') {
      return (
        <span className="px-4 py-1 rounded-full text-xs font-semibold bg-blue-500 text-white shadow">
          🚚 Đang giao
        </span>
      );
    }

    if (status === 'delivered') {
      return (
        <span className="px-4 py-1 rounded-full text-xs font-semibold bg-emerald-600 text-white shadow">
          ✔ Đã giao
        </span>
      );
    }

    return (
      <span className="px-4 py-1 rounded-full text-xs font-semibold bg-gray-200 text-gray-700">
        {order.status}
      </span>
    );
  };

  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">
        Quản lý Đơn hàng (Admin)
      </h1>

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

      <div className="flex gap-3 mb-6 flex-wrap">
        {['all', 'pending', 'confirmed', 'shipped', 'delivered', 'cancelled'].map((s) => (
          <button
            key={s}
            onClick={() => handleFilterChange(s)}
            className={`px-6 py-2 rounded-full text-sm font-medium ${
              filter === s
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 hover:bg-gray-300'
            }`}
          >
            {s === 'all' && 'Tất cả'}
            {s === 'pending' && 'Chờ duyệt'}
            {s === 'confirmed' && 'Đã xác nhận'}
            {s === 'shipped' && 'Đang giao'}
            {s === 'delivered' && 'Đã giao'}
            {s === 'cancelled' && 'Đã huỷ'}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-4 text-left">Mã đơn</th>
              <th className="p-4 text-left">User</th>
              <th className="p-4 text-left">Tổng tiền</th>
              <th className="p-4 text-left">Trạng thái</th>
              <th className="p-4 text-center">Thao tác</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="p-6 text-center text-gray-500">
                  Đang tải dữ liệu...
                </td>
              </tr>
            ) : paginated.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-6 text-center text-gray-500">
                  Không có đơn hàng nào
                </td>
              </tr>
            ) : (
              paginated.map((o) => {
                const status = String(o.status).toLowerCase();
                const isPending = status === 'pending';
                const isCancelled = status === 'cancelled';
                const isProcessed = !isPending || actionLoadingId === o.id;

                return (
                  <tr key={o.id} className="border-t hover:bg-gray-50">
                    <td className="p-4 font-mono">{o.id}</td>

                    <td className="p-4">
                      {o.customerName || o.userId}
                    </td>

                    <td className="p-4 font-medium">
                      {Number(o.totalAmount).toLocaleString('vi-VN')}đ
                    </td>

                    <td className="p-4">{renderStatus(o)}</td>

                    <td className="p-4 text-center">
                      {isCancelled ? (
                        <span className="text-red-500 text-sm">
                          Đơn đã huỷ
                        </span>
                      ) : isPending ? (
                        <>
                          <button
                            onClick={() => confirmOrder(o.id)}
                            disabled={actionLoadingId === o.id}
                            className="bg-green-600 text-white px-4 py-2 rounded-xl text-sm mr-2 hover:bg-green-700 disabled:opacity-50"
                          >
                            {actionLoadingId === o.id ? 'Đang xử lý...' : 'Xác nhận'}
                          </button>

                          <button
                            onClick={() => cancelOrder(o.id)}
                            disabled={actionLoadingId === o.id}
                            className="bg-red-600 text-white px-4 py-2 rounded-xl text-sm hover:bg-red-700 disabled:opacity-50"
                          >
                            {actionLoadingId === o.id ? 'Đang xử lý...' : 'Huỷ'}
                          </button>
                        </>
                      ) : (
                        <span className="text-gray-400 text-sm">
                          {isProcessed ? 'Đã xử lý' : ''}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between flex-wrap gap-3 mt-6">
        <div className="text-sm text-gray-500">
          Trang <strong>{safeCurrentPage}</strong> / <strong>{totalPages || 1}</strong>
          {' '}· Tổng <strong>{filtered.length}</strong> đơn
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setCurrentPage(1)}
            disabled={safeCurrentPage === 1}
            className="px-3 py-1 rounded-lg border text-sm disabled:opacity-40"
          >
            ««
          </button>

          <button
            onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
            disabled={safeCurrentPage === 1}
            className="px-3 py-1 rounded-lg border text-sm disabled:opacity-40"
          >
            ‹
          </button>

          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
            <button
              key={page}
              onClick={() => setCurrentPage(page)}
              className={`px-3 py-1 rounded-lg border text-sm ${
                safeCurrentPage === page
                  ? 'bg-blue-600 text-white border-blue-600'
                  : ''
              }`}
            >
              {page}
            </button>
          ))}

          <button
            onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
            disabled={safeCurrentPage === totalPages || totalPages === 0}
            className="px-3 py-1 rounded-lg border text-sm disabled:opacity-40"
          >
            ›
          </button>

          <button
            onClick={() => setCurrentPage(totalPages)}
            disabled={safeCurrentPage === totalPages || totalPages === 0}
            className="px-3 py-1 rounded-lg border text-sm disabled:opacity-40"
          >
            »»
          </button>
        </div>

        <div className="flex items-center gap-2 text-sm">
          <label className="text-gray-500">
            Bản ghi/trang:
          </label>

          <select
            value={pageSize}
            onChange={handlePageSizeChange}
            className="border rounded-lg px-3 py-1"
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={30}>30</option>
            <option value={40}>40</option>
            <option value={50}>50</option>
          </select>
        </div>
      </div>
    </div>
  );
}