// components/Sidebar.js
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './Sidebar.module.css';

const NAV_ITEMS = [
  { href: '/salespeople', label: 'Salespeople' },
  { href: '/sales', label: 'Sales' },
  { href: '/payouts', label: 'Payouts' },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className={styles.sidebar}>
      <div className={styles.brand}>
        <div className={styles.brandMark}>PF</div>
        <div>
          <div className={styles.brandName}>Pulse Frontier</div>
          <div className={styles.brandSub}>Sales Tracking</div>
        </div>
      </div>

      <div className={styles.navLabel}>Admin</div>
      <nav className={styles.nav}>
        {NAV_ITEMS.map(item => (
          <Link
            key={item.href}
            href={item.href}
            className={pathname === item.href ? styles.active : ''}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <div className={styles.demoBadge}>
        Working demo — state lives in this browser tab only. Refreshing the
        page resets everything to the seed data below.
      </div>
    </aside>
  );
}