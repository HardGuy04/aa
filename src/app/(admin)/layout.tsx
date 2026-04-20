import Sidebar from '@/components/admin/Sidebar';
import '@/app/globals.css';
import './page.css';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-layout">

      <Sidebar />

      <div className="admin-content">

        <header className="admin-header">
          Hệ thống TMĐT Phân phối Đồ Tập Thể Hình
        </header>

        <main className="admin-main">
          {children}
        </main>

      </div>

    </div>
  );
}