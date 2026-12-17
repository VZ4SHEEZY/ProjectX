import React, { useState } from 'react';
import { profileAPI } from '../services/api';
import { User } from '../types';

interface Props {
  user: User;
  onComplete: (updates: Partial<User>, openStudio: boolean) => void;
}

const FirstRunProfileSetup: React.FC<Props> = ({ user, onComplete }) => {
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [avatar, setAvatar] = useState(user.avatar || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const finish = async (openStudio: boolean) => {
    setSaving(true); setError('');
    try {
      const profile = { displayName: displayName.trim(), bio: bio.trim(), avatar: avatar.trim() };
      await profileAPI.updateMine(profile);
      onComplete(profile, openStudio);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Could not save your profile. Try again.');
    } finally { setSaving(false); }
  };

  const factionKey = (user.faction || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');

  const accent = user.factionColor || '#39FF14';

  return <main data-testid="first-run-profile-setup" className="min-h-screen bg-black text-white flex items-center justify-center p-4 font-mono">
    <section
      className="w-full max-w-xl bg-gray-950 p-5 sm:p-8 shadow-[0_0_40px_rgba(0,0,0,0.5)]"
      style={{ border: `1px solid ${accent}66`, boxShadow: `0 0 32px ${accent}14` }}
    >
      <p className="text-xs tracking-[.25em] mb-2" style={{ color: accent }}>STEP 2 · PROFILE SETUP</p>
      <h1 className="text-2xl sm:text-3xl font-black mb-2">Establish your signal</h1>
      <p className="text-sm text-gray-400 mb-4">
        You are aligned with <span className="text-white font-bold">{user.faction || 'Unaffiliated'}</span>
        {user.zodiacSign ? <span className="text-gray-500"> · {user.zodiacSign}</span> : null}.
        Add enough context for people to recognize and connect with you.
      </p>
      {user.faction && user.faction !== 'Unaffiliated' && factionKey && (
        <p className="text-xs text-gray-500 mb-6">
          Meet your founding leader and faction culture on the{' '}
          <a href={`/factions/${factionKey}`} className="text-[#39FF14] font-bold hover:underline" data-testid="onboarding-faction-link">
            faction page
          </a>{' '}
          after you save.
        </p>
      )}
      {(!user.faction || user.faction === 'Unaffiliated') && <p className="text-xs text-gray-500 mb-6">Independent members keep full progression. Browse factions anytime from the Factions tab.</p>}
      <div className="space-y-4">
        <label className="block text-xs text-gray-400">Display name
          <input aria-label="Display name" maxLength={50} value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder={user.username} className="mt-1 w-full bg-black border border-gray-700 p-3 text-white" />
        </label>
        <label className="block text-xs text-gray-400">Avatar URL
          <input aria-label="Avatar URL" value={avatar} onChange={e => setAvatar(e.target.value)} className="mt-1 w-full bg-black border border-gray-700 p-3 text-white" />
        </label>
        <label className="block text-xs text-gray-400">Bio
          <textarea aria-label="Bio" maxLength={500} rows={4} value={bio} onChange={e => setBio(e.target.value)} placeholder="What should people know about you?" className="mt-1 w-full bg-black border border-gray-700 p-3 text-white resize-none" />
        </label>
      </div>
      <div className="mt-3 text-[11px] text-gray-500">Profile completion: {displayName.trim() && bio.trim() ? 'ready to publish' : 'add a name and bio for a stronger first impression'}</div>
      {error && <p role="alert" className="mt-3 text-sm text-red-400">{error}</p>}
      <div className="mt-6 flex flex-col sm:flex-row gap-3">
        <button disabled={saving} onClick={() => finish(false)} className="flex-1 bg-[#39FF14] text-black font-bold p-3 disabled:opacity-50">{saving ? 'SAVING…' : 'SAVE & DISCOVER'}</button>
        <button disabled={saving} onClick={() => finish(true)} className="flex-1 border border-[#39FF14] text-[#39FF14] font-bold p-3 disabled:opacity-50">CONTINUE IN PROFILE STUDIO</button>
      </div>
    </section>
  </main>;
};

export default FirstRunProfileSetup;
