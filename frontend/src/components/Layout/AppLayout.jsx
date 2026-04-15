import { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard, Upload, Library, Users, LogOut,
  Menu, X, Video, ChevronRight, Bell
} from 'lucide-react';
import styles from './AppLayout.module.css';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/upload', icon: Upload, label: 'Upload', roles: ['editor', 'admin'] },
  { to: '/library', icon: Library, label: 'Library' },
  { to: '/admin/users', icon: Users, label: 'Users', roles: ['admin'] },
];

export default function AppLayout() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => { logout(); navigate('/login'); };

  const visibleNav = navItems.filter(
    (item) => !item.roles || item.roles.includes(user?.role)
  );

  const Sidebar = () => (
    <aside className={`${styles.sidebar} ${sidebarOpen ? styles.open : ''}`}>
      <div className={styles.sidebarHeader}>
        <div className={styles.logo}>
          <Video size={22} strokeWidth={2.5} />
          <span>VideoVault</span>
        </div>
        <button className={`btn-icon btn-ghost hide-desktop ${styles.closeBtn}`} onClick={() => setSidebarOpen(false)}>
          <X size={18} />
        </button>
      </div>

      <nav className={styles.nav}>
        {visibleNav.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
            onClick={() => setSidebarOpen(false)}
          >
            <Icon size={18} />
            <span>{label}</span>
            <ChevronRight size={14} className={styles.chevron} />
          </NavLink>
        ))}
      </nav>

      <div className={styles.sidebarFooter}>
        <div className={styles.userInfo}>
          <div className={styles.avatar}>{user?.username?.[0]?.toUpperCase()}</div>
          <div className={styles.userMeta}>
            <p className={styles.userName}>{user?.username}</p>
            <p className={styles.userRole}>{user?.role}</p>
          </div>
        </div>
        <button className={`btn btn-ghost btn-sm ${styles.logoutBtn}`} onClick={handleLogout}>
          <LogOut size={15} />
          <span className="hide-mobile">Logout</span>
        </button>
      </div>
    </aside>
  );

  return (
    <div className={styles.layout}>
      <Sidebar />
      {sidebarOpen && <div className={styles.overlay} onClick={() => setSidebarOpen(false)} />}

      <div className={styles.main}>
        <header className={styles.topbar}>
          <button className={`btn-icon btn-ghost hide-desktop`} onClick={() => setSidebarOpen(true)}>
            <Menu size={20} />
          </button>
          <div className={styles.topbarRight}>
            <span className={styles.orgBadge}>{user?.organization || 'default'}</span>
          </div>
        </header>

        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
