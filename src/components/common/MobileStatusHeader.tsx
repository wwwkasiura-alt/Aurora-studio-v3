import React, { useState, useEffect } from 'react';
import { Wifi, Battery, Signal } from 'lucide-react';

export const MobileStatusHeader: React.FC = () => {
  const [timeString, setTimeString] = useState('9:41');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const hours = now.getHours() % 12 || 12;
      const minutes = now.getMinutes().toString().padStart(2, '0');
      setTimeString(`${hours}:${minutes}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="w-full bg-black/90 text-white px-5 py-2.5 flex items-center justify-between text-xs font-semibold border-b border-white/5 select-none relative z-40">
      {/* Clock Time */}
      <span className="font-mono text-[11px] tracking-tight text-slate-200">{timeString}</span>

      {/* Dynamic Island Notch Pill */}
      <div className="absolute left-1/2 -translate-x-1/2 top-1.5 w-24 h-4 bg-black rounded-full border border-white/10 flex items-center justify-between px-2 shadow-inner">
        <div className="w-2 h-2 rounded-full bg-slate-900 border border-slate-700/50" />
        <div className="w-1.5 h-1.5 rounded-full bg-blue-900/60" />
      </div>

      {/* Battery, Wifi & Signal Icons */}
      <div className="flex items-center gap-2 text-slate-300">
        <Signal className="w-3.5 h-3.5 text-slate-300" />
        <Wifi className="w-3.5 h-3.5 text-slate-300" />
        <div className="flex items-center gap-1">
          <span className="text-[10px] font-mono text-slate-300">100%</span>
          <Battery className="w-4 h-4 text-emerald-400 fill-emerald-400/20" />
        </div>
      </div>
    </div>
  );
};
