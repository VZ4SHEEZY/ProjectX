import React, { useEffect, useMemo, useState } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Check,
  Eye,
  GripVertical,
  LockKeyhole,
  Monitor,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Smartphone,
  Trash2,
  X,
} from "lucide-react";
import { postAPI, profileAPI, progressionAPI } from "../services/api";
import {
  VIEWER_STATE_OPTIONS,
  previewModulesForViewer,
  type ProfileViewerState,
} from "../utils/profileViewerState";
import {
  profileVisualClassFrom,
  type VisualIdentityOverride,
  sanitizeVisualIdentityOverride,
} from "../utils/profileVisualIdentity";
import { getFactionVisualIdentity } from "../profileV2Themes";
import { DRIPS_MEMORIES_ENABLED, USER_FACING_PROGRESSION_ENABLED } from "../config";
import DripStylePicker from "./drip/DripStylePicker";
import {
  BADGE_SELECT_OPTIONS,
  PROGRESSION_DIMENSION_OPTIONS,
  PROGRESSION_UNLOCK_CATALOG,
  defaultProgressionCosmetics,
  unlockIdSet,
  type ProgressionCosmeticsPrefs,
} from "../utils/progressionUnlockCatalog";
import {
  badgePresentation,
  progressionCosmeticClassNames,
  themeWithProgressionAccent,
} from "../utils/applyProgressionCosmetics";
import type { ProgressionUnlock } from "./ProgressionPanel";
import { PROFILE_MODULE_REGISTRY, ProfileV2Module } from "./ProfileV2Modules";
import ProfileV2Modules from "./ProfileV2Modules";
import TopFriendsEditor from "./TopFriendsEditor";
import RelationshipManager from "./RelationshipManager";
import RewardsGlossaryStrip from "./RewardsGlossaryStrip";
import {
  FactionInfluence,
  ProfileThemeTokens,
  getFactionStarterTheme,
  profileThemeStyle,
  resolveProfileTheme,
} from "../profileV2Themes";
import { PERSONAL_WORLD_STUDIO_PRESETS } from "../utils/personalWorldStudioPresets";
import {
  atmosphereFromThemeTokens,
  personalWorldAtmosphereClass,
} from "../utils/personalWorldAtmosphere";

type StudioTab = 'design' | 'rewards' | 'modules' | 'access' | 'friends' | 'social';

interface ThemeEditorProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: StudioTab;
}
type RuleNode =
  | { op: "predicate"; type: string; creatorTierId?: string }
  | { op: "and" | "or"; children: RuleNode[] };
interface Rule {
  _id?: string;
  id?: string;
  name: string;
  expression: RuleNode;
  presentation: "hidden" | "locked_preview";
  enabled: boolean;
}

const predicateOptions = [
  ["everyone", "Public"],
  ["authenticated", "CyberDope users"],
  ["followers", "Followers"],
  ["friends", "Friends"],
  ["same_faction", "Same faction"],
  ["age_verified", "Age verified"],
  ["subscribers", "Subscriber (synthetic staging)"],
  ["creator_tier", "Membership tier (coming later)"],
  ["owner", "Only me"],
];
const defaultRule: Rule = {
  name: "Friends only",
  expression: { op: "predicate", type: "friends" },
  presentation: "locked_preview",
  enabled: true,
};
const designControlLabels:Record<string,string>={fontFamily:'Typography',layoutStyle:'Layout',spacing:'Spacing',borderStyle:'Frame',borderRadius:'Corners',effectIntensity:'Effect intensity'};
const designValueLabels:Record<string,string>={mono:'Mono',sans:'Modern Sans',serif:'Editorial Serif',display:'Display','single':'Single Column','sidebar-left':'Left Sidebar','sidebar-right':'Right Sidebar','masonry':'Gallery Grid',compact:'Compact',comfortable:'Comfortable',spacious:'Spacious',minimal:'Minimal',solid:'Solid',double:'Double Line',glow:'Glow',none:'None',small:'Subtle',medium:'Medium',large:'Round',off:'Off',low:'Low'};
const effectLabels:Record<string,string>={animations:'Motion',glowEffects:'Glow',scanlines:'Scanlines'};

