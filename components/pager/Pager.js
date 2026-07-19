// components/pager/Pager.js
'use client';

import styles from './Pager.module.css';

export default function Pager({ page, totalItems, pageSize, onPageChange }) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  return (
    <div className={styles.pager}>
      <span>Page {page} of {totalPages} · {totalItems} total</span>
      <div className={styles.pagerBtns}>
        <button
          className="btn btnSecondary btnSmall"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          ← Prev
        </button>
        <button
          className="btn btnSecondary btnSmall"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next →
        </button>
      </div>
    </div>
  );
}