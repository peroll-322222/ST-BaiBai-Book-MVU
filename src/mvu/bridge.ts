/**
 * 状态栏数据映射层：直接把柏宝书自身维护的 memory（state / protagonist / npcs / items / plans / vars）
 * 映射为状态栏视图模型，不再依赖第三方 MVU 引擎或第三套 API。
 * 当 memory.vars 中启用了「完整状态栏变量模板」时，自动激活完整 5 标签（含开发度/色情履历/体液/性格基调）。
 */
import { classifyNpcPresence, deriveMemory } from '@/memory/apply';
import { fmtNpcAffinity } from '@/memory/npcRelations';
import { derivedMeta, memory } from '@/memory/store';
import type { BaibaiMemory, JsonValue, MemItem, MemNpc, NpcAffinityLevel, NpcPresence } from '@/memory/types';
import { getContext } from '@/st/context';
import type { MvuCharacter, MvuStatData } from './types';

export interface StatusNpcView {
  id: string;
  name: string;
  presence: NpcPresence;
  important: boolean;
  follow: boolean;
  relation: string;
  title: string;
  gender: string;
  age: string;
  personality: string;
  desc: string;
  outfit: string;
  condition: string;
  location: string;
  ties: string;
  affinityText: string;
  affinityInner: NpcAffinityLevel | null | undefined;
  affinityOuter: NpcAffinityLevel | null | undefined;
  affinityNote: string;
}

export interface StatusSnapshot {
  hasData: boolean;
  /** 若 memory.vars 符合完整状态栏结构，则直接供 5 标签完整版渲染 */
  fullStat: MvuStatData | null;
  time: string;
  location: string;
  sceneFocus: string;
  protagonist: {
    name: string;
    gender: string;
    age: string;
    identity: string;
    appearance: string;
    outfit: string;
    condition: string;
  };
  npcs: StatusNpcView[];
  presentNpcs: StatusNpcView[];
  carriedItems: MemItem[];
  storedItems: MemItem[];
  activePlans: { id: string; text: string; kind?: string }[];
  vars: Record<string, JsonValue>;
}

const PRESENCE_RANK: Record<NpcPresence, number> = {
  present: 0,
  nearby: 1,
  absent: 2,
};

export function affinityPercent(level: NpcAffinityLevel | null | undefined): number | null {
  if (level === -2) return 10;
  if (level === -1) return 30;
  if (level === 0) return 50;
  if (level === 1) return 75;
  if (level === 2) return 95;
  return null;
}

export function affinityLabel(level: NpcAffinityLevel | null | undefined): string {
  if (level === -2) return '厌恶/敌意';
  if (level === -1) return '冷淡/戒备';
  if (level === 0) return '中性/平静';
  if (level === 1) return '好感/亲近';
  if (level === 2) return '深爱/信赖';
  return '未知';
}

function mapNpc(npc: MemNpc, mem: BaibaiMemory): StatusNpcView {
  const presence = classifyNpcPresence(npc, mem.scenes, mem.state.location, mem.state.locationPath);
  return {
    id: npc.id,
    name: npc.name,
    presence,
    important: !!npc.important,
    follow: !!npc.follow,
    relation: npc.relation || '',
    title: npc.title || '',
    gender: npc.gender || '',
    age: npc.age || '',
    personality: npc.personality || '',
    desc: npc.desc || '',
    outfit: npc.outfit || '',
    condition: npc.condition || '',
    location: npc.location || '',
    ties: npc.ties || '',
    affinityText: fmtNpcAffinity(npc, true, true),
    affinityInner: npc.affinityInner,
    affinityOuter: npc.affinityOuter,
    affinityNote: npc.affinityNote || '',
  };
}

export function isRichStatVars(vars: Record<string, JsonValue> | undefined): vars is Record<string, JsonValue> & MvuStatData {
  if (!vars || typeof vars !== 'object') return false;
  return Boolean('男主' in vars && '角色' in vars && '世界' in vars);
}

/**
 * 读取指定楼层（或最新派生状态）的柏宝书状态快照。
 */
