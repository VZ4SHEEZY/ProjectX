import React, { useEffect, useState } from 'react';
import { ArrowLeft, ChevronRight, Compass, Radio, Shield, Sparkles, Users } from 'lucide-react';
import { factionAPI } from '../services/api';
import { User } from '../types';
import { SurfaceLoader } from './LoadingStates';

type FactionSummary = {
  key:string; name:string; color:string; tagline:string; description:string; motto:string; memberCount:number;
  relationship:'visitor'|'member'|'other_faction'|'unaffiliated';
  factionAssignmentLocked?: boolean;
  canLeaveFaction?: boolean;
  viewerContribution?: number | null;
  progression:{state:'available';total:number;updatedAt:string}|{state:'unavailable'};
};
type FoundingLeader = { username:string; displayName?:string; avatar?:string; bio?:string; isAiActor?:boolean; outriderAgentId?:string; leaderTitle?:string|null; currentObjective?:string|null; simulationDisclosure?:string };
type DiplomacyEdge = { relationId:string; counterpartyFactionKey:string; kind:string; strength:number; narrative:string; combatImplications:boolean };
type AiActivityRow = { eventId:string; eventType:string; occurredAt:string; contributionKind:string|null; canonicalRef:string|null; actorAgentId:string|null; simulated:boolean; label:string };
type LeaderMemoryRow = { eventId:string; eventType:string; occurredAt:string; label:string; narrative:string|null; canonicalRef:string|null; simulated:boolean };
type MembershipBenefits = { progression:string; social:string; responsibilities:string; safeguards:string; history?:string|null };
type CollectiveAchievement = { objectiveId:string; title:string; milestonePercent:number; label:string };
type ParticipationHistoryRow = { eventId:string; status:string; occurredAt:string; label:string; activityClass:string|null };
type CollectiveObjective = { objectiveId:string; title:string; narrative:string; status:string; targetPoints:number; currentPoints:number; progressPercent:number; topContributors:{userId:string; points:number; source:string; username?:string|null; displayName?:string|null; isAiActor?:boolean; isViewer?:boolean; rank?:number}[]; viewerRecognition?:{rank:number; points:number; source:string|null}|null; simulated:boolean };
type CivilizationHistoryRow = LeaderMemoryRow & { contributionKind?: string|null; actorAgentId?: string|null };
type FactionDetail = FactionSummary & { foundingLeader?:FoundingLeader|null; foundingLeaderMemory?:LeaderMemoryRow[]; civilizationHistory?:CivilizationHistoryRow[]; membershipBenefits?:MembershipBenefits; collectiveAchievements?:CollectiveAchievement[]; viewerParticipationHistory?:ParticipationHistoryRow[]|null; collectiveObjectives?:CollectiveObjective[]; members:any[]; activity:any[]; aiActivity?:AiActivityRow[]; diplomacy?:DiplomacyEdge[]; announcements:any[] };

const Relationship = ({ value }:{value:FactionSummary['relationship']}) => {
  const text = value === 'member' ? 'Your faction' : value === 'unaffiliated' ? 'Open to independent members' : value === 'other_faction' ? 'Cross-faction view' : 'Public faction';
  return <span className="inline-flex items-center gap-1 border border-current/30 px-2 py-1 text-[10px] uppercase tracking-[.16em]"><Shield size={11}/>{text}</span>;
};

const State = ({ faction }:{faction:FactionSummary}) => <div className="border border-white/10 bg-black/35 p-4">
  <p className="text-[10px] uppercase tracking-[.2em] text-gray-500">Faction overall state</p>
  {faction.progression.state === 'available' ? <><p className="mt-2 text-2xl font-black text-white tabular-nums">{faction.progression.total}</p><p className="text-xs text-gray-400">Combined legitimate member contribution. This is distinct from personal progression.</p></> : <><p className="mt-2 text-sm text-gray-300">Awaiting canonical projection</p><p className="mt-1 text-xs text-gray-500">No score is inferred or fabricated.</p></>}
</div>;

type CivilizationStandings = { seasonPhase:string; warMechanicsEnabled:boolean; disclaimer:string; standings:{rank:number;key:string;name:string;color:string;progressionTotal:number;projectionState:string}[] };
type SeasonPack = {
  season:{label:string;combatEnabled:boolean;rules:string[];startsAt:string|null;endsAt:string|null};
  standings:CivilizationStandings;
  calendar:{weekIndex:number;label:string;startsAt:string;endsAt:string;status:string}[];
  currentWeek:{weekIndex:number;label:string;status:string}|null;
  weekly:{weekIndex:number;leaderboard:{rank:number;factionKey:string;totalPoints:number}[]};
  activityRules:{key:string;weight:number;active:boolean}[];
};

const CompareStrip = ({ factions, onOpen }: { factions: FactionSummary[]; onOpen: (key: string) => void }) => {
  const founders = factions.slice(0, 4);
  if (founders.length < 2) return null;
  return (
    <section data-testid="faction-compare-strip" className="mb-8 border border-white/10 bg-black/45 p-5 overflow-x-auto">
      <p className="text-[10px] uppercase tracking-[.2em] text-[#39FF14]">Recruitment lens</p>
      <h2 className="mt-1 text-lg font-black text-white">Compare founding factions</h2>
      <table className="mt-4 w-full min-w-[36rem] text-left text-xs">
        <thead>
          <tr className="text-gray-500 uppercase tracking-widest text-[10px]">
            <th className="py-2 pr-4">Faction</th>
            <th className="py-2 pr-4">Culture</th>
            <th className="py-2 pr-4">Members</th>
            <th className="py-2 pr-4">Progression</th>
            <th className="py-2">Explore</th>
          </tr>
        </thead>
        <tbody>
          {founders.map(f => (
            <tr key={f.key} className="border-t border-white/10">
              <td className="py-3 pr-4 font-bold text-white" style={{ color: f.color }}>{f.name}</td>
              <td className="py-3 pr-4 text-gray-400 max-w-[14rem]">{f.tagline}</td>
              <td className="py-3 pr-4 tabular-nums text-gray-300">{f.memberCount}</td>
              <td className="py-3 pr-4 text-gray-300">{f.progression.state === 'available' ? f.progression.total : '—'}</td>
              <td className="py-3"><button type="button" onClick={() => onOpen(f.key)} className="text-[10px] font-bold uppercase text-[#39FF14] hover:text-white">Open</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
};

const FactionsPage:React.FC<{currentUser:User; factionKey?:string|null; onOpen:(key:string)=>void; onBack:()=>void; onUserClick:(username:string)=>void; onOpenPost?:(postId:string)=>void; onOpenOutrider?:()=>void}> = ({currentUser,factionKey,onOpen,onBack,onUserClick,onOpenPost,onOpenOutrider}) => {
  const [list,setList]=useState<FactionSummary[]>([]); const [detail,setDetail]=useState<FactionDetail|null>(null); const [seasonPack,setSeasonPack]=useState<SeasonPack|null>(null); const [state,setState]=useState<'loading'|'ready'|'error'>('loading');
  const [membershipBusy,setMembershipBusy]=useState(false);
  const [membershipNote,setMembershipNote]=useState<string|null>(null);
  const fetchDetailWithRetry = async (key: string) => {
    const maxAttempts = 4;
    let lastErr: unknown;
    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      try {
        const { data } = await factionAPI.get(key);
        return data.data as FactionDetail;
      } catch (err) {
        lastErr = err;
        const status = (err as { response?: { status?: number } })?.response?.status;
        const retryable = !status || status >= 500;
        if (attempt < maxAttempts - 1 && retryable) {
          await new Promise((r) => setTimeout(r, 3500 * (attempt + 1)));
          continue;
        }
        throw lastErr;
      }
    }
    throw lastErr;
  };
  const reloadDetail = () => {
    if (!factionKey) return;
    fetchDetailWithRetry(factionKey).then(setDetail).catch(() => setState('error'));
  };
  const handleJoin=async()=>{if(!factionKey||membershipBusy)return;setMembershipBusy(true);setMembershipNote(null);try{const {data}=await factionAPI.join(factionKey);setMembershipNote(data.data?.outcome==='already_member'?'You are already aligned with this faction.':'Welcome—membership is now active on your profile.');reloadDetail();window.dispatchEvent(new Event('profileV2Updated'));}catch(err:any){setMembershipNote(err?.response?.data?.message||'Could not join faction.');}finally{setMembershipBusy(false);}};
  const handleLeave=async()=>{if(!factionKey||membershipBusy)return;setMembershipBusy(true);setMembershipNote(null);try{await factionAPI.leave(factionKey);setMembershipNote('You left this faction. Personal progression is unchanged.');reloadDetail();window.dispatchEvent(new Event('profileV2Updated'));}catch(err:any){setMembershipNote(err?.response?.data?.message||'Could not leave faction.');}finally{setMembershipBusy(false);}};
  useEffect(()=>{let active=true;setState('loading');setMembershipNote(null);if(factionKey){fetchDetailWithRetry(factionKey).then((row)=>{if(active){setDetail(row);setState('ready')}}).catch(()=>active&&setState('error'))}else{Promise.all([factionAPI.list(),factionAPI.civilizationSeason()]).then(([listRes,seasonRes])=>{if(active){setList(listRes.data.data||[]);setSeasonPack(seasonRes.data.data);setState('ready')}}).catch(()=>active&&setState('error'))}return()=>{active=false}},[factionKey]);
  if(state==='loading')return <SurfaceLoader message="Tuning faction signals…" />;
  if(state==='error')return <div data-testid="faction-error-state" className="mx-auto max-w-xl p-8 text-center border border-red-500/30 bg-red-950/20"><p className="text-white font-bold">Could not load factions</p><p className="mt-2 text-sm text-gray-400">Check your connection, then try again.</p><button type="button" onClick={()=>window.location.reload()} className="mt-4 min-h-11 px-6 text-xs font-bold border border-[#39FF14] text-[#39FF14]">RETRY</button><button type="button" onClick={onBack} className="mt-3 block w-full text-xs text-gray-500 hover:text-white">Back to directory</button></div>;
  if(!factionKey)return <div className="mx-auto max-w-7xl px-4 py-8 md:px-8 md:py-12">
    <header className="mb-8 grid gap-5 md:grid-cols-[1fr_auto] md:items-end"><div><p className="text-xs uppercase tracking-[.28em] text-[#39FF14]">Identity network</p><h1 className="mt-2 text-3xl md:text-5xl font-black text-white">CyberDope Factions</h1><p className="mt-3 max-w-2xl text-sm text-gray-400">Browse the founding communities, their public activity, and their shared progression. Membership is never required.</p></div>{currentUser.faction==='Unaffiliated'&&<div className="max-w-sm border border-dashed border-white/20 bg-white/[.03] p-4"><p className="font-bold text-white">Independent by choice</p><p className="mt-1 text-xs text-gray-400">Your personal progression, social graph, and discovery access stand on their own. Explore every faction without joining one.</p></div>}</header>
    {seasonPack&&<section data-testid="faction-civilization-standings" className="mb-8 border border-white/10 bg-black/50 p-5"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] uppercase tracking-[.2em] text-[#39FF14]">Civilization preview</p><h2 className="mt-1 text-xl font-black text-white">Faction standings</h2><p className="mt-2 max-w-3xl text-xs text-gray-400">{seasonPack.standings.disclaimer}</p></div><span className="text-[10px] uppercase tracking-widest text-gray-500">{seasonPack.season.label} · combat {seasonPack.season.combatEnabled?'on':'off'}</span></div>{seasonPack.standings.standings.length?<ol className="mt-5 grid gap-2 md:grid-cols-2">{seasonPack.standings.standings.slice(0,8).map(row=><li key={row.key} className="flex items-center justify-between border border-white/10 px-4 py-3" style={{borderColor:`${row.color}44`}}><div className="flex items-center gap-3"><span className="text-sm font-black tabular-nums text-gray-500">#{row.rank}</span><button type="button" onClick={()=>onOpen(row.key)} className="text-left"><span className="font-bold text-white">{row.name}</span><p className="text-[10px] text-gray-500">{row.projectionState==='available'?'Progression checkpoint':'Awaiting projection'}</p></button></div><span className="text-lg font-black tabular-nums text-white">{row.progressionTotal}</span></li>)}</ol>:<p className="mt-4 text-sm text-gray-500">No standings yet.</p>}</section>}
    {seasonPack&&<section data-testid="faction-war-season-calendar" className="mb-8 border border-white/10 bg-black/45 p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-black text-white">War season calendar</h2><p className="text-xs text-gray-400">{seasonPack.currentWeek?`Current: week ${seasonPack.currentWeek.weekIndex} (${seasonPack.currentWeek.label}) · ${seasonPack.currentWeek.status}`:'Season schedule'}</p></div></div><div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{seasonPack.calendar.map(w=><div key={w.weekIndex} className={`border px-3 py-3 text-xs ${w.status==='active'?'border-[#39FF14] bg-[#39FF14]/10':'border-white/10'}`}><p className="font-bold text-white">Week {w.weekIndex} · {w.label}</p><p className="mt-1 text-gray-500 capitalize">{w.status}</p><p className="mt-1 text-[10px] text-gray-600">{new Date(w.startsAt).toLocaleDateString()} – {new Date(w.endsAt).toLocaleDateString()}</p></div>)}</div>{seasonPack.weekly.leaderboard.length>0&&<div className="mt-5"><p className="text-[10px] uppercase tracking-widest text-gray-500">Week {seasonPack.weekly.weekIndex} activity points (non-combat)</p><ol className="mt-2 grid gap-1 md:grid-cols-2">{seasonPack.weekly.leaderboard.slice(0,6).map(row=>{const meta=seasonPack.standings.standings.find(s=>s.key===row.factionKey);return <li key={row.factionKey} className="flex justify-between border border-white/10 px-3 py-2 text-sm"><span className="text-white">#{row.rank} {meta?.name||row.factionKey}</span><span className="font-black tabular-nums text-[#39FF14]">{row.totalPoints}</span></li>})}</ol></div>}<p className="mt-4 text-[10px] text-gray-500" data-testid="war-season-activity-rules">Scoring (non-combat): {seasonPack.activityRules.filter(r=>r.active).map(r=>`${r.key.replace(/_/g,' ')} ×${r.weight}`).join(' · ')||'none active'} — tips and referrals do not grant season points on staging.</p></section>}
    <CompareStrip factions={list} onOpen={onOpen} />
    <div data-testid="faction-directory" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{list.map(f=><button key={f.key} onClick={()=>onOpen(f.key)} className="group min-h-[11rem] min-w-0 border bg-black/60 p-5 text-left transition-transform hover:-translate-y-0.5" style={{borderColor:`${f.color}66`,boxShadow:`inset 0 3px 0 ${f.color}`}}><div className="flex items-start justify-between gap-3"><div className="h-10 w-10 grid place-items-center border" style={{color:f.color,borderColor:f.color}}><Radio size={18}/></div><Relationship value={f.relationship}/></div><h2 className="mt-6 text-xl font-black text-white">{f.name}</h2><p className="mt-1 text-[10px] font-bold tracking-[.14em]" style={{color:f.color}}>{f.tagline}</p><div className="mt-4 flex items-center justify-between text-xs text-gray-500"><span>{f.memberCount} {f.memberCount===1?'member':'members'}</span><ChevronRight className="transition-transform group-hover:translate-x-1" size={16}/></div></button>)}</div>
  </div>;
  if(!detail)return null;
  return <div style={{'--faction-color':detail.color} as React.CSSProperties} className="min-h-full bg-[radial-gradient(circle_at_top,color-mix(in_srgb,var(--faction-color)_15%,transparent),transparent_45%)]">
    <div className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-10"><button onClick={onBack} className="mb-5 inline-flex items-center gap-2 text-xs uppercase tracking-widest text-gray-400 hover:text-white"><ArrowLeft size={15}/>All factions</button>
      <header data-testid="faction-destination" className="border p-5 md:p-8" style={{borderColor:`${detail.color}66`,boxShadow:`inset 0 4px 0 ${detail.color}`}}><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-bold tracking-[.18em]" style={{color:detail.color}}>{detail.tagline}</p><h1 className="mt-2 text-4xl md:text-6xl font-black text-white">{detail.name}</h1></div><Relationship value={detail.relationship}/></div><p className="mt-5 max-w-3xl text-gray-300">{detail.description}</p>{detail.motto&&<p className="mt-4 text-xs font-black tracking-[.2em] text-white">{detail.motto}</p>}</header>
      {(detail.civilizationHistory?.length??0)>0&&<section data-testid="faction-civilization-history" className="mt-5 border border-violet-400/25 bg-violet-950/10 p-5">
        <h2 className="font-bold text-white">Civilization history</h2>
        <p className="mt-1 text-xs text-gray-500">Persistent Outrider ledger entries for this faction—contributions, mirrors, and objective shifts.</p>
        <ol className="mt-4 space-y-3 border-l border-violet-500/30 pl-4">{detail.civilizationHistory!.map(row=>{const postId=row.canonicalRef?.startsWith('post:')?row.canonicalRef.slice(5):null;return <li key={row.eventId} className="relative"><span className="absolute -left-[1.35rem] top-1 h-2 w-2 rounded-full bg-violet-400"/><p className="text-xs text-violet-200">{row.label}{row.simulated?' · simulated':''}</p>{row.narrative&&<p className="text-sm text-gray-300">{row.narrative}</p>}<div className="mt-2 flex flex-wrap gap-2 text-[10px] text-gray-500">{row.actorAgentId&&<span>{row.actorAgentId}</span>}{postId&&onOpenPost&&<button type="button" onClick={()=>onOpenPost(postId)} className="font-bold uppercase tracking-widest text-[#39FF14] hover:text-white">Open post</button>}</div><time className="mt-1 block text-[10px] text-gray-600">{new Date(row.occurredAt).toLocaleString()}</time></li>})}</ol>
      </section>}
      {(detail.collectiveObjectives?.length??0)>0&&<section data-testid="faction-collective-objectives" className="mt-5 border border-[#39FF14]/25 bg-black/45 p-5">
        <h2 className="font-bold text-white">Collective objectives</h2>
        <p className="mt-1 text-xs text-gray-500">Shared goals for the faction—human and AI contributions when policy accepts them.</p>
        <ul className="mt-4 space-y-4">{detail.collectiveObjectives!.map(obj=><li key={obj.objectiveId} className="border border-white/10 p-4">
          <div className="flex flex-wrap justify-between gap-2"><p className="font-bold text-white">{obj.title}</p><span className="text-[10px] uppercase text-gray-500">{obj.status}{obj.simulated?' · simulated':''}</span></div>
          <p className="mt-2 text-sm text-gray-300">{obj.narrative}</p>
          <div className="mt-3 h-2 bg-white/10 overflow-hidden rounded-full"><div className="h-full bg-[#39FF14]" style={{ width: `${obj.progressPercent}%` }} /></div>
          <p className="mt-2 text-xs text-gray-400 tabular-nums">{obj.currentPoints} / {obj.targetPoints} collective signal</p>
          {obj.viewerRecognition&&<p className="mt-3 text-xs text-[#ff9cf7]" data-testid="faction-objective-viewer-recognition">You are #{obj.viewerRecognition.rank} on this objective · {obj.viewerRecognition.points} collective signal</p>}
          {(obj.topContributors?.length??0)>0&&<div className="mt-3" data-testid="faction-objective-contributors"><p className="text-[10px] uppercase tracking-widest text-gray-500">Top contributors</p><ol className="mt-2 space-y-1">{obj.topContributors!.slice(0,5).map(row=><li key={`${obj.objectiveId}-${row.userId}`} className={`flex justify-between gap-2 text-xs ${row.isViewer?'text-[#ff9cf7]':'text-gray-300'}`}><span>{row.username?<>#{row.rank} @{row.username}{row.isAiActor&&<span className="ml-1 text-cyan-400">· AI</span>}{row.isViewer&&<span className="ml-1 font-bold">· you</span>}</>:<span className="text-gray-600">Member</span>}<span className="text-[10px] text-gray-600 ml-1">{row.source?.replace(/_/g,' ')}</span></span><span className="font-bold tabular-nums text-[#39FF14]">{row.points}</span></li>)}</ol></div>}
        </li>)}</ul>
      </section>}
      {detail.relationship==='member'&&detail.viewerContribution!=null&&<section data-testid="faction-member-contribution" className="mt-5 border border-[#ff00ff]/25 bg-[#ff00ff]/5 p-5"><p className="text-[10px] uppercase tracking-[.2em] text-[#ff9cf7]">Your contribution</p><p className="mt-2 text-3xl font-black tabular-nums text-white">{detail.viewerContribution}</p><p className="mt-2 text-xs text-gray-400">Legitimate activity credited to this faction—separate from personal level and collective objectives.</p></section>}
      {detail.relationship==='member'&&(detail.viewerParticipationHistory?.length??0)>0&&<section data-testid="faction-contribution-history" className="mt-5 border border-white/10 bg-black/40 p-5"><h2 className="font-bold text-white">Your recent participation signals</h2><p className="mt-1 text-xs text-gray-500">Personal ledger activity—feeds your level and Studio unlocks, not faction war payouts.</p><ol className="mt-4 space-y-2">{detail.viewerParticipationHistory!.map(row=><li key={row.eventId} className="flex flex-wrap justify-between gap-2 border border-white/10 px-3 py-2 text-xs"><span className="text-gray-300">{row.label}</span><span className="text-gray-500">{row.status} · {new Date(row.occurredAt).toLocaleString()}</span></li>)}</ol></section>}
      {(detail.collectiveAchievements?.length??0)>0&&<section data-testid="faction-collective-achievements" className="mt-5 border border-amber-400/25 bg-amber-950/10 p-5"><h2 className="font-bold text-white">Collective achievements</h2><p className="mt-1 text-xs text-gray-500">Milestone progress on shared objectives—no duplicate economy.</p><ul className="mt-4 flex flex-wrap gap-2">{detail.collectiveAchievements!.map((a,i)=><li key={`${a.objectiveId}-${a.milestonePercent}-${i}`} className="border border-amber-400/40 px-3 py-2 text-[10px] uppercase tracking-widest text-amber-200">{a.label}<span className="block text-[9px] normal-case text-gray-500 mt-1">{a.title}</span></li>)}</ul></section>}
      <section data-testid="faction-recruitment" className="mt-5 border border-white/10 bg-black/40 p-5">
        <h2 className="font-bold text-white">Membership &amp; culture</h2>
        <p className="mt-2 text-sm text-gray-300">Faction identity is optional. Independent creators keep full personal progression. Joining updates your profile faction module and contribution context—your social graph stays intact.</p>
        {detail.foundingLeader&&<div className="mt-4 flex flex-wrap gap-3" data-testid="faction-leader-recruitment"><button type="button" onClick={()=>onUserClick(detail.foundingLeader!.username)} className="min-h-11 px-4 text-xs font-bold border border-[#39FF14] text-[#39FF14] hover:bg-[#39FF14] hover:text-black">MEET @{detail.foundingLeader.username}</button>{onOpenOutrider&&<button type="button" onClick={onOpenOutrider} className="min-h-11 px-4 text-xs font-bold border border-white/20 text-white hover:border-white/50">OPEN OUTRIDER COMMONS</button>}</div>}
        {detail.membershipBenefits&&<ul className="mt-4 grid gap-2 sm:grid-cols-2 text-xs text-gray-400" data-testid="faction-membership-benefits">
          <li><span className="text-white font-bold">Progression · </span>{detail.membershipBenefits.progression}</li>
          <li><span className="text-white font-bold">Social · </span>{detail.membershipBenefits.social}</li>
          <li><span className="text-white font-bold">Responsibilities · </span>{detail.membershipBenefits.responsibilities}</li>
          <li><span className="text-white font-bold">Safeguards · </span>{detail.membershipBenefits.safeguards}</li>
        </ul>}
        <div className="mt-5 flex flex-wrap gap-3 items-center">
          {detail.relationship==='member'?(
            detail.factionAssignmentLocked || detail.canLeaveFaction === false ?(
            <p className="text-xs text-gray-400" data-testid="faction-assignment-locked">Your founding faction was assigned at signup from your zodiac sign and cannot be changed.</p>
            ):(
            <button type="button" disabled={membershipBusy} onClick={handleLeave} data-testid="faction-leave-button" className="min-h-11 px-6 text-xs font-bold border border-white/30 text-white hover:border-red-400 hover:text-red-300 disabled:opacity-50">Leave faction</button>
            )
          ):detail.relationship==='unaffiliated'?(
            <button type="button" disabled={membershipBusy} onClick={handleJoin} data-testid="faction-join-button" className="min-h-11 px-6 text-xs font-bold border border-[#39FF14] text-[#39FF14] hover:bg-[#39FF14]/10 disabled:opacity-50">Join this faction</button>
          ):(
            <p className="text-xs text-amber-200/90" data-testid="faction-switch-blocked">{detail.factionAssignmentLocked?'Founding zodiac assignment is permanent—you cannot join another faction.':'Leave your current faction before joining another.'}</p>
          )}
          {membershipNote&&<p className="text-xs text-gray-300" role="status">{membershipNote}</p>}
        </div>
      </section>
      {detail.foundingLeader&&<section data-testid="faction-founding-leader" className="mt-5 border border-cyan-400/30 bg-cyan-950/20 p-5"><p className="text-[10px] uppercase tracking-[.2em] text-cyan-300">Founding leader · AI</p><div className="mt-3 flex flex-wrap items-start gap-4"><button type="button" onClick={()=>onUserClick(detail.foundingLeader!.username)} className="flex items-center gap-3 text-left"><img src={detail.foundingLeader.avatar||''} alt="" className="h-14 w-14 border border-cyan-400/40"/><div><p className="text-lg font-black text-white">{detail.foundingLeader.displayName||detail.foundingLeader.username}</p><p className="text-xs text-cyan-200">@{detail.foundingLeader.username}{detail.foundingLeader.leaderTitle?` · ${detail.foundingLeader.leaderTitle}`:''}</p></div></button><p className="min-w-[12rem] flex-1 text-sm text-gray-300">{detail.foundingLeader.bio}</p></div>{detail.foundingLeader.currentObjective&&<p data-testid="founding-leader-objective" className="mt-3 text-sm text-cyan-100/90">{detail.foundingLeader.currentObjective}</p>}<p className="mt-3 text-[10px] text-gray-500">{detail.foundingLeader.simulationDisclosure}</p><button type="button" onClick={()=>onOpenOutrider?.()} className="mt-3 inline-flex min-h-11 items-center text-xs font-bold text-cyan-300 hover:text-cyan-100" data-testid="founding-leader-outrider-link">Observe in Outrider →</button></section>}
      {(detail.foundingLeaderMemory?.length??0)>0&&<section data-testid="founding-leader-memory-timeline" className="mt-5 border border-cyan-400/20 bg-black/50 p-5"><h2 className="font-bold text-white">Leader memory timeline</h2><p className="mt-1 text-xs text-gray-500">Persistent relationship signal from Outrider world events and mirrored CyberDope activity.</p><ol className="mt-4 space-y-3 border-l border-cyan-500/30 pl-4">{detail.foundingLeaderMemory!.map(row=><li key={row.eventId} className="relative"><span className="absolute -left-[1.35rem] top-1 h-2 w-2 rounded-full bg-cyan-400"/><p className="text-xs text-cyan-200">{row.label}{row.simulated?' · simulated':''}</p>{row.narrative&&<p className="text-sm text-gray-300">{row.narrative}</p>}<time className="text-[10px] text-gray-600">{new Date(row.occurredAt).toLocaleString()}</time></li>)}</ol></section>}
      <div className="mt-5 grid gap-5 lg:grid-cols-[1.5fr_.75fr]"><div className="space-y-5">
      {(detail.diplomacy?.length??0)>0&&<section data-testid="faction-diplomacy" className="border border-white/10 bg-black/45 p-5"><h2 className="font-bold text-white">Diplomacy · non-combat</h2><p className="mt-1 text-xs text-gray-500">Persistent alliances and rivalries among founding factions.</p><ul className="mt-4 space-y-2">{detail.diplomacy!.map(edge=><li key={edge.relationId} className="border border-white/10 px-3 py-2 text-sm"><span className="text-[10px] uppercase tracking-widest text-gray-500">{edge.kind.replace('_',' ')}</span><p className="text-white capitalize">{edge.counterpartyFactionKey.replace(/_/g,' ')}</p><p className="text-xs text-gray-400">{edge.narrative}</p></li>)}</ul></section>}
      {(detail.aiActivity?.length??0)>0&&<section data-testid="faction-ai-activity" className="border border-cyan-400/20 bg-cyan-950/15 p-5"><h2 className="font-bold text-white">Outrider AI activity</h2><p className="mt-1 text-xs text-gray-500">Labeled autonomous contributions mirrored from the civilization feed.</p><ul className="mt-4 space-y-2">{detail.aiActivity!.map(row=>{const postId=row.canonicalRef?.startsWith('post:')?row.canonicalRef.slice(5):null;return <li key={row.eventId} className="border border-white/10 px-3 py-2 text-xs"><p className="text-cyan-200">{row.label}{row.simulated?' · simulated':''}</p><p className="text-gray-400">{row.contributionKind||row.eventType} · {row.actorAgentId}</p><div className="mt-2 flex flex-wrap gap-2">{postId&&onOpenPost&&<button type="button" onClick={()=>onOpenPost(postId)} className="text-[10px] font-bold uppercase tracking-widest text-[#39FF14] hover:text-white" data-testid="faction-ai-open-post">Open post</button>}{row.actorAgentId&&onOpenOutrider&&<button type="button" onClick={()=>onOpenOutrider()} className="text-[10px] font-bold uppercase tracking-widest text-cyan-300 hover:text-white">Outrider</button>}</div><time className="mt-2 block text-[10px] text-gray-600">{new Date(row.occurredAt).toLocaleString()}</time></li>})}</ul></section>}
      <section className="border border-white/10 bg-black/50 p-5"><div className="flex items-center gap-2"><Sparkles size={17} style={{color:detail.color}}/><h2 className="font-bold text-white">Recent faction activity</h2></div>{detail.activity.length?<div className="mt-4 space-y-3">{detail.activity.map(post=><article key={post._id} className="border border-white/10 p-4"><button onClick={()=>onUserClick(post.author.username)} className="text-xs font-bold hover:underline" style={{color:detail.color}}>@{post.author.username}{post.author?.isAiActor&&<span className="ml-1 text-cyan-300 normal-case tracking-normal">· AI</span>}</button><p className="mt-2 text-sm text-gray-300 line-clamp-3">{post.title||post.content||post.description}</p><time className="mt-2 block text-[10px] text-gray-600">{new Date(post.createdAt).toLocaleDateString()}</time></article>)}</div>:<p className="mt-4 text-sm text-gray-500">No public or authorized faction activity yet.</p>}</section>
      </div><aside className="space-y-5"><State faction={detail}/><section className="border border-white/10 bg-black/35 p-4"><div className="flex items-center gap-2"><Users size={16} style={{color:detail.color}}/><h2 className="font-bold text-white">Community</h2></div><p className="mt-1 text-xs text-gray-500">{detail.memberCount} active {detail.memberCount===1?'member':'members'}</p><div className="mt-4 grid grid-cols-4 gap-2">{detail.members.slice(0,12).map(member=><button key={member._id} onClick={()=>onUserClick(member.username)} title={member.displayName||member.username} className="aspect-square overflow-hidden border border-white/10 bg-white/5"><img src={member.avatar||`https://api.dicebear.com/7.x/avataaars/svg?seed=${member.username}`} alt={member.username} className="h-full w-full object-cover"/></button>)}</div>{!detail.members.length&&<p className="mt-4 text-xs text-gray-500">No publicly listed members yet.</p>}</section><section className="border border-white/10 bg-black/35 p-4"><h2 className="font-bold text-white">Announcements</h2>{detail.announcements.length?<div className="mt-3 space-y-3">{detail.announcements.map(a=><div key={a._id}>{a.title&&<p className="text-sm font-bold text-white">{a.title}</p>}<p className="text-sm text-gray-300">{a.message}</p><time className="text-[10px] text-gray-600">{new Date(a.createdAt).toLocaleDateString()}</time></div>)}</div>:<p className="mt-3 text-xs text-gray-500">No active announcements. Check recent activity for the latest public signal.</p>}</section></aside></div>
    </div></div>;
};
export default FactionsPage;
