
'use client';

import { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { money } from '../../lib/format';
import { downloadCsv } from '../../lib/csv';
import Pager from '../pager/Pager';

const PAGE_SIZE = 6;
const STATUS_OPTIONS = ['Pending Approval', 'Scheduled', 'Paid', 'Account Hold'];

export default function PayoutsTable() {
  const { payouts, accounts, approvePayout, markPaid } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return [...payouts]
      .sort((a, b) => b.id - a.id)
      .filter(p => {
        if (statusFilter && p.status !== statusFilter) return false;
        if (!q) return true;
        const payee = accounts.find(a => a.id === p.payeeId);
        return (payee && payee.name.toLowerCase().includes(q)) || p.batchLabel.toLowerCase().includes(q);
      });
  }, [payouts, accounts, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function handleFilterChange(setter) {
    return value => {
      setter(value);
      setPage(1);
    };
  }

  function handleExport() {
    const header = ['Batch', 'Payee', 'Personal', 'Override', 'Adjustment', 'Total', 'Status', 'Paid Date'];
    const rows = payouts.map(p => {
      const payee = accounts.find(a => a.id === p.payeeId);
      return [p.batchLabel, payee?.name || '', p.personal.toFixed(2), p.override.toFixed(2), p.adjustment.toFixed(2), (p.personal + p.override + p.adjustment).toFixed(2), p.status, p.paidDate || ''];
    });
    downloadCsv('pulse-frontier-payouts.csv', header, rows);
  }

  return (
    <div className="panel">
      <div className="panelHead">
        <div><h3>Payout Batches</h3><p>Personal commission plus influencer override commission and adjustments.</p></div>
        <div className="filters">
          <input placeholder="Search payee or batch" value={search} onChange={e => handleFilterChange(setSearch)(e.target.value)} />
          <select value={statusFilter} onChange={e => handleFilterChange(setStatusFilter)(e.target.value)}>
            <option value="">All statuses</option>
            {STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
          <button className="btn btnSecondary btnSmall" onClick={handleExport}>Download CSV</button>
        </div>
      </div>

      <div className="tableWrap">
        <table>
          <thead>
            <tr>
              <th>Batch</th><th>Payee</th><th>Personal Commission</th><th>Influencer Override</th>
              <th>Adjustments</th><th>Total</th><th>Status</th><th>Paid Date</th><th></th>
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 && (
              <tr><td colSpan={9} className="emptyRow">No payout batches match those filters.</td></tr>
            )}
            {pageRows.map(p => {
              const payee = accounts.find(a => a.id === p.payeeId);
              const total = p.personal + p.override + p.adjustment;
              return (
                <tr key={p.id}>
                  <td>{p.batchLabel}</td>
                  <td>{payee?.name || '—'}</td>
                  <td className="money">{money(p.personal)}</td>
                  <td className="money">{p.override ? money(p.override) : '—'}</td>
                  <td className={`money ${p.adjustment < 0 ? 'neg' : ''}`}>{p.adjustment ? money(p.adjustment) : '$0.00'}</td>
                  <td className="money"><strong>{money(total)}</strong></td>
                  <td>
                    <span className={`pill ${p.status === 'Account Hold' ? 'holdPill' : p.status === 'Paid' || p.status === 'Scheduled' ? 'paidPill' : p.status === 'Pending Approval' ? 'pendingPill' : 'activePill'}`}>
                      {p.status}
                    </span>
                  </td>
                  <td>{p.paidDate || '—'}</td>
                  <td>
                    <div className="rowActions">
                      {p.status === 'Pending Approval' && <button className="btn btnSmall" onClick={() => approvePayout(p.id)}>Approve</button>}
                      {p.status === 'Scheduled' && <button className="btn btnSmall" onClick={() => markPaid(p.id)}>Mark Paid</button>}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Pager page={safePage} totalItems={filtered.length} pageSize={PAGE_SIZE} onPageChange={setPage} />
    </div>
  );
}