const SortableModule = ({ module, onToggle, onRemove, onRule, onConfig, rules, previewPosts = [] }: any) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: module._id });
  const entry = PROFILE_MODULE_REGISTRY[module.type];
  const textField = (key: string, label: string, maxLength: number) => (
    <label className="block mt-2 text-[10px] text-gray-500">
      {label}
      <input value={module.config?.[key] || ""} maxLength={maxLength} onChange={(event) => onConfig(module._id, key, event.target.value)} className="mt-1 w-full bg-gray-950 border border-gray-800 text-xs text-gray-200 p-2 rounded" />
    </label>
  );
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`p-3 border border-gray-800 bg-black/70 rounded-lg ${isDragging ? "opacity-50" : ""}`}
    >
      <div className="flex items-center gap-2">
        <button
          aria-label={`Reorder ${entry?.label}`}
          {...attributes}
          {...listeners}
          className="cursor-grab text-gray-500"
        >
          <GripVertical size={16} />
        </button>
        <div className="flex-1">
          <p className="text-white text-sm font-bold">
            {entry?.label || module.type}
          </p>
          <p className="text-[10px] text-gray-500">{entry?.description}</p>
        </div>
        <button
          onClick={() => onToggle(module._id)}
          className={`text-[10px] px-2 py-1 border rounded ${module.enabled ? "text-green-300 border-green-800" : "text-gray-500 border-gray-800"}`}
        >
          {module.enabled ? "VISIBLE" : "HIDDEN"}
        </button>
        <button
          aria-label="Remove module"
          onClick={() => onRemove(module._id)}
          className="text-red-400"
        >
          <Trash2 size={14} />
        </button>
      </div>
      {module.type === "identity" && textField("tagline", "Hero tagline", 120)}
      {module.type === "bio" && textField("text", "About text", 500)}
      {module.type === "media" && <label className="block mt-2 text-[10px] text-gray-500">Gallery items<input type="number" min="1" max="12" value={module.config?.limit || 6} onChange={(event) => onConfig(module._id, "limit", Number(event.target.value))} className="mt-1 w-full bg-gray-950 border border-gray-800 text-xs text-gray-200 p-2 rounded" /></label>}
      {module.type === "creator_summary" && <>{textField("heading", "Creator heading", 100)}{textField("description", "Creator description", 300)}</>}
      {module.type === "music" && (
        <>
          {textField("title", "Track title", 80)}
          {textField("embedUrl", "Spotify embed URL", 400)}
          {textField("audioUrl", "Direct HTTPS audio (optional)", 400)}
          {textField("caption", "Caption", 160)}
          <p className="text-[10px] text-gray-600 mt-1">Playback starts only when visitors tap — no autoplay.</p>
        </>
      )}
      {module.type === "featured_posts" && textField("heading", "Section heading", 80)}
      {module.type === "featured_posts" && previewPosts.length > 0 && (
        <fieldset className="mt-2 max-h-36 overflow-y-auto border border-gray-800 rounded p-2">
          <legend className="text-[10px] text-gray-500 px-1">Pinned posts (max 6)</legend>
          {previewPosts.slice(0, 24).map((post: { _id: string; title?: string; content?: string }) => {
            const ids: string[] = Array.isArray(module.config?.postIds) ? module.config.postIds : [];
            const checked = ids.includes(post._id);
            return (
              <label key={post._id} className="flex gap-2 text-[10px] py-0.5 text-gray-300">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => {
                    const next = checked ? ids.filter((id: string) => id !== post._id) : [...ids, post._id].slice(0, 6);
                    onConfig(module._id, "postIds", next);
                  }}
                />
                <span className="truncate">{post.title || post.content?.slice(0, 48) || post._id}</span>
              </label>
            );
          })}
        </fieldset>
      )}
      {module.type === "collections_showcase" && (
        <>
          {textField("heading", "Albums heading", 80)}
          <label className="block mt-2 text-[10px] text-gray-500">
            Layout
            <select
              value={module.config?.layout || "grid"}
              onChange={(e) => onConfig(module._id, "layout", e.target.value)}
              className="mt-1 w-full bg-gray-950 border border-gray-800 text-xs text-gray-200 p-2 rounded"
            >
              <option value="grid">Grid</option>
              <option value="strip">Horizontal strip</option>
            </select>
          </label>
        </>
      )}
      {module.type === "achievements" && (
        <label className="flex items-center gap-2 mt-2 text-[10px] text-gray-400">
          <input
            type="checkbox"
            checked={module.config?.showLocked !== false}
            onChange={(e) => onConfig(module._id, "showLocked", e.target.checked)}
          />
          Show locked milestones as goals
        </label>
      )}
      <label className="block mt-2 text-[10px] text-gray-500">
        Grid placement
        <select
          aria-label={`Placement for ${entry?.label}`}
          value={module.config?.placement || "auto"}
          onChange={(e) => onConfig(module._id, "placement", e.target.value)}
          className="mt-1 w-full bg-gray-950 border border-gray-800 text-xs text-gray-200 p-2 rounded"
        >
          <option value="auto">Auto (layout default)</option>
          <option value="full">Full width</option>
          <option value="feature">Feature (wide)</option>
          <option value="half">Half column</option>
          <option value="sidebar">Sidebar (narrow)</option>
        </select>
      </label>
      <select
        aria-label={`Access rule for ${entry?.label}`}
        value={module.accessRuleId || ""}
        onChange={(e) => onRule(module._id, e.target.value)}
        className="mt-2 w-full bg-gray-950 border border-gray-800 text-xs text-gray-300 p-2 rounded"
      >
        <option value="">Public / profile audience</option>
        {rules.map((rule: Rule) => (
          <option key={rule._id || rule.id} value={rule._id || rule.id}>
            {rule.name} ·{" "}
            {rule.presentation === "hidden" ? "Hidden" : "Locked preview"}
          </option>
        ))}
      </select>
    </div>
  );
};