export function readStatusSnapshot(floor?: number): StatusSnapshot {
  const ctx = getContext();
  const chat = ctx?.getCurrentChatId?.() ? ctx.chat ?? null : null;

  let mem: BaibaiMemory = memory;
  if (typeof floor === 'number' && floor >= 0 && chat && floor < chat.length) {
    const derived = deriveMemory(chat.slice(0, floor + 1));
    mem = {
      ...memory,
      state: derived.state,
      protagonist: derived.protagonist,
      items: derived.items,
      plans: derived.plans,
      scenes: derived.scenes,
      npcs: derived.npcs,
      vars: derived.vars,
    };
  }

  const time = mem.state.time || (typeof floor !== 'number' ? derivedMeta.latestStoryTime : '') || '';
  const location = mem.state.locationPath?.length
    ? mem.state.locationPath.join(' · ')
    : mem.state.location || '';

  const npcs = mem.npcs
    .map(n => mapNpc(n, mem))
    .sort((a, b) => {
      const pDiff = PRESENCE_RANK[a.presence] - PRESENCE_RANK[b.presence];
      if (pDiff !== 0) return pDiff;
      if (a.important !== b.important) return a.important ? -1 : 1;
      return a.name.localeCompare(b.name, 'zh-CN');
    });

  const presentNpcs = npcs.filter(n => n.presence === 'present');
  const carriedItems = mem.items.filter(i => i.carried !== false);
  const storedItems = mem.items.filter(i => i.carried === false);
  const activePlans = mem.plans
    .filter(p => p.status === 'open')
    .map(p => ({ id: p.id, text: p.content, kind: p.kind === 'plan' ? '计划' : '悬念' }));

  const rawFocus = mem.state.sceneFocus;
  const sceneFocus =
    typeof rawFocus === 'string'
      ? rawFocus
      : rawFocus && typeof rawFocus === 'object'
        ? [rawFocus.situation || rawFocus.currentFocus, rawFocus.tension, rawFocus.pendingBeat]
            .filter(Boolean)
            .join(' ｜ ')
        : '';

  const vars = mem.vars ?? {};
  const fullStat = isRichStatVars(vars) ? (vars as MvuStatData) : null;

  const hasProtagonist = Boolean(
    mem.protagonist.identity ||
      mem.protagonist.appearance ||
      mem.protagonist.outfit ||
      mem.protagonist.condition ||
      mem.protagonist.age,
  );
  const hasData = Boolean(
    fullStat ||
      time ||
      location ||
      sceneFocus ||
      hasProtagonist ||
      npcs.length ||
      mem.items.length ||
      activePlans.length ||
      Object.keys(vars).length,
  );

  return {
    hasData,
    fullStat,
    time,
    location,
    sceneFocus,
    protagonist: {
      name: ctx?.name1 || '主角',
      gender: mem.protagonist.gender || '',
      age: mem.protagonist.age || '',
      identity: mem.protagonist.identity || '',
      appearance: mem.protagonist.appearance || '',
      outfit: mem.protagonist.outfit || '',
      condition: mem.protagonist.condition || '',
    },
    npcs,
    presentNpcs,
    carriedItems,
    storedItems,
    activePlans,
    vars,
  };
}

/* ============ 完整 5 标签状态栏格式化工具 ============ */

export const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export const fmtText = (v: unknown, fallback = '未记录'): string =>
  v === undefined || v === null || v === '' ? fallback : String(v);

export const fmtNum = (v: unknown, unit = ''): string => (isNum(v) ? `${v}${unit}` : '缺失');

export const fmtBool = (val: unknown, tText: string, fText: string): string =>
  val === true ? tText : val === false ? fText : '未记录';

export function getDevLevel(v: unknown): string {
  if (!isNum(v)) return '未知';
  if (v >= 85) return 'Lv.5 彻底沦陷';
  if (v >= 65) return 'Lv.4 极度敏感';
  if (v >= 45) return 'Lv.3 觉醒快感';
  if (v >= 20) return 'Lv.2 初尝滋味';
  if (v >= 1) return 'Lv.1 微有反应';
  return 'Lv.0 未开发';
}

export function getStageLabel(key: string, v: unknown): string {
  if (!isNum(v)) return '数据缺失';
  const map: Record<string, string> = {
    爱意: v >= 81 ? '深爱托付' : v >= 56 ? '倾心依恋' : v >= 26 ? '好感萌动' : '礼貌戒备',
    顺从: v >= 81 ? '绝对服从' : v >= 56 ? '习惯听命' : v >= 26 ? '半推半就' : '坚持自我',
    淫乱: v >= 81 ? '肉欲沉沦' : v >= 56 ? '主动渴求' : v >= 26 ? '身体诚实' : '矜持克制',
    羞耻: v >= 75 ? '极度羞怯' : v >= 40 ? '嘴硬脸红' : '羞耻麻木',
    快感: v >= 85 ? '临界边缘！' : v >= 50 ? '浑身发烫' : v >= 15 ? '微微动情' : '平静',
    抗拒: v >= 70 ? '戒备抗拒' : v >= 35 ? '摇摆动摇' : '防线瓦解',
  };
  return map[key] || '';
}

export interface PersonalitySummary {
  badge: string;
  summary: string;
  tags: string[];
  empty: boolean;
}

