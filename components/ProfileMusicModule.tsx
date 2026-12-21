import React, { useMemo, useState } from 'react';
import { Music, Play, Volume2 } from 'lucide-react';
import { useMediaUrl } from './SecureMedia';

const BLOCKED_HOST_FRAGMENTS = ['synthetic.cyberdope.test'];

function isSafeMusicUrl(raw?: string) {
  if (!raw || typeof raw !== 'string') return false;
  if (BLOCKED_HOST_FRAGMENTS.some(fragment => raw.includes(fragment))) return false;
  try {
    const url = new URL(raw.trim());
    return url.protocol === 'https:';
  } catch {
    return false;
  }
}

function normalizeEmbedUrl(raw?: string) {
  if (!isSafeMusicUrl(raw)) return null;
  const url = new URL(raw!.trim());
  const host = url.hostname.replace(/^www\./, '');
  if (host === 'open.spotify.com' && url.pathname.startsWith('/embed')) return url.toString();
  if (host === 'open.spotify.com') {
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts.length >= 2) {
      return `https://open.spotify.com/embed/${parts[0]}/${parts[1]}`;
    }
  }
  if (host === 'w.soundcloud.com' && url.pathname.includes('/player')) return url.toString();
  if (host === 'soundcloud.com') return null;
  return null;
}

type Props = {
  config?: {
    title?: string;
    embedUrl?: string;
    audioUrl?: string;
    caption?: string;
  };
};

const shell =
  'profile-v2-card border bg-black/70 backdrop-blur-md';

export const ProfileMusicModule: React.FC<Props> = ({ config = {} }) => {
  const [armed, setArmed] = useState(false);
  const title = (config.title || 'Profile soundtrack').slice(0, 80);
  const embed = normalizeEmbedUrl(config.embedUrl);
  const audioSrc = useMediaUrl(isSafeMusicUrl(config.audioUrl) ? config.audioUrl : undefined);
  const mode = embed ? 'embed' : audioSrc ? 'audio' : null;

  const hint = useMemo(() => {
    if (mode === 'embed') return 'Tap play — embed loads only after you choose (no autoplay).';
    if (mode === 'audio') return 'Use the player controls — audio never autostarts.';
    return 'Add a Spotify embed URL or direct HTTPS audio link in Profile Studio.';
  }, [mode]);

  return (
    <section data-module="music" className={`${shell} p-4 md:p-5`} data-testid="profile-music-module">
      <p className="profile-kicker flex items-center gap-2">
        <Music size={14} /> Sonic deck
      </p>
      <h2 className="text-lg font-bold text-white">{title}</h2>
      {config.caption && (
        <p className="text-xs text-gray-400 mt-1">{config.caption.slice(0, 160)}</p>
      )}
      <p className="text-[10px] text-gray-500 mt-2">{hint}</p>

      {!mode && (
        <p className="text-sm text-gray-500 mt-4 border border-dashed border-white/15 p-4 rounded">
          Music module ready — configure URLs in Profile Studio → Modules.
        </p>
      )}

      {mode === 'embed' && (
        <div className="mt-4 border border-white/10 rounded overflow-hidden bg-black">
          {!armed ? (
            <button
              type="button"
              data-testid="music-load-embed"
              onClick={() => setArmed(true)}
              className="w-full flex items-center justify-center gap-2 py-6 text-sm font-bold text-[#39FF14] border border-[#39FF14]/40 hover:bg-[#39FF14]/10"
            >
              <Play size={16} /> Load player
            </button>
          ) : (
            <iframe
              title={title}
              src={`${embed}?utm_source=generator`}
              width="100%"
              height="152"
              loading="lazy"
              allow="encrypted-media"
              className="border-0 w-full"
            />
          )}
        </div>
      )}

      {mode === 'audio' && (
        <div className="mt-4 flex items-center gap-3 border border-white/10 rounded p-3">
          <Volume2 size={18} className="text-[#39FF14] shrink-0" />
          <audio
            data-testid="profile-music-audio"
            controls
            preload="none"
            className="w-full max-h-10"
            src={audioSrc}
          />
        </div>
      )}
    </section>
  );
};

export default ProfileMusicModule;