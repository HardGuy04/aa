'use client';

import { useEffect, useMemo, useState } from 'react';
import './warehouse.css';

type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'shipping'
  | 'delivered'
  | 'cancelled'
  | string;

type Order = {
  id: number | string;
  customer: string;
  totalAmount: number;
  status: OrderStatus;
  shippingCode?: string;
  workerId?: string;
};

export default function WarehousePage() {
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [submittingId, setSubmittingId] = useState<string | number | null>(null);
  const [error, setError] = useState('');

  const [shippingCode, setShippingCode] = useState<{ [key: string]: string }>({});
  const [workerId, setWorkerId] = useState<{ [key: string]: string }>({});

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

  const normalizeOrder = (item: any): Order => {
    return {
      id: item?.id ?? item?._id ?? '',
      customer:
        item?.customerName ??
        item?.customer?.name ??
        item?.user?.name ??
        item?.fullName ??
        'Khách hàng',
      totalAmount: Number(
        item?.totalAmount ?? item?.total ?? item?.finalAmount ?? 0,
      ),
      status: item?.status ?? 'pending',
      shippingCode: item?.shippingCode ?? item?.trackingCode ?? '',
      workerId: item?.workerId ?? item?.warehouseStaff ?? '',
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

      // Warehouse chỉ hiển thị đơn đã xác nhận hoặc đang xử lý kho / giao vận
      const warehouseOrders = normalizedOrders.filter((order) =>
        ['confirmed', 'processing', 'packing', 'shipping'].includes(
          String(order.status).toLowerCase(),
        ),
      );

      setOrders(warehouseOrders);

      const shippingMap: { [key: string]: string } = {};
      const workerMap: { [key: string]: string } = {};

      warehouseOrders.forEach((order) => {
        const key = String(order.id);
        shippingMap[key] = order.shippingCode || '';
        workerMap[key] = order.workerId || '';
      });

      setShippingCode(shippingMap);
      setWorkerId(workerMap);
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

  const isReady = (id: string) => {
    return !!shippingCode[id]?.trim() && !!workerId[id]?.trim();
  };

  const markDeliveredToCarrier = async (id: string | number) => {
    const orderId = String(id);

    if (!isReady(orderId)) {
      alert('Vui lòng nhập mã vận đơn và nhân viên kho trước khi giao cho ĐVVC.');
      return;
    }

    try {
      setSubmittingId(id);
      setError('');

      const payload = {
        status: 'shipping',
        shippingCode: shippingCode[orderId],
        workerId: workerId[orderId],
      };

      const res = await fetch(`${API_BASE_URL}/api/orders/${id}/status`, {
        method: 'PATCH',
        headers: buildHeaders(true),
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Cập nhật trạng thái đơn hàng thất bại (${res.status})`);
      }

      alert(
        `Đơn ${orderId} đã giao cho ĐVVC!\n` +
          `Mã vận đơn: ${shippingCode[orderId]}\n` +
          `Nhân viên: ${workerId[orderId]}`
      );

      await fetchOrders();
    } catch (err: any) {
      console.error('Update order status error:', err);
      setError(err?.message || 'Cập nhật trạng thái đơn hàng thất bại');
    } finally {
      setSubmittingId(null);
    }
  };

  const totalPages = Math.max(1, Math.ceil(orders.length / pageSize));

  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedOrders = useMemo(() => {
    return orders.slice(
      (safeCurrentPage - 1) * pageSize,
      safeCurrentPage * pageSize,
    );
  }, [orders, safeCurrentPage, pageSize]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setPageSize(Number(e.target.value));
    setCurrentPage(1);
  };

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">
        Nhận phiếu xuất kho & Giao ĐVVC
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

      {loading ? (
        <div className="text-center py-12 text-gray-500">Đang tải dữ liệu...</div>
      ) : orders.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          Hiện tại không có đơn hàng nào chờ giao.
        </div>
      ) : (
        <>
          <div className="grid gap-6">
            {paginatedOrders.map((o) => {
              const id = String(o.id);
              const isSubmitting = submittingId === o.id;
              const alreadyShipping =
                String(o.status).toLowerCase() === 'shipping';

              return (
                <div
                  key={o.id}
                  className="bg-white rounded-3xl p-6 shadow flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
                >
                  <div className="flex-1">
                    <div className="font-mono text-xl font-semibold mb-1">
                      Đơn hàng: {o.id}
                    </div>

                    <div className="text-gray-600">
                      Khách: {o.customer} –{' '}
                      {Number(o.totalAmount).toLocaleString('vi-VN')}đ
                    </div>

                    <div className="text-sm text-gray-500 mt-2">
                      Trạng thái: <strong>{o.status}</strong>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 w-full md:w-auto">
                    <input
                      type="text"
                      placeholder="Nhập mã vận đơn"
                      value={shippingCode[id] || ''}
                      onChange={(e) =>
                        setShippingCode((prev) => ({
                          ...prev,
                          [id]: e.target.value.trim(),
                        }))
                      }
                      className="border border-gray-300 rounded-2xl px-5 py-3 w-full sm:w-56 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-200"
                      disabled={isSubmitting || alreadyShipping}
                    />

                    <input
                      type="text"
                      placeholder="Nhân viên kho"
                      value={workerId[id] || ''}
                      onChange={(e) =>
                        setWorkerId((prev) => ({
                          ...prev,
                          [id]: e.target.value.trim(),
                        }))
                      }
                      className="border border-gray-300 rounded-2xl px-5 py-3 w-full sm:w-44 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-200"
                      disabled={isSubmitting || alreadyShipping}
                    />

                    <button
                      onClick={() => markDeliveredToCarrier(o.id)}
                      disabled={!isReady(id) || isSubmitting || alreadyShipping}
                      className={`px-8 py-3 rounded-2xl font-medium text-white min-w-[180px] text-center transition-colors ${
                        alreadyShipping
                          ? 'bg-gray-400 cursor-not-allowed'
                          : 'bg-emerald-600 hover:bg-emerald-700'
                      }`}
                    >
                      {isSubmitting
                        ? 'Đang cập nhật...'
                        : alreadyShipping
                        ? 'Đã giao cho ĐVVC'
                        : 'Giao cho ĐVVC'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pagination mt-8 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="pagination-info text-gray-600">
              Trang <strong>{safeCurrentPage}</strong> / <strong>{totalPages}</strong>
              &nbsp;·&nbsp;
              Tổng <strong>{orders.length}</strong> đơn hàng
            </div>

            <div className="pagination-controls flex items-center gap-2 flex-wrap">
              <button
                onClick={() => setCurrentPage(1)}
                disabled={safeCurrentPage === 1}
                className="px-3 py-2 border rounded disabled:opacity-40"
              >
                ««
              </button>

              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={safeCurrentPage === 1}
                className="px-3 py-2 border rounded disabled:opacity-40"
              >
                ‹
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`px-4 py-2 border rounded font-medium ${
                    safeCurrentPage === page
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-white text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {page}
                </button>
              ))}

              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={safeCurrentPage === totalPages}
                className="px-3 py-2 border rounded disabled:opacity-40"
              >
                ›
              </button>

              <button
                onClick={() => setCurrentPage(totalPages)}
                disabled={safeCurrentPage === totalPages}
                className="px-3 py-2 border rounded disabled:opacity-40"
              >
                »»
              </button>
            </div>

            <div className="pagination-size flex items-center gap-3">
              <label className="text-gray-600">Bản ghi/trang:</label>

              <select
                value={pageSize}
                onChange={handlePageSizeChange}
                className="border border-gray-300 rounded px-3 py-2 focus:outline-none focus:border-blue-600"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={30}>30</option>
                <option value={40}>40</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>
        </>
      )}
    </div>
  );
}