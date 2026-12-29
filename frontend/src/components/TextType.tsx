import { useEffect, useState } from 'react';

/** The greeting in the navbar, typed out letter by letter. */
export function TextType({ text, speed = 55 }: { text: string; speed?: number }) {
  const [display, setDisplay] = useState('');
  useEffect(() => {
    let i = 0;
    setDisplay('');
    const id = setInterval(() => {
      setDisplay(text.slice(0, i));
      i++;
      if (i > text.length) clearInterval(id);
    }, speed);
    return () => clearInterval(id);
  }, [text, speed]);
  return (
    <span
      style={{
        backgroundImage:
          'linear-gradient(270deg,var(--brand-emerald,#9cb87a) 0%,var(--brand-gold,#e4ba66) 50%,var(--brand-warm,#de9664) 100%)',
        backgroundSize: '200% 100%',
        backgroundClip: 'text',
        WebkitBackgroundClip: 'text',
        color: 'transparent',
        WebkitTextFillColor: 'transparent',
        animation: 'navbarShimmer 10s linear infinite',
      }}
    >
      {display}
    </span>
  );
}
