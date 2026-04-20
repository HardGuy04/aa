'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  Users,
  ShoppingCart,
  Warehouse,
  Dumbbell
} from 'lucide-react';
import './Sidebar.css';

const menu = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Quản lý Sản phẩm', href: '/products', icon: Package },
  { name: 'Quản lý Người dùng', href: '/users', icon: Users },
  { name: 'Quản lý Đơn hàng', href: '/orders', icon: ShoppingCart },
  { name: 'Nhân viên Kho', href: '/warehouse', icon: Warehouse },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sidebar">

      {/* LOGO */}
      <div className="sidebar-logo">
        <Dumbbell size={24} />
        <span>GymStore</span>
      </div>

      {/* MENU */}
      <nav className="sidebar-menu">
        {menu.map((item) => {

          const Icon = item.icon;

          // ✅ FIX ACTIVE CHUẨN
          const isActive =
            pathname === item.href ||
            (item.href !== '/' && pathname.startsWith(item.href));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`sidebar-item ${isActive ? "active" : ""}`}
            >
              <Icon size={20} className="sidebar-icon" />
              <span>{item.name}</span>
            </Link>
          );

        })}
      </nav>

    </aside>
  );
}