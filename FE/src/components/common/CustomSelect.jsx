import { useEffect, useRef, useState } from 'react';

export default function CustomSelect({
  id,
  value,
  onChange,
  options = [],
  className = '',
  wrapClassName = '',
  ariaLabel,
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const selected = options.find((opt) => String(opt.value) === String(value)) || options[0];

  return (
    <div ref={wrapRef} className={`select-wrap dropdown-enhanced ${wrapClassName}`.trim()}>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        aria-label={ariaLabel}
        disabled={disabled}
        className={className}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>

      <button
        type="button"
        className={`dropdown-trigger ${className}`.trim()}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={(e) => {
          e.stopPropagation();
          if (!disabled) setOpen((prev) => !prev);
        }}
      >
        <span className="dropdown-trigger-label">{selected ? selected.label : ''}</span>
        <svg
          className="dropdown-chevron"
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      <div className={`dropdown-listbox ${open ? 'is-open' : ''}`} role="listbox">
        {options.map((opt) => {
          const isSelected = String(opt.value) === String(value);
          return (
            <button
              key={opt.value}
              type="button"
              role="option"
              aria-selected={isSelected}
              className={`dropdown-option ${isSelected ? 'is-selected' : ''}`}
              onClick={() => {
                onChange?.(opt.value);
                setOpen(false);
              }}
            >
              <span>{opt.label}</span>
              <svg
                className="dropdown-check"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M20 6 9 17l-5-5" />
              </svg>
            </button>
          );
        })}
      </div>
    </div>
  );
}