export function buildPersonalitySummary(charData: MvuCharacter): PersonalitySummary {
  const mind = charData.心理数值;
  const slot = charData.即时槽;
  const base = charData.基础;
  const history = charData.涩情履历;

  const love = isNum(mind?.爱意) ? mind.爱意 : null;
  const obey = isNum(mind?.顺从) ? mind.顺从 : null;
  const lust = isNum(mind?.淫乱) ? mind.淫乱 : null;
  const shame = isNum(mind?.羞耻) ? mind.羞耻 : null;
  const pleasure = isNum(slot?.快感) ? slot.快感 : null;
  const resist = isNum(slot?.抗拒) ? slot.抗拒 : null;
  const contract = String(base?.魔纹或契约 || '');
  const kinkKeys =
    history?.已解锁性癖 && typeof history.已解锁性癖 === 'object'
      ? Object.keys(history.已解锁性癖).filter(Boolean)
      : [];
  const explicitNote = String(mind?.性格修正 || base?.性格修正 || '').trim();

  if (
    love === null &&
    obey === null &&
    lust === null &&
    shame === null &&
    pleasure === null &&
    resist === null &&
    !explicitNote
  ) {
    return {
      badge: '待观测',
      summary: '当前心理与即时数值尚未记录，待剧情推进并由柏宝书摘要后自动生成。',
      tags: [],
      empty: true,
    };
  }

  let badge = '矜持观望 · 渐生好感';
  let summary = '对主角仍保有基本矜持与个人分寸，言行间尚在观察试探，情绪随互动细节小幅波动。';

  if (/奴隶契约/.test(contract)) {
    badge = '契约绝对服从';
    summary = '受奴隶契约与深层驯化烙印约束，习惯以主角意志为先，即使心存羞怯也很少违逆命令。';
  } else if ((love ?? 0) >= 70 && (obey ?? 0) >= 65 && (lust ?? 0) >= 55) {
    badge = '倾心沉沦 · 主动献身';
    summary = '情感依恋与身体渴望高度交融，愿意主动迎合与献出自己，言行柔媚坦诚且少有防备。';
  } else if ((love ?? 0) >= 65 && (obey ?? 0) >= 55) {
    badge = '温顺依恋 · 信任托付';
    summary = '对主角怀有深厚信任与柔情，面对亲近和要求时倾向温顺配合，把顺从视为亲密回应。';
  } else if ((lust ?? 0) >= 60 && (shame ?? 100) < 40) {
    badge = '纵欲脱敏 · 食髓知味';
    summary = '羞耻约束显著淡化而肉欲敏感度高涨，更容易被感官刺激牵动，言行变得直白大胆。';
  } else if ((obey ?? 0) >= 55 && (love ?? 100) < 40 && (shame ?? 0) >= 60) {
    badge = '羞耻屈从 · 隐忍听命';
    summary = '内心并未真正倾心且羞耻感强烈，但因处境或顺从习惯仍会压抑抗拒、低头配合指令。';
  } else if ((resist ?? 100) < 35 && (pleasure ?? 0) >= 45 && (love ?? 100) < 35) {
    badge = '心防疏离 · 身体失守';
    summary = '情感上仍保持礼貌戒备、算不上动心顺从，但抗拒防线已被当前强烈快感冲垮，身体先于理智陷入被动顺受。';
  } else if ((resist ?? 100) < 35 && (shame ?? 100) < 35) {
    badge = '防线瓦解 · 麻木顺受';
    summary = '羞耻门槛与理智防线均已处于低位，面对挑逗或支配不再激烈抵触，呈惯性顺受姿态。';
  } else if (((resist ?? 100) >= 35 && (resist ?? 100) < 70) || ((obey ?? 0) >= 26 && (obey ?? 0) < 56)) {
    badge = '羞怯动摇 · 半推半就';
    summary = '嘴上或姿态仍有顾虑挣扎，但在亲近与试探下防线逐步松动，呈现出明显动摇的反应。';
  } else if ((resist ?? 0) >= 70 && (love ?? 100) < 35) {
    badge = '理智清醒 · 礼貌戒备';
    summary = '理智防线稳固且情感距离较远，言行克制守礼，对越界试探会第一时间拉开距离。';
  }

  if (explicitNote) summary = explicitNote;

  const tags: string[] = [];
  if (love !== null) tags.push(love >= 60 ? '情感偏依恋' : love < 25 ? '情感尚戒备' : '情感萌芽中');
  if (obey !== null) tags.push(obey >= 60 ? '配合度高' : obey < 25 ? '主见较强' : '态度摇摆');
  if (shame !== null) tags.push(shame >= 70 ? '极易羞怯' : shame < 35 ? '羞耻感钝化' : '嘴硬易脸红');
  if (lust !== null && lust >= 50) tags.push('情欲敏感');
  else if (pleasure !== null && pleasure >= 45) tags.push('即时快感主导');
  if (resist !== null && resist <= 15) tags.push('当下无力拒抗');
  if (kinkKeys.length > 0) tags.push(`癖好:${kinkKeys[0]}`);

  return { badge, summary, tags: tags.slice(0, 4), empty: false };
}
