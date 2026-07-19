// components/batch-control/BatchControl.js
'use client';

import { useApp } from '../../context/AppContext';
import styles from './BatchControl.module.css';

export default function BatchControl() {
  const { simulatedToday, setSimulatedToday, runPayoutBatch } = useApp();
  const dateValue = simulatedToday.toISOString().slice(0, 10);

  return (
    <div className={styles.controls}>
      <div className={styles.field}>
        <label>Batch as of</label>
        <input type="date" value={dateValue} onChange={e => setSimulatedToday(e.target.value)} />
      </div>
      <button className="btn" onClick={runPayoutBatch}>Run Payout Batch</button>
    </div>
  );
}