// Blurred icon swap: when `swapKey` changes, the new icon fades in from
// blur(4px) + scale(.9) over 180 ms (CSS animation `icon-swap-in` in
// styles/craft.css; instant under prefers-reduced-motion).
//   <IconSwap swapKey={joined ? 'on' : 'off'}>{joined ? <Icon icon={Check}/> : <Icon icon={Plus}/>}</IconSwap>
import { useRef } from 'react';
import { cn } from '@/lib/utils.js';

export default function IconSwap({ swapKey, children, className }) {
  // No animation on the first render, only when the icon actually changes.
  const firstKey = useRef(swapKey);
  const animate = swapKey !== firstKey.current;
  return (
    <span className={cn('relative inline-grid place-items-center', className)}>
      <span key={swapKey} className={cn('inline-grid place-items-center', animate && 'icon-swap-in')}>
        {children}
      </span>
    </span>
  );
}
