// app/layout.js
import Sidebar from '../components/sidebar/Sidebar';
import Toast from '../components/toast/Toast';
import { AppProvider } from '../context/AppContext';
import './globals.css';
import styles from './layout.module.css';

export const metadata = {
  title: 'Pulse Frontier — Sales Tracking Admin',
  description: 'Salesperson, influencer, and payout tracking',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AppProvider>
          <div className={styles.app}>
            <Sidebar />
            <main className={styles.main}>{children}</main>
          </div>
          <Toast />
        </AppProvider>
      </body>
    </html>
  );
}
