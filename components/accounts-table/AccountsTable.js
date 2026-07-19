
'use client';

import { Fragment, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { computeAccountTotals } from '../../lib/commissions';
import { money, initials, statusPillClass } from '../../lib/format';
import { downloadCsv } from '../../lib/csv';
import Pager from '../pager/Pager';
import styles from './AccountsTable.module.css';

const ACCT_GROUP_PAGE_SIZE = 2;
const STATUS_OPTIONS = ['Active', 'Pending Setup', 'Hold', 'Inactive'];

export default function AccountsTable({ onAddAccount }) {
  const { accounts, sales, pendingAdjustments, setAccountStatus } = useApp();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const groups = useMemo(() => {
    const q = search.toLowerCase();
    const primaries = accounts.filter(a => a.type === 'primary');
    return primaries
      .map(p => {
        const recruits = accounts.filter(x => x.recruitedBy === p.id);
        const parentMatches = !q || p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q);
        const matchingChildren = q
          ? recruits.filter(r => r.name.toLowerCase().includes(q) || r.code.toLowerCase().includes(q))
          : recruits;
        const include = !q || parentMatches || matchingChildren.length > 0;
        return { p, recruits: (!q || parentMatches) ? recruits : matchingChildren, include };
      })
      .filter(g => g.include);
  }, [accounts, search]);

  const totalPages = Math.max(1, Math.ceil(groups.length / ACCT_GROUP_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageGroups = groups.slice((safePage - 1) * ACCT_GROUP_PAGE_SIZE, safePage * ACCT_GROUP_PAGE_SIZE);

  function handleSearchChange(value) {
    setSearch(value);
    setPage(1);
  }

  function handleExport() {
    const header = ['Account', 'Code', 'Type', 'Commission Rate', 'Override Rate', 'Customer Discount', 'Own Sales', 'Influencer Sales', 'Credited Sales', 'Unpaid Owed', 'Status'];
    const rows = accounts.map(a => {
      const t = computeAccountTotals(a, accounts, sales, pendingAdjustments);
      return [
        a.name, a.code, a.type === 'primary' ? 'Salesperson' : 'Influencer',
        a.rate + '%', a.overrideRate + '%', (a.discountRate || 0) + '%',
        t.ownAmount.toFixed(2), t.influencerAmount.toFixed(2), t.creditedAmount.toFixed(2), t.unpaidOwed.toFixed(2),
        a.status,
      ];
    });
    downloadCsv('pulse-frontier-accounts.csv', header, rows);
  }

  return (
    <div className="panel">
      <div className="panelHead">
        <div>
          <h3>Salesperson &amp; Influencer Hierarchy</h3>
          <p>Two levels only: Salesperson → Influencer. Influencer sales roll up into the recruiting salesperson&apos;s credited sales. Totals are computed live from the Sales tab.</p>
        </div>
        <div className="filters">
          <input
            placeholder="Search salesperson or code"
            value={search}
            onChange={e => handleSearchChange(e.target.value)}
          />
          <button className="btn btnSecondary btnSmall" onClick={handleExport}>Export CSV</button>
        </div>
      </div>

      <div className="tableWrap">
        <table>
          <thead>
            <tr>
              <th>Account</th><th>Code</th><th>Commission Rate</th><th>Influencer Override</th>
              <th>Customer Discount</th><th>Own Sales</th><th>Influencer Sales</th>
              <th>Credited Sales</th><th>Unpaid Owed</th><th>Status</th>
            </tr>
          </thead>
          <tbody>
            {pageGroups.length === 0 && (
              <tr><td colSpan={10} className="emptyRow">No accounts match that search.</td></tr>
            )}
            {pageGroups.map(({ p, recruits }) => {
              const t = computeAccountTotals(p, accounts, sales, pendingAdjustments);
              const recruitCount = accounts.filter(x => x.recruitedBy === p.id).length;
              return (
                <Fragment key={p.id}>
                  <tr>
                    <td>
                      <div className="person">
                        <div className="avatar primary">{initials(p.name)}</div>
                        <div>
                          <div className="personName">{p.name}</div>
                          <div className="personMeta">Salesperson · {recruitCount} influencer{recruitCount === 1 ? '' : 's'}</div>
                        </div>
                      </div>
                    </td>
                    <td><span className="code">{p.code}</span></td>
                    <td>{p.rate}%</td>
                    <td>{p.overrideRate}%</td>
                    <td>{p.discountRate ? p.discountRate + '%' : '—'}</td>
                    <td className="money">{money(t.ownAmount)}</td>
                    <td className="money">{money(t.influencerAmount)}</td>
                    <td className="money"><strong>{money(t.creditedAmount)}</strong></td>
                    <td className="money">{money(t.unpaidOwed)}</td>
                    <td>
                      <select
                        className={`statusSelect ${statusPillClass(p.status)}`}
                        value={p.status}
                        onChange={e => setAccountStatus(p.id, e.target.value)}
                      >
                        {STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                      </select>
                    </td>
                  </tr>
                  {recruits.map(r => {
                    const rt = computeAccountTotals(r, accounts, sales, pendingAdjustments);
                    return (
                      <tr key={r.id} className={styles.child}>
                        <td>
                          <div className="person">
                            <span className="indent">↳</span>
                            <div className="avatar recruited">{initials(r.name)}</div>
                            <div>
                              <div className="personName">{r.name}</div>
                              <div className="personMeta">Influencer · recruited by {p.name}</div>
                            </div>
                          </div>
                        </td>
                        <td><span className="code">{r.code}</span></td>
                        <td>{r.rate}%</td>
                        <td>—</td>
                        <td>{r.discountRate ? r.discountRate + '%' : '—'}</td>
                        <td className="money">{money(rt.ownAmount)}</td>
                        <td className="money">—</td>
                        <td className="money">{money(rt.ownAmount)}</td>
                        <td className="money">{money(rt.unpaidOwed)}</td>
                        <td>
                          <select
                            className={`statusSelect ${statusPillClass(r.status)}`}
                            value={r.status}
                            onChange={e => setAccountStatus(r.id, e.target.value)}
                          >
                            {STATUS_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      <Pager page={safePage} totalItems={groups.length} pageSize={ACCT_GROUP_PAGE_SIZE} onPageChange={setPage} />
    </div>
  );
}