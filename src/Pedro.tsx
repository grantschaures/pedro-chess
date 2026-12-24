export function Pedro({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true" strokeLinecap="round">
      <circle cx="16" cy="16.5" r="15.5" fill="#a85c12" />
      <circle cx="16" cy="15.5" r="15.5" fill="#f3a920" />
      <path d="M2.6 23.25A15.5 15.5 0 0 1 29.4 7.75Z" fill="#ffe987" />
      <circle cx="16" cy="15.5" r="12.5" fill="#ffcc40" stroke="#ce7a13" strokeWidth="1.4" />
      <path d="M4.4 17.5A11.8 11.8 0 0 1 24 6.85Z" fill="#ffdf66" />
      <path d="M6.1 23.8A12.9 12.9 0 0 0 28.9 15.5" stroke="#ffe580" strokeWidth="1.2" fill="none" />
      <g fill="none" stroke="#753b0b" strokeWidth="3.2">
        <path d="M10.2 9.4V23.6" />
        <ellipse cx="16.45" cy="14.6" rx="6.25" ry="5.45" />
        <path d="M14.3 6.5V23M18.6 6.5V23" strokeWidth="1.7" />
      </g>
    </svg>
  )
}
