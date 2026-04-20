'use client';

import { useEffect, useMemo, useState } from 'react';
import StatCard from '@/components/admin/StatCard';
import RevenueLineChart from '@/components/charts/RevenueLineChart';
import TopProductsBarChart from '@/components/charts/TopProductsBarChart';
import './page.css';

type OrderItem = {
  productId?: number | string;
  productName?: string;
  name?: string;
  quantity?: number;
  qty?: number;
};

type Order = {
  id: number | string;
  userId?: number | string;
  totalAmount: number;
  status: string;
  createdAt?: string;
  updatedAt?: string;
  items?: OrderItem[];
  orderItems?: OrderItem[];
  products?: OrderItem[];
};

type User = {
  id: number | string;
};

export default function Dashboard() {
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [revenueData, setRevenueData] = useState<any[]>([]);
  const [topProducts, setTopProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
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

  const buildHeaders = () => {
    const token = getToken();

    return {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  const extractArray = (data: any) => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.data)) return data.data;
    if (Array.isArray(data?.items)) return data.items;
    if (Array.isArray(data?.orders)) return data.orders;
    if (Array.isArray(data?.users)) return data.users;
    return [];
  };

  const normalizeOrder = (item: any): Order => {
    return {
      id: item?.id ?? item?._id ?? '',
      userId: item?.userId ?? item?.user?.id ?? '',
      totalAmount: Number(item?.totalAmount ?? item?.total ?? item?.finalAmount ?? 0),
      status: item?.status ?? 'pending',
      createdAt: item?.createdAt ?? item?.created_at ?? '',
      updatedAt: item?.updatedAt ?? item?.updated_at ?? '',
      items: item?.items ?? [],
      orderItems: item?.orderItems ?? [],
      products: item?.products ?? [],
    };
  };

  const normalizeUser = (item: any): User => {
    return {
      id: item?.id ?? item?._id ?? '',
    };
  };

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError('');

        const [ordersRes, usersRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/orders`, {
            method: 'GET',
            headers: buildHeaders(),
            cache: 'no-store',
          }),
          fetch(`${API_BASE_URL}/api/users`, {
            method: 'GET',
            headers: buildHeaders(),
            cache: 'no-store',
          }),
        ]);

        if (!ordersRes.ok) {
          throw new Error(`Lấy danh sách đơn hàng thất bại (${ordersRes.status})`);
        }

        if (!usersRes.ok) {
          throw new Error(`Lấy danh sách người dùng thất bại (${usersRes.status})`);
        }

        const ordersJson = await ordersRes.json();
        const usersJson = await usersRes.json();

        const normalizedOrders = extractArray(ordersJson).map(normalizeOrder);
        const normalizedUsers = extractArray(usersJson).map(normalizeUser);

        setOrders(normalizedOrders);
        setUsers(normalizedUsers);

        // ===== DOANH THU 7 NGÀY GẦN NHẤT =====
        const revenueMap: { [key: string]: number } = {};
        const today = new Date();

        for (let i = 6; i >= 0; i--) {
          const d = new Date();
          d.setDate(today.getDate() - i);
          const label = d.toLocaleDateString('vi-VN');
          revenueMap[label] = 0;
        }

        normalizedOrders.forEach((order) => {
          const status = String(order.status).toLowerCase();
          if (!['confirmed', 'shipping', 'shipped', 'delivered'].includes(status)) {
            return;
          }

          const rawDate = order.updatedAt || order.createdAt;
          if (!rawDate) return;

          const d = new Date(rawDate);
          if (Number.isNaN(d.getTime())) return;

          const diffTime = today.getTime() - d.getTime();
          const diffDays = diffTime / (1000 * 60 * 60 * 24);

          if (diffDays <= 6.99) {
            const label = d.toLocaleDateString('vi-VN');
            if (revenueMap[label] !== undefined) {
              revenueMap[label] += Number(order.totalAmount || 0);
            }
          }
        });

        const formattedRevenue = Object.keys(revenueMap).map((date) => ({
          date,
          revenue: revenueMap[date],
        }));

        setRevenueData(formattedRevenue);

        // ===== TOP SẢN PHẨM BÁN CHẠY =====
        const productMap: Record<string, number> = {};

        normalizedOrders.forEach((order) => {
          const status = String(order.status).toLowerCase();
          if (!['confirmed', 'shipping', 'shipped', 'delivered'].includes(status)) {
            return;
          }

          const items = order.items || order.orderItems || order.products || [];

          items.forEach((item: any) => {
            const name =
              item?.productName ||
              item?.name ||
              `SP-${item?.productId ?? 'Không rõ'}`;

            const quantity = Number(item?.quantity ?? item?.qty ?? 1);

            if (!productMap[name]) {
              productMap[name] = 0;
            }

            productMap[name] += quantity;
          });
        });

        const formattedTopProducts = Object.entries(productMap)
          .map(([name, value]) => ({
            name,
            value,
          }))
          .sort((a, b) => b.value - a.value)
          .slice(0, 5);

        setTopProducts(formattedTopProducts);
      } catch (err: any) {
        console.error('Lỗi fetch dashboard:', err);
        setError(err?.message || 'Không thể tải dữ liệu dashboard');
        setOrders([]);
        setUsers([]);
        setRevenueData([]);
        setTopProducts([]);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const totalOrders = useMemo(() => orders.length, [orders]);

  const totalUsers = useMemo(() => users.length, [users]);

  const monthlyRevenue = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    return orders.reduce((sum, order) => {
      const status = String(order.status).toLowerCase();
      if (!['confirmed', 'shipping', 'shipped', 'delivered'].includes(status)) {
        return sum;
      }

      const rawDate = order.updatedAt || order.createdAt;
      if (!rawDate) return sum;

      const d = new Date(rawDate);
      if (Number.isNaN(d.getTime())) return sum;

      if (d.getMonth() === currentMonth && d.getFullYear() === currentYear) {
        return sum + Number(order.totalAmount || 0);
      }

      return sum;
    }, 0);
  }, [orders]);

  return (
    <div className="dashboard-container fade-in">
      <div className="dashboard-header">
        <h1 className="dashboard-title">Dashboard</h1>
        <p className="dashboard-subtitle">
          Tổng quan hệ thống thương mại điện tử
        </p>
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

      <div className="stats-wrapper">
        <div className="stats-grid">
          <StatCard
            title="Tổng đơn hàng"
            value={loading ? '...' : totalOrders.toLocaleString('vi-VN')}
            unit=""
            trend=""
          />

          <StatCard
            title="Tổng người dùng"
            value={loading ? '...' : totalUsers.toLocaleString('vi-VN')}
            unit=""
            trend=""
          />

          <StatCard
            title="Doanh thu tháng này"
            value={loading ? '...' : (monthlyRevenue / 1_000_000).toFixed(1)}
            unit="triệu"
            trend=""
          />
        </div>
      </div>

      <div className="charts-grid">
        <div className="chart-card">
          <div className="chart-header">
            <h2 className="chart-title">
              Doanh thu 7 ngày gần nhất
            </h2>

            <span className="chart-badge">
              realtime
            </span>
          </div>

          {loading ? (
            <p>Đang tải dữ liệu...</p>
          ) : (
            <RevenueLineChart data={revenueData} />
          )}
        </div>

        <div className="chart-card">
          <h2 className="chart-title">
            Top sản phẩm bán chạy
          </h2>

          {loading ? (
            <p>Đang tải dữ liệu...</p>
          ) : topProducts.length > 0 ? (
            <TopProductsBarChart data={topProducts} />
          ) : (
            <p>Chưa có dữ liệu sản phẩm bán chạy</p>
          )}
        </div>
      </div>
    </div>
  );
}