import Link from 'next/link';
export function Brand({ compact = false }: { compact?: boolean }) {
  return <Link className={'brand' + (compact ? ' compact' : '')} href="/" aria-label="ContextDesk home">
    <span className="brand-mark" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none">
      <path d="M6 7h12v5H11v8h7v5H6z" fill="currentColor"/>
      <path d="M20 7h6v18h-6v-5h2v-8h-2z" fill="currentColor" opacity=".65"/>
    </svg></span><span>ContextDesk</span>
  </Link>;
}
