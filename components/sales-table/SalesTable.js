
'use client';

import { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { saleCommission, payoutEligibleDate, isPayoutEligible } from '../../lib/commissions';
import { money, fmtDate, fmtLongDate, statusPillClass } from '../../lib/format';
import { downloadCsv } from '../../lib/csv';
import Pager from '../pager/Pager';

const PAGE_SIZE = 6;
const STATUS_OPTIONS = ['Approved', 'Return Window', 'On Hold', 'Refund Requested'];

export default function SalesTable() {
  const {
    sales, accounts, simulatedToday, creditedSalesperson, findAccountByCode,
    setSaleStatus, approveRefund, rejectRefund,
  } = useApp();

  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return [...sales]
      .sort((a, b) => b.id - a.id)
      .filter(s => {
        if (fromDate && s.date < fromDate) return false;
        if (toDate && s.date > toDate) return false;
        if (!q) return true;
        const person = findAccountByCode(s.code);
        const credited = person && creditedSalesperson(person);
        return (
          s.order.toLowerCase().includes(q) ||
          s.customer.toLowerCase().includes(q) ||
          s.code.toLowerCase().includes(q) ||
          (person && person.name.toLowerCase().includes(q)) ||
          (credited && credited.name.toLowerCase().includes(q))
        );
      });
  }, [sales, search, fromDate, toDate, findAccountByCode, creditedSalesperson]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function handleFilterChange(setter) {
    return value => {
      setter(value);
      setPage(1);
    };
  }

  function clearFilters() {
    setSearch('');
    setFromDate('');
    setToDate('');
    setPage(1);
  }

  function handleExport() {
    const header = ['Date', 'Order', 'Customer', 'Product', 'Amount', 'Code', 'Sold By', 'Credited Salesperson', 'Status', 'Personal Commission', 'Override Commission'];
    const rows = sales.map(s => {
      const person = findAccountByCode(s.code);
      const credited = creditedSalesperson(person);
      const c = saleCommission(s);
      return [s.date, s.order, s.customer, s.product, s.amount.toFixed(2), s.code, person?.name || '', credited?.name || '', s.status, c.personal.toFixed(2), c.override.toFixed(2)];
    });
    downloadCsv('pulse-frontier-sales.csv', header, rows);
  }

  return (
    <div className="panel">
      <div className="panelHead">
        <div>
          <h3>Sales Transactions</h3>
          <p>Commission is calculated on product subtotal after discounts, excluding shipping and tax. Click a status pill to change it. A refund must be requested here, then approved from the Actions column — it isn&apos;t instant.</p>
        </div>
        <div className="filters">
          <input placeholder="Order, customer, code, salesperson/influencer" value={search} onChange={e => handleFilterChange(setSearch)(e.target.value)} />
          <input type="date" title="From date" value={fromDate} onChange={e => handleFilterChange(setFromDate)(e.target.value)} />
          <input type="date" title="To date" value={toDate} onChange={e => handleFilterChange(setToDate)(e.target.value)} />
          <button className="btn btnSecondary btnSmall" onClick={clearFilters}>Clear</button>
          <button className="btn btnSecondary btnSmall" onClick={handleExport}>Export CSV</button>
        </div>
      </div>

      <div className="tableWrap">
        <table>
          <thead>
            <tr>
              <th>Date</th><th>Order</th><th>Customer</th><th>Product</th><th>Commissionable Sale</th>
              <th>Code</th><th>Sold By</th><th>Credited Salesperson</th><th>Status</th>
              <th>Payout Eligible</th><th>Commission</th><th></th>
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 && (
              <tr><td colSpan={12} className="emptyRow">No sales match those filters.</td></tr>
            )}
            {pageRows.map(s => {
              const person = findAccountByCode(s.code);
              const credited = creditedSalesperson(person);
              const c = saleCommission(s);
              const batchBits = [];
              if (s.personalBatchId) batchBits.push('personal batched');
              if (s.overrideBatchId) batchBits.push('override batched');

              const elig = payoutEligibleDate(s.date);
              const eligible = isPayoutEligible(s.date, simulatedToday);

              return (
                <tr key={s.id}>
                  <td>{fmtDate(s.date)}</td>
                  <td>{s.order}</td>
                  <td>{s.customer}</td>
                  <td>{s.product}</td>
                  <td className="money">{money(s.amount)}</td>
                  <td><span className="code">{s.code}</span></td>
                  <td>{person?.name} · {person?.type === 'primary' ? 'Salesperson' : 'Influencer'}</td>
                  <td>{credited?.name}</td>
                  <td>
                    {s.status === 'Refunded' && <span className="pill holdPill">Refunded</span>}
                    {s.status === 'Refund Requested' && <span className="pill pendingPill">Refund Requested</span>}
                    {s.status !== 'Refunded' && s.status !== 'Refund Requested' && (
                      <select
                        className={`statusSelect ${statusPillClass(s.status)}`}
                        value={s.status}
                        onChange={e => setSaleStatus(s.id, e.target.value)}
                      >
                        {STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                      </select>
                    )}
                    {batchBits.length > 0 && <div className="personMeta" style={{ marginTop: 2 }}>{batchBits.join(' · ')}</div>}
                  </td>
                  <td>
                    {s.status === 'Refunded' ? '—' : (
                      <span className={`pill ${eligible ? 'activePill' : 'pendingPill'}`}>
                        {eligible ? 'Eligible' : fmtLongDate(elig).replace(/, \d{4}$/, '')}
                      </span>
                    )}
                  </td>
                  <td className="money">
                    {money(c.personal)}
                    {c.override > 0 && <span className="highlight"> + {money(c.override)} recruiter</span>}
                  </td>
                  <td>
                    {s.status === 'Refund Requested' && (
                      <div className="rowActions">
                        <button className="btn btnSmall" onClick={() => approveRefund(s.id)}>Approve Refund</button>
                        <button className="btn btnSecondary btnSmall" onClick={() => rejectRefund(s.id)}>Reject</button>
                      </div>
                    )}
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