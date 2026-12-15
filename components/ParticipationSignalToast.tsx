import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { USER_FACING_PROGRESSION_ENABLED } from '../config';

const labels: Record<string, string> = {
  follow: 'Follow recorded — participation signal queued',
  like: 'Engagement recorded — participation signal queued',
  comment: 'Comment recorded — participation signal queued',
  post: 'Creation recorded — participation signal queued',
  message: 'Conversation recorded — participation signal queued',
};

const ParticipationSignalToast: React.FC = () => {
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!USER_FACING_PROGRESSION_ENABLED) return;
    let timer = 0;
    const handler = (event: Event) => {
      const kind = (event as CustomEvent<{ kind?: string }>).detail?.kind;
      const text = (kind && labels[kind]) || 'Participation signal queued for progression';
      setMessage(text);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setMessage(null), 4200);
    };
    window.addEventListener('cyberdopeParticipationActivity', handler);
    return () => {
      window.removeEventListener('cyberdopeParticipationActivity', handler);
      window.clearTimeout(timer);
    };
  }, []);

  if (!message) return null;

  return (
    <div
      role="status"
      data-testid="participation-signal-toast"
      className="fixed bottom-20 left-1/2 z-[90] w-[min(22rem,calc(100vw-2rem))] -translate-x-1/2 border border-[#39FF14]/40 bg-black/90 px-4 py-3 text-xs text-gray-100 shadow-[0_0_24px_rgba(57,255,20,0.15)] backdrop-blur-md md:bottom-8"
    >
      <span className="inline-flex items-center gap-2">
        <Sparkles size={14} className="text-[#ff00ff]" aria-hidden />
        {message}
      </span>
    </div>
  );
};

export default ParticipationSignalToast;