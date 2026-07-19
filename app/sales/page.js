// app/sales/page.js
'use client';

import { useState } from 'react';
import SalesTable from '../../components/sales-table/SalesTable';
import AddSaleModal from '../../components/add-sale-modal/AddSaleModal';

export default function SalesPage() {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <section>
      <div className="header">
        <div>
          <h1>Sales</h1>
          <p>Order-level tracking for commissions, refunds, attribution, and salesperson roll-up credit. Rates are snapshotted at entry — editing an account&apos;s rate later never changes past sales.</p>
        </div>
        <button className="btn" onClick={() => setModalOpen(true)}>+ Add Manual Sale</button>
      </div>

      <SalesTable />
       <AddSaleModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </section>
  );
}