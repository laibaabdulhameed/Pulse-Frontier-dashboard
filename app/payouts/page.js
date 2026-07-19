// app/payouts/page.js
import PayoutsTable from '../../components/payouts-table/PayoutsTable';
import BatchControl from '../../components/batch-control/BatchControl';

export default function PayoutsPage() {
  return (
    <section>
      <div className="header">
        <div>
          <h1>Payouts</h1>
          <p>A sale becomes payout-eligible 30 days after its sale date, rounded to that month&apos;s end. Accounts on Hold are skipped and keep accruing until reactivated.</p>
        </div>
        <BatchControl />
      </div>

      <div className="note">
        Credited sales and payout commissions are separate: influencer sales increase the recruiting salesperson&apos;s credited sales total, but the salesperson is paid only the configured influencer override — not the influencer&apos;s full commission. A sale becomes eligible for a batch 30 days after its sale date, rounded forward to that month&apos;s end (e.g. sold 3/10 → eligible 4/30) — &quot;Batch as of&quot; simulates today&apos;s date so you can test this without waiting. Refunds require approval before any clawback happens; a sale only enters a batch once per commission type (personal vs. override), and a refund approved after batching queues an adjustment on the payee&apos;s next batch instead of editing history.
      </div>

      <PayoutsTable />
    </section>
  );
}