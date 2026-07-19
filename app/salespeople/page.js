
'use client';

import { useState } from 'react';
import StatsRow from '../../components/stats-row/StatsRow';
import AccountsTable from '../../components/accounts-table/AccountsTable';
import AddAccountDrawer from '../../components/add-account-drawer/AddAccountDrawer';

export default function SalespeoplePage() {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <section>
      <div className="header">
        <div>
          <h1>Salespeople</h1>
          <p>Track salespeople, the influencers they recruit, and all sales credited to each salesperson. Internal models only — CoachZR/ShoQZR sales are tracked separately.</p>
        </div>
        <button className="btn" onClick={() => setDrawerOpen(true)}>+ Add Account</button>
      </div>

      <StatsRow />
      <AccountsTable />
      <AddAccountDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </section>
  );
}