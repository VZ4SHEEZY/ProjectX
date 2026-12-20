import React, { useEffect, useState } from 'react';

export const SystemStatusBar: React.FC<{ mood?: string }> = ({ mood = 'signal stable' }) => {
  const [time, setTime] = useState('');
  useEffect(() => {
    const tick = () =>
      setTime(
        new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }),
      );
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="xp-status-bar" aria-hidden>
      <span>{time}</span>
      <span className="xp-status-bar__mood">🟢 {mood}</span>
    </div>
  );
};