const RuleEditor = ({ rule, onChange, onDelete }: any) => {
  const expression = rule.expression;
  const children =
    expression.op === "predicate" ? [expression] : expression.children;
  const setChild = (index: number, key: string, value: string) => {
    const next = children.map((item: RuleNode, i: number) =>
      i === index ? { ...item, [key]: value } : item,
    );
    onChange({
      ...rule,
      expression:
        next.length === 1
          ? next[0]
          : {
              op: expression.op === "predicate" ? "and" : expression.op,
              children: next,
            },
    });
  };
  return (
    <div className="border border-gray-800 rounded-lg p-3 space-y-3">
      <div className="flex gap-2">
        <input
          aria-label="Rule name"
          value={rule.name}
          maxLength={80}
          onChange={(e) => onChange({ ...rule, name: e.target.value })}
          className="flex-1 bg-black border border-gray-700 p-2 text-white text-sm rounded"
        />
        <button
          aria-label="Delete rule"
          onClick={onDelete}
          className="text-red-400"
        >
          <Trash2 size={15} />
        </button>
      </div>
      <div className="flex gap-2">
        <select
          aria-label="Rule operator"
          value={expression.op === "predicate" ? "single" : expression.op}
          onChange={(e) => {
            const op = e.target.value;
            if (op === "single") onChange({ ...rule, expression: children[0] });
            else
              onChange({
                ...rule,
                expression: {
                  op,
                  children:
                    children.length > 1
                      ? children
                      : [children[0], { op: "predicate", type: "friends" }],
                },
              });
          }}
          className="bg-black border border-gray-700 p-2 text-xs text-white rounded"
        >
          <option value="single">Single condition</option>
          <option value="and">All conditions (AND)</option>
          <option value="or">Any condition (OR)</option>
        </select>
        <select
          aria-label="Locked presentation"
          value={rule.presentation}
          onChange={(e) => onChange({ ...rule, presentation: e.target.value })}
          className="bg-black border border-gray-700 p-2 text-xs text-white rounded"
        >
          <option value="hidden">Hidden</option>
          <option value="locked_preview">Locked Preview</option>
        </select>
      </div>
      {children.map((child: RuleNode, index: number) => (
        <div key={index} className="flex gap-2">
          <select
            aria-label={`Condition ${index + 1}`}
            value={(child as any).type}
            onChange={(e) => setChild(index, "type", e.target.value)}
            className="flex-1 bg-gray-950 border border-gray-800 p-2 text-xs text-white rounded"
          >
            {predicateOptions.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          {children.length > 1 && (
            <button
              onClick={() => {
                const next = children.filter(
                  (_: any, i: number) => i !== index,
                );
                onChange({
                  ...rule,
                  expression:
                    next.length === 1
                      ? next[0]
                      : { ...expression, children: next },
                });
              }}
              className="text-gray-500"
            >
              <X size={14} />
            </button>
          )}
        </div>
      ))}
      {expression.op !== "predicate" && children.length < 8 && (
        <button
          onClick={() =>
            onChange({
              ...rule,
              expression: {
                ...expression,
                children: [...children, { op: "predicate", type: "friends" }],
              },
            })
          }
          className="text-xs text-cyan-300"
        >
          <Plus size={12} className="inline" /> Add condition
        </button>
      )}{" "}
      {children.some((child: any) =>
        ["subscribers", "creator_tier"].includes(child.type),
      ) && (
        <p className="text-[10px] text-amber-300">
          Subscription conditions are saved safely but fail closed until paid
          memberships launch.
        </p>
      )}
    </div>
  );
};

const ThemeEditor: React.FC<ThemeEditorProps> = ({ isOpen, onClose, initialTab }) => {
  const [loading, setLoading] = useState(true),
    [saving, setSaving] = useState(false),
    [status, setStatus] = useState("");
  const [tab, setTab] = useState<
      "design" | "rewards" | "modules" | "access" | "friends" | "social"
    >("design"),
    [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [profile, setProfile] = useState<any>({}),
    [owner, setOwner] = useState<any>({
      username: "you",
      faction: "Unaffiliated",
    }),
    [theme, setTheme] = useState<ProfileThemeTokens>(getFactionStarterTheme()),
    [influence, setInfluence] = useState<FactionInfluence>("full");
  const [modules, setModules] = useState<any[]>([]),
    [rules, setRules] = useState<Rule[]>([]);
  const [progressionCosmetics, setProgressionCosmetics] = useState<ProgressionCosmeticsPrefs>(
    defaultProgressionCosmetics(),
  );
  const [progressionUnlocks, setProgressionUnlocks] = useState<ProgressionUnlock[]>([]);
  const [defaultDripStyleId, setDefaultDripStyleId] = useState<string | null>(null);
  const [visualIdentity, setVisualIdentity] = useState<VisualIdentityOverride | null>(null);
  const [viewerPreview, setViewerPreview] = useState<ProfileViewerState>("owner");
  const [previewPosts, setPreviewPosts] = useState<Array<Record<string, unknown>>>([]);
  const [participationHint, setParticipationHint] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  useEffect(() => {
    if (!isOpen) return;
    if (typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches) {
      setDevice('mobile');
    }
    if (initialTab) setTab(initialTab);
    setLoading(true);
    profileAPI
      .getMine()
      .then((response) => {
        const data = response.data?.data || {};
        const p = data.profile || {};
        const faction = data.owner?.faction || p.faction || "Unaffiliated";
        setProfile(p);
        setOwner({
          ...data.owner,
          ...p,
          username: data.owner?.username || "you",
          faction,
        });
        setInfluence(data.layout?.factionStarterTheme || "full");
        setTheme({
          ...getFactionStarterTheme(faction),
          ...(data.layout?.theme || {}),
        });
        setVisualIdentity(sanitizeVisualIdentityOverride(data.layout?.visualIdentity));
        setModules(
          (data.modules || []).map((m: any) => ({
            ...m,
            _id: String(m._id),
            accessRuleId: m.accessRule ? String(m.accessRule) : "",
          })),
        );
        setRules(
          (data.accessRules || []).map((r: any) => ({
            ...r,
            id: String(r._id),
          })),
        );
        setProgressionCosmetics({
          ...defaultProgressionCosmetics(),
          ...(data.layout?.progressionCosmetics || {}),
        });
        const dripDefault = data.layout?.dripCosmetics?.defaultDripStyleId;
        setDefaultDripStyleId(typeof dripDefault === 'string' ? dripDefault : null);
        if (USER_FACING_PROGRESSION_ENABLED && data.owner?._id) {
          progressionAPI
            .getUser(String(data.owner._id))
            .then((res) => setProgressionUnlocks(res.data?.data?.unlocks?.unlocked || []))
            .catch(() => setProgressionUnlocks([]));
          progressionAPI
            .getMyParticipation()
            .then((res) => {
              const hint = res.data?.data?.recognition?.hint;
              const next = res.data?.data?.recognition?.nextCosmeticUnlock;
              if (hint && next?.name) {
                setParticipationHint(`${hint} Next Studio unlock: ${next.name} (L${next.level}).`);
              } else if (hint) setParticipationHint(hint);
            })
            .catch(() => setParticipationHint(null));
        }
        const authorId = data.owner?._id || data.profile?.user;
        if (authorId) {
          void postAPI
            .getPosts({ author: String(authorId), limit: 48 })
            .then((res) => setPreviewPosts(res.data?.data || []))
            .catch(() => setPreviewPosts([]));
        } else {
          setPreviewPosts([]);
        }
      })
      .catch(() => setStatus("Could not load Profile V2."))
      .finally(() => setLoading(false));
  }, [isOpen, initialTab]);
  const resolved = useMemo(() => {
    const base = resolveProfileTheme(owner.faction, influence, theme);
    return themeWithProgressionAccent(base, progressionCosmetics, progressionUnlocks);
  }, [owner.faction, influence, theme, progressionCosmetics, progressionUnlocks]);
  const previewOwner = useMemo(
    () => ({
      ...owner,
      progressionBadge: badgePresentation(progressionCosmetics, progressionUnlocks),
    }),
    [owner, progressionCosmetics, progressionUnlocks],
  );
  const previewCosmeticClass = useMemo(
    () => progressionCosmeticClassNames(progressionCosmetics, progressionUnlocks),
    [progressionCosmetics, progressionUnlocks],
  );
  const unlocked = useMemo(() => unlockIdSet(progressionUnlocks), [progressionUnlocks]);
  const previewModules = useMemo(() => {
    const enabled = modules
      .filter((m) => m.enabled)
      .map((m) => ({ ...m, config: m.config || {} }));
    return previewModulesForViewer(enabled as ProfileV2Module[], viewerPreview);
  }, [modules, viewerPreview]);
  const previewVisualClass = useMemo(
    () => profileVisualClassFrom(owner.faction, visualIdentity),
    [owner.faction, visualIdentity],
  );
  const factionVisual = getFactionVisualIdentity(owner.faction);
  const save = async () => {
    setSaving(true);
    setStatus("");
    try {
      const ruleResult = await profileAPI.saveAccessRules(
        rules.map((r) => ({
          id: r._id || (/^([a-f\d]{24})$/i.test(r.id || "") ? r.id : undefined),
          name: r.name,
          expression: r.expression,
          presentation: r.presentation,
          enabled: r.enabled,
        })),
      );
      const savedRules = ruleResult.data?.data || [];
      const named = new Map(
        savedRules.map((r: any) => [r.name, String(r._id)]),
      );
      const outgoing = modules.map((m, index) => ({
        type: m.type,
        position: index,
        enabled: m.enabled,
        config: m.config || {},
        accessRuleId: m.accessRuleId?.startsWith("new-")
          ? named.get(rules.find((r) => r.id === m.accessRuleId)?.name)
          : m.accessRuleId || null,
      }));
      await profileAPI.updateMine(
        {},
        {
          theme,
          factionStarterTheme: influence,
          progressionCosmetics,
          visualIdentity: visualIdentity || null,
          ...(DRIPS_MEMORIES_ENABLED
            ? { dripCosmetics: { defaultDripStyleId: defaultDripStyleId || null } }
            : {}),
        },
      );
      await profileAPI.saveModules(outgoing);
      setStatus("Profile published.");
      window.dispatchEvent(new Event("profileV2Updated"));
    } catch (error: any) {
      setStatus(error?.response?.data?.message || "Save failed.");
    } finally {
      setSaving(false);
    }
  };
  const addModule = (type: string) =>
    setModules((current) => [
      ...current,
      {
        _id: `new-${crypto.randomUUID()}`,
        type,
        position: current.length,
        enabled: true,
        config: {},
        accessRuleId: "",
      },
    ]);
  if (!isOpen) return null;
  return (
    <div
      className="fixed inset-0 z-[200] bg-black/95 backdrop-blur-xl flex flex-col"
      data-testid="profile-v2-studio"
    >
      <header className="min-h-16 border-b border-gray-800 flex items-center px-3 md:px-4 py-2 gap-2 md:gap-3 profile-studio-header">
        <Palette className="text-[#39FF14]" />
        <div className="flex-1">
          <h1 className="text-white font-black">PROFILE STUDIO</h1>
          <p className="text-[10px] text-gray-500">
            Build a personal page—not a settings screen.
          </p>
        </div>
        <button
          onClick={() => setDevice(device === "desktop" ? "mobile" : "desktop")}
          className="p-2 text-gray-300"
          aria-label="Switch preview device"
        >
          {device === "desktop" ? <Monitor /> : <Smartphone />}
        </button>
        <button
          onClick={save}
          disabled={saving}
          className="px-3 md:px-4 py-2 bg-[#39FF14] text-black font-bold text-xs rounded flex gap-2 whitespace-nowrap"
        >
          <Save size={14} />
          {saving ? "SAVING…" : "SAVE & PUBLISH"}
        </button>
        <button onClick={onClose} aria-label="Close">
          <X className="text-gray-400" />
        </button>
      </header>
      <div className="profile-studio-workspace flex-1 grid lg:grid-cols-[380px_1fr] overflow-hidden">
        <aside className="profile-studio-controls border-r border-gray-800 overflow-y-auto p-3 md:p-4">
          <nav className="sticky top-0 z-10 bg-black/95 grid grid-cols-3 md:grid-cols-6 gap-1 mb-5 pb-2">
            {(["design", "rewards", "modules", "access", "friends", "social"] as const).map(
              (value) => (
                <button
                  key={value}
                  onClick={() => setTab(value)}
                  className={`text-[10px] uppercase py-2 rounded ${tab === value ? "bg-white text-black" : "bg-gray-900 text-gray-400"}`}
                >
                  {value}
                </button>
              ),
            )}
          </nav>
          {loading ? (
            <p className="text-gray-500">Loading normalized profile…</p>
          ) : (
            <>
              {tab === "rewards" && (
                <div className="space-y-5" data-testid="theme-editor-rewards">
                  <RewardsGlossaryStrip />
                  <p className="text-xs text-gray-300">
                    Participation rewards earned through legitimate activity. Locked options stay visible as goals—they cannot be forged.
                  </p>
                  <p className="text-[10px] text-gray-500 border border-white/10 p-2" data-testid="rewards-studio-hint">
                    {participationHint ||
                      "Equip earned items here; locked rows show level requirements. Progression accent requires L11 · Signal Mark is L1 on the participation ledger."}
                  </p>
                  {DRIPS_MEMORIES_ENABLED && (
                    <fieldset data-testid="theme-editor-drip-default">
                      <legend className="text-xs text-gray-400 mb-2">Default Drip style</legend>
                      <p className="text-[10px] text-gray-500 mb-2">
                        Applied when you publish without picking a per-post style. Earned styles only—purchases stay off staging.
                      </p>
                      <DripStylePicker
                        value={defaultDripStyleId}
                        onChange={setDefaultDripStyleId}
                        previewContentId="profile-studio-drip"
                        mediaFingerprint={owner.username || 'studio'}
                      />
                    </fieldset>
                  )}
                  <fieldset>
                    <legend className="text-xs text-gray-400 mb-2">Profile badge</legend>
                    <div className="grid gap-2">
                      <button
                        type="button"
                        onClick={() => setProgressionCosmetics((c) => ({ ...c, activeBadgeId: null }))}
                        className={`p-2 border text-xs rounded text-left ${!progressionCosmetics.activeBadgeId ? "border-[#39FF14] text-white" : "border-gray-800 text-gray-500"}`}
                      >
                        No badge
                      </button>
                      {BADGE_SELECT_OPTIONS.map((option) => {
                        const locked = !unlocked.has(option.unlockId);
                        const active = progressionCosmetics.activeBadgeId === option.id;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            disabled={locked}
                            onClick={() => setProgressionCosmetics((c) => ({ ...c, activeBadgeId: option.id }))}
                            data-testid={locked ? `reward-option-locked-${option.id}` : `reward-option-unlocked-${option.id}`}
                            className={`p-2 border text-xs rounded text-left flex items-center justify-between ${active ? "border-[#ff00ff] text-white" : "border-gray-800 text-gray-400"} ${locked ? "opacity-40" : ""}`}
                          >
                            <span>
                              {option.label}
                              {locked && <span className="block text-[9px] text-gray-600 mt-0.5">Locked · earn via participation</span>}
                            </span>
                            {locked ? <LockKeyhole size={12} /> : <Check size={12} className="text-[#39FF14]" />}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                  <fieldset>
                    <legend className="text-xs text-gray-400 mb-2">Progression accent</legend>
                    <div className="grid grid-cols-3 gap-2">
                      {(["off", "progression", "apex"] as const).map((value) => {
                        const locked = value === "progression" ? !unlocked.has("profile_accent") : value === "apex" ? !unlocked.has("apex_signature") : false;
                        return (
                          <button
                            key={value}
                            type="button"
                            disabled={locked}
                            onClick={() => setProgressionCosmetics((c) => ({ ...c, accentSource: value }))}
                            className={`p-2 border text-[10px] uppercase rounded ${progressionCosmetics.accentSource === value ? "border-[#ff00ff] text-white" : "border-gray-800 text-gray-500"} ${locked ? "opacity-40" : ""}`}
                          >
                            {value === "off" ? "Off" : value === "progression" ? "Accent" : "Apex"}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                  <fieldset>
                    <legend className="text-xs text-gray-400 mb-2">Dimension spotlight</legend>
                    <select
                      disabled={!unlocked.has("dimension_spotlight")}
                      value={progressionCosmetics.spotlightDimension || ""}
                      onChange={(e) => setProgressionCosmetics((c) => ({
                        ...c,
                        spotlightDimension: e.target.value || null,
                      }))}
                      className="w-full bg-gray-950 border border-gray-800 text-xs text-gray-200 p-2 rounded"
                    >
                      <option value="">Strongest dimension (default)</option>
                      {PROGRESSION_DIMENSION_OPTIONS.map(([key, label]) => (
                        <option key={key} value={key}>{label}</option>
                      ))}
                    </select>
                    {!unlocked.has("dimension_spotlight") && (
                      <p className="text-[10px] text-gray-500 mt-2">Unlocks at L26 · Influential tier.</p>
                    )}
                    {unlocked.has("dimension_spotlight") && !modules.some((m) => m.type === "dimension_spotlight") && (
                      <button
                        type="button"
                        className="mt-3 w-full border border-[#ff00ff]/50 text-xs py-2 text-[#ff9cf7] hover:bg-[#ff00ff]/10"
                        data-testid="add-dimension-spotlight-module"
                        onClick={() => {
                          addModule("dimension_spotlight");
                          setTab("modules");
                        }}
                      >
                        Add Dimension Spotlight module to profile
                      </button>
                    )}
                  </fieldset>
                  <label className="flex items-center gap-2 text-xs text-gray-300">
                    <input
                      type="checkbox"
                      disabled={!unlocked.has("signal_aura")}
                      checked={Boolean(progressionCosmetics.auraEnabled)}
                      onChange={(e) => setProgressionCosmetics((c) => ({ ...c, auraEnabled: e.target.checked }))}
                    />
                    Signal Aura {!unlocked.has("signal_aura") && <span className="text-gray-600">(L51)</span>}
                  </label>
                  <ul className="text-[10px] text-gray-500 space-y-1">
                    {PROGRESSION_UNLOCK_CATALOG.map((item) => (
                      <li key={item.id} className={unlocked.has(item.id) ? "text-[#39FF14]" : ""}>
                        {unlocked.has(item.id) ? "✓" : "○"} L{item.level} · {item.name}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {tab === "design" && (
                <div className="space-y-5">
                  <fieldset data-testid="theme-editor-atmosphere-presets">
                    <legend className="text-xs text-gray-400 mb-2">World atmosphere presets</legend>
                    <p className="text-[10px] text-gray-500 mb-2">
                      One tap sets layout, type, and effects — tune colors below so every profile stays distinct.
                    </p>
                    <div className="grid gap-2">
                      {PERSONAL_WORLD_STUDIO_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          className="text-left border border-gray-800 hover:border-[#39FF14]/40 rounded p-2 text-xs text-gray-200"
                          onClick={() =>
                            setTheme((current) => ({
                              ...current,
                              ...preset.tokens,
                            }))
                          }
                        >
                          <span className="font-bold text-white">{preset.label}</span>
                          <span className="block text-[10px] text-gray-500">{preset.hint}</span>
                        </button>
                      ))}
                    </div>
                    <p className="text-[10px] text-[#39FF14]/80 mt-2">
                      Preview mood:{" "}
                      {personalWorldAtmosphereClass(atmosphereFromThemeTokens(theme)).replace("personal-world--", "")}
                    </p>
                  </fieldset>
                  <fieldset data-testid="theme-editor-visual-identity">
                    <legend className="text-xs text-gray-400 mb-2">Faction skin overrides</legend>
                    <p className="text-[10px] text-gray-500 mb-2">
                      Default: {factionVisual.label}. Override pattern, surface, or silhouette without changing faction membership.
                    </p>
                    {(
                      [
                        ["motif", ["grid", "stripes", "circuit", "stars", "noise", "rings", "weave", "rays", "dots", "shards"]],
                        ["surface", ["glass", "metal", "paper", "void"]],
                        ["silhouette", ["square", "cut", "soft", "ornate"]],
                        ["rhythm", ["tight", "balanced", "cinematic"]],
                      ] as const
                    ).map(([key, options]) => (
                      <label key={key} className="block text-[10px] text-gray-500 mt-2 capitalize">
                        {key}
                        <select
                          value={(visualIdentity as Record<string, string>)?.[key] || ""}
                          onChange={(e) => {
                            const value = e.target.value;
                            setVisualIdentity((current) => {
                              const next = { ...(current || {}) };
                              if (!value) delete (next as Record<string, string>)[key];
                              else (next as Record<string, string>)[key] = value;
                              return Object.keys(next).length ? next : null;
                            });
                          }}
                          className="mt-1 w-full bg-gray-950 border border-gray-800 text-xs text-gray-200 p-2 rounded"
                        >
                          <option value="">Faction default</option>
                          {options.map((opt) => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </select>
                      </label>
                    ))}
                  </fieldset>
                  <fieldset>
                    <legend className="text-xs text-gray-400 mb-2">
                      Faction influence
                    </legend>
                    <div className="grid grid-cols-3 gap-2">
                      {(["full", "partial", "off"] as const).map((value) => (
                        <button
                          key={value}
                          onClick={() => setInfluence(value)}
                          className={`p-2 border text-xs uppercase rounded ${influence === value ? "border-[var(--profile-primary)] text-white" : "border-gray-800 text-gray-500"}`}
                        >
                          {value}
                        </button>
                      ))}
                    </div>
                    <p className="text-[10px] text-gray-500 mt-2">
                      Off preserves visible faction identity while removing most
                      faction styling.
                    </p>
                  </fieldset>
                  <button
                    onClick={() =>
                      setTheme(getFactionStarterTheme(owner.faction))
                    }
                    className="w-full border border-gray-700 p-2 text-xs text-gray-300 rounded"
                  >
                    <RotateCcw size={13} className="inline mr-2" />
                    Reset to {owner.faction} starter
                  </button>
                  <div className="grid grid-cols-2 gap-3">
                    {(
                      [
                        "primaryColor",
                        "secondaryColor",
                        "accentColor",
                        "backgroundColor",
                      ] as const
                    ).map((key) => (
                      <label key={key} className="text-[10px] text-gray-400">
                        {key.replace("Color", "")}
                        <input
                          type="color"
                          value={theme[key]}
                          onChange={(e) =>
                            setTheme({ ...theme, [key]: e.target.value })
                          }
                          className="w-full h-10 mt-1 bg-transparent"
                        />
                      </label>
                    ))}
                  </div>
                  {(
                    [
                      ["fontFamily", ["mono", "sans", "serif", "display"]],
                      [
                        "layoutStyle",
                        ["single", "sidebar-left", "sidebar-right", "masonry"],
                      ],
                      ["spacing", ["compact", "comfortable", "spacious"]],
                      ["borderStyle", ["minimal", "solid", "double", "glow"]],
                      ["borderRadius", ["none", "small", "medium", "large"]],
                      ["effectIntensity", ["off", "low", "medium"]],
                    ] as any[]
                  ).map(([key, values]) => (
                    <label key={key} className="block text-xs text-gray-400">
                      {designControlLabels[key] || key}
                      <select
                        value={(theme as any)[key]}
                        onChange={(e) =>
                          setTheme({ ...theme, [key]: e.target.value } as any)
                        }
                        className="mt-1 w-full bg-black border border-gray-700 text-white p-2 rounded"
                      >
                        {values.map((v: string) => (
                          <option key={v} value={v}>{designValueLabels[v] || v}</option>
                        ))}
                      </select>
                    </label>
                  ))}
                  <div className="grid grid-cols-3 gap-2">
                    {(["animations", "glowEffects", "scanlines"] as const).map(
                      (key) => (
                        <button
                          key={key}
                          onClick={() =>
                            setTheme({ ...theme, [key]: !theme[key] })
                          }
                          className={`p-2 border text-[10px] rounded ${theme[key] ? "border-green-600 text-green-300" : "border-gray-800 text-gray-500"}`}
                        >
                          <Check size={12} className="inline mr-1" />
                          {effectLabels[key] || key}
                        </button>
                      ),
                    )}
                  </div>
                  <label className="block text-xs text-gray-400">
                    Safe background image URL
                    <input
                      value={theme.backgroundImage}
                      onChange={(e) =>
                        setTheme({ ...theme, backgroundImage: e.target.value })
                      }
                      placeholder="https://…"
                      className="mt-1 w-full bg-black border border-gray-700 text-white p-2 rounded"
                    />
                  </label>
                  <label className="block text-xs text-gray-400 mt-2">
                    Optional muted video backdrop (HTTPS, no audio)
                    <input
                      value={(theme as { backgroundVideo?: string }).backgroundVideo || ""}
                      onChange={(e) =>
                        setTheme({ ...theme, backgroundVideo: e.target.value } as typeof theme)
                      }
                      placeholder="https://…mp4"
                      className="mt-1 w-full bg-black border border-gray-700 text-white p-2 rounded"
                    />
                  </label>
                  {(theme as { backgroundVideo?: string }).backgroundVideo && (
                    <button
                      type="button"
                      className="mt-2 text-[10px] text-amber-300 underline"
                      onClick={() => setTheme({ ...theme, backgroundVideo: "" } as typeof theme)}
                    >
                      Clear video backdrop
                    </button>
                  )}
                </div>
              )}
              {tab === "modules" && (
                <div>
                  <p className="text-[10px] text-gray-500 mb-3 md:hidden" data-testid="modules-mobile-hint">
                    Drag handles reorder modules · visibility toggles hide without deleting · subscriber rules stay server-enforced.
                  </p>
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={({ active, over }) => {
                      if (over && active.id !== over.id)
                        setModules((items) =>
                          arrayMove(
                            items,
                            items.findIndex((i) => i._id === active.id),
                            items.findIndex((i) => i._id === over.id),
                          ),
                        );
                    }}
                  >
                    <SortableContext
                      items={modules.map((m) => m._id)}
                      strategy={verticalListSortingStrategy}
                    >
                      <div className="space-y-2">
                        {modules.map((module) => (
                          <SortableModule
                            key={module._id}
                            module={module}
                            rules={rules}
                            previewPosts={previewPosts}
                            onToggle={(id: string) =>
                              setModules((items) =>
                                items.map((m) =>
                                  m._id === id
                                    ? { ...m, enabled: !m.enabled }
                                    : m,
                                ),
                              )
                            }
                            onRemove={(id: string) =>
                              setModules((items) =>
                                items.filter((m) => m._id !== id),
                              )
                            }
                            onRule={(id: string, value: string) =>
                              setModules((items) =>
                                items.map((m) =>
                                  m._id === id
                                    ? { ...m, accessRuleId: value }
                                    : m,
                                ),
                              )
                            }
                            onConfig={(id: string, key: string, value: unknown) =>
                              setModules((items) => items.map((m) => m._id === id ? { ...m, config: { ...(m.config || {}), [key]: value } } : m))
                            }
                          />
                        ))}
                      </div>
                    </SortableContext>
                  </DndContext>
                  <p className="text-xs text-gray-500 mt-5 mb-2">
                    Add a module
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(PROFILE_MODULE_REGISTRY).map(
                      ([type, entry]) => (
                        <button
                          key={type}
                          disabled={modules.some((m) => m.type === type)}
                          onClick={() => addModule(type)}
                          className="border border-gray-700 text-gray-300 p-2 text-xs rounded disabled:opacity-30"
                        >
                          <Plus size={12} className="inline" /> {entry.label}
                        </button>
                      ),
                    )}
                  </div>
                </div>
              )}
              {tab === "access" && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs text-gray-400">
                    <LockKeyhole size={15} />
                    Human-readable module access
                  </div>
                  {rules.map((rule, index) => (
                    <RuleEditor
                      key={rule.id || index}
                      rule={rule}
                      onChange={(next: Rule) =>
                        setRules((items) =>
                          items.map((item, i) => (i === index ? next : item)),
                        )
                      }
                      onDelete={() =>
                        setRules((items) => items.filter((_, i) => i !== index))
                      }
                    />
                  ))}
                  <button
                    onClick={() =>
                      setRules((items) => [
                        ...items,
                        { ...defaultRule, id: `new-${crypto.randomUUID()}` },
                      ])
                    }
                    className="text-xs text-cyan-300"
                  >
                    <Plus size={13} className="inline" /> Add access rule
                  </button>
                </div>
              )}
              {tab === "friends" && <TopFriendsEditor />}
              {tab === "social" && <RelationshipManager />}
            </>
          )}
        </aside>
        <main className="profile-studio-preview overflow-auto bg-[#030303] p-3 md:p-8">
          <div
            className={`${device === "mobile" ? "max-w-[390px]" : "max-w-6xl"} ${previewVisualClass} profile-layout-${resolved.layoutStyle} profile-border-${resolved.borderStyle} ${previewCosmeticClass} ${resolved.scanlines ? "profile-scanlines" : ""} ${resolved.glowEffects ? "profile-glow" : ""} mx-auto transition-all profile-v2-page min-h-full p-3 md:p-6 relative`}
            style={profileThemeStyle(resolved)}
          >
            {resolved.backgroundVideo && (
              <video
                className="pointer-events-none fixed inset-0 w-full h-full object-cover opacity-25 z-0"
                src={resolved.backgroundVideo}
                muted
                loop
                playsInline
                autoPlay
                aria-hidden
              />
            )}
            <div
              className="mb-4 flex flex-wrap gap-2 justify-between items-center text-[10px] uppercase tracking-widest relative z-[1]"
              style={{ color: "var(--profile-primary)" }}
            >
              <span>
                {owner.faction} · {influence} influence
              </span>
              <label className="flex items-center gap-1 normal-case">
                <span className="sr-only">Preview audience</span>
                <Eye size={12} aria-hidden />
                <select
                  aria-label="Preview audience"
                  value={viewerPreview}
                  onChange={(e) => setViewerPreview(e.target.value as ProfileViewerState)}
                  className="bg-black border border-gray-700 text-[10px] text-gray-200 rounded px-1 py-0.5"
                  data-testid="profile-studio-viewer-preview"
                >
                  {VIEWER_STATE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.emoji} {opt.label}
                    </option>
                  ))}
                </select>
              </label>
              <span>{device} preview</span>
            </div>
            <div className="relative z-[1]">
            <ProfileV2Modules
              modules={previewModules as ProfileV2Module[]}
              userId={String(profile.user || owner._id || "preview")}
              owner={previewOwner}
              posts={previewPosts}
              preview
              progressionCosmetics={progressionCosmetics}
            />
            </div>
          </div>
        </main>
      </div>
      {status && (
        <div
          role="status"
          className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4 bg-black border border-[#39FF14] text-white px-4 py-3 text-sm z-[220]"
        >
          {status}
        </div>
      )}
    </div>
  );
};
export default ThemeEditor;
