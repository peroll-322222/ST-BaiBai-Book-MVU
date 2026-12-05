<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import Icon from '@/components/Icon.vue';
import {
  affinityLabel,
  affinityPercent,
  buildPersonalitySummary,
  fmtBool,
  fmtNum,
  fmtText,
  getDevLevel,
  getStageLabel,
  isNum,
  type StatusNpcView,
  type StatusSnapshot,
} from '@/mvu/bridge';
import type { JsonValue } from '@/memory/types';
import type { MvuCharacter } from '@/mvu/types';

const props = withDefaults(
  defineProps<{
    snapshot: StatusSnapshot;
    compact?: boolean;
  }>(),
  { compact: false },
);

const compactExpanded = ref(false);

/* ============ 完整 5 标签模式（当 memory.vars 启用了完整状态栏模板） ============ */
type RichTabKey = 'overview' | 'persona' | 'develop' | 'protagonist' | 'npc';
const richTab = ref<RichTabKey>('overview');
const activeRichChar = ref<string>('');
const fluidManualOpen = ref<boolean | null>(null);

const full = computed(() => props.snapshot.fullStat);
const cfg = computed(() => full.value?.配置 ?? {});
const world = computed(() => full.value?.世界 ?? {});
const mc = computed(() => full.value?.男主 ?? {});
const roles = computed<Record<string, MvuCharacter>>(() => {
  const r = full.value?.角色;
  return r && typeof r === 'object' ? r : {};
});
const richNpcs = computed(() => {
  const n = full.value?.重要角色;
  if (!n || typeof n !== 'object') return [];
  return Object.entries(n).filter(([name, info]) => Boolean(name && info && typeof info === 'object'));
});

const sortedRichCharNames = computed(() => {
  const names = Object.keys(roles.value);
  const presentMap = world.value.在场角色 ?? {};
  return [...names].sort((a, b) => (presentMap[b] === true ? 1 : 0) - (presentMap[a] === true ? 1 : 0));
});

watch(
  sortedRichCharNames,
  names => {
    if (!names.length) {
      activeRichChar.value = '';
      return;
    }
    if (!activeRichChar.value || !roles.value[activeRichChar.value]) {
      activeRichChar.value = names[0];
    }
  },
  { immediate: true },
);

const currentRichChar = computed<MvuCharacter>(() => roles.value[activeRichChar.value] ?? {});
const base = computed(() => currentRichChar.value.基础 ?? {});
const bwh = computed(() => currentRichChar.value.体型三围 ?? {});
const mind = computed(() => currentRichChar.value.心理数值 ?? {});
const slot = computed(() => currentRichChar.value.即时槽 ?? {});
const persona = computed(() => currentRichChar.value.性格基调 ?? {});
const surf = computed(() => currentRichChar.value.体表状态 ?? {});
const phys = computed(() => currentRichChar.value.生理状态 ?? {});
const milk = computed(() => currentRichChar.value.泌乳状态 ?? {});
const semen = computed(() => currentRichChar.value.精液追踪 ?? {});
const dev = computed(() => currentRichChar.value.部位开发 ?? {});
const exp = computed(() => currentRichChar.value.涩情履历 ?? {});
const mods = computed(() => currentRichChar.value.深层改造 ?? {});

const mindSummary = computed(() => buildPersonalitySummary(currentRichChar.value));

const clamp100 = (v: unknown): number | null =>
  isNum(v) ? Math.max(0, Math.min(100, Math.round(v))) : null;

const mindBars = computed(() => [
  { label: '爱意', val: clamp100(mind.value.爱意), color: 'var(--mvu-love)', stage: getStageLabel('爱意', clamp100(mind.value.爱意)) },
  { label: '顺从', val: clamp100(mind.value.顺从), color: 'var(--mvu-obey)', stage: getStageLabel('顺从', clamp100(mind.value.顺从)) },
  { label: '淫乱', val: clamp100(mind.value.淫乱), color: 'var(--mvu-lust)', stage: getStageLabel('淫乱', clamp100(mind.value.淫乱)) },
  { label: '羞耻', val: clamp100(mind.value.羞耻), color: 'var(--mvu-shame)', stage: getStageLabel('羞耻', clamp100(mind.value.羞耻)) },
  { label: '即时快感', val: clamp100(slot.value.快感), color: '#fb7185', stage: getStageLabel('快感', clamp100(slot.value.快感)) },
  { label: '理智抗拒', val: clamp100(slot.value.抗拒), color: '#94a3b8', stage: getStageLabel('抗拒', clamp100(slot.value.抗拒)) },
]);

const bodyRows = computed(() => {
  const rows: [string, string][] = [
    ['当前着装', fmtText(surf.value.着装)],
    ['体表痕迹', fmtText(surf.value.体表痕迹)],
    ['分泌残留', fmtText(surf.value.残留分泌)],
    ['异常状态', fmtText(phys.value.异常状态)],
    ['魔纹/契约', fmtText(base.value.魔纹或契约)],
  ];
  if (cfg.value.启用生理妊娠 !== false) {
    rows.push(['生理/妊娠', `${fmtText(phys.value.生理周期)} ｜ ${fmtText(phys.value.妊娠状态)}`]);
  }
  return rows;
});

const milkVal = computed(() => clamp100(milk.value.乳汁存量));
const mcStamina = computed(() => clamp100(mc.value.体力));
const mcMp = computed(() => clamp100(mc.value.魔力));
const mcArousal = computed(() => clamp100(mc.value.兴奋度));
const devEntries = computed(() =>
  Object.entries(dev.value).map(([part, val]) => ({ part, val: clamp100(val) })),
);

const milkBadge = computed(() => {
  const m = milk.value;
  if (typeof m.是否泌乳 !== 'boolean') return { text: '未记录', cls: 'warn' };
  if (!m.是否泌乳) return { text: '未泌乳', cls: 'warn' };
  return { text: milkVal.value !== null && milkVal.value >= 75 ? '胀奶待吸' : '泌乳中', cls: '' };
});

const milkStage = computed(() => {
  const m = milk.value;
  if (m.是否泌乳 === false) return '未激活';
  if (milkVal.value === null) return '缺失';
  if (milkVal.value >= 80) return '胀满溢乳';
  if (milkVal.value >= 40) return '充盈可挤';
  return '少量分泌';
});

const cavityList = computed(() => {
  const parts = semen.value.部位残留 ?? {};
  const caps = semen.value.容量上限 ?? {};
  return [
    { label: '口腔与咽喉', val: parts.口腔与咽喉ml, max: isNum(caps.口腔上限ml) && caps.口腔上限ml > 0 ? caps.口腔上限ml : 80 },
    { label: '花穴与子宫', val: parts.花穴与子宫ml, max: isNum(caps.花穴上限ml) && caps.花穴上限ml > 0 ? caps.花穴上限ml : 200 },
    { label: '后庭与肠道', val: parts.后庭与肠道ml, max: isNum(caps.后庭上限ml) && caps.后庭上限ml > 0 ? caps.后庭上限ml : 150 },
  ].map(item => {
    const vOk = isNum(item.val);
    const mOk = isNum(item.max) && item.max > 0;
    const over = vOk && mOk && (item.val as number) > (item.max as number);
    const pct = vOk && mOk ? Math.min(100, Math.round(((item.val as number) / (item.max as number)) * 100)) : 0;
    const tag = !vOk
      ? '缺失'
      : !mOk
        ? '上限缺失'
        : over
          ? `突破 +${(item.val as number) - (item.max as number)}ml!`
          : item.val === 0
            ? '已排空'
            : `${pct}%`;
    return { ...item, vOk, mOk, over, pct, tag };
  });
});

const totalSemenRemain = computed(() =>
  cavityList.value.reduce((acc, item) => acc + (isNum(item.val) ? item.val : 0), 0),
);
const anyValidSemen = computed(() => cavityList.value.some(item => item.vOk));
const hasSemenOverflow = computed(() => cavityList.value.some(item => item.over));
const fluidExpanded = computed(() =>
  fluidManualOpen.value !== null ? fluidManualOpen.value : hasSemenOverflow.value,
);

const virginPills = computed(() =>
  [
    { label: '初吻', val: exp.value.初吻状态, tText: '尚在', fText: '已失', partner: exp.value.初吻对象 },
    { label: '处女', val: exp.value.处女状态, tText: '完璧', fText: '已破', partner: exp.value.破处对象 },
    { label: '后庭处女', val: exp.value.后庭处女状态, tText: '未开', fText: '已开', partner: exp.value.后庭初夜对象 },
  ].map(p => ({
    ...p,
    cls: p.val === true ? 'intact' : p.val === false ? 'lost' : '',
    who: p.val === false && p.partner && p.partner !== '暂无' ? `（${p.partner}）` : '',
  })),
);

const expCounters = computed(() => {
  const e = exp.value;
  const sexCnt = isNum(e.性交次数) ? e.性交次数 : e.阴道内射次数;
  const analCnt = isNum(e.后庭次数) ? e.后庭次数 : e.后庭内射次数;
  const creampieCnt = isNum(e.内射次数)
    ? e.内射次数
    : isNum(e.阴道内射次数) || isNum(e.后庭内射次数)
      ? Number(e.阴道内射次数 || 0) + Number(e.后庭内射次数 || 0)
      : undefined;
  return [
    ['性交', sexCnt],
    ['高潮', e.高潮次数],
    ['口交', e.口交次数],
    ['后庭', analCnt],
    ['内射', creampieCnt],
  ] as const;
});

const constitutions = computed(() =>
  exp.value.已解锁体质 && typeof exp.value.已解锁体质 === 'object'
    ? Object.entries(exp.value.已解锁体质).slice(0, 3)
    : [],
);
const kinks = computed(() =>
  exp.value.已解锁性癖 && typeof exp.value.已解锁性癖 === 'object'
    ? Object.entries(exp.value.已解锁性癖).slice(0, 3)
    : [],
);
const richItemsList = computed(() => {
  const merged = new Map<string, { 数量?: number; 说明?: string }>();
  for (const item of props.snapshot.carriedItems) {
    merged.set(item.name, { 数量: item.qty ?? 1, 说明: item.desc || '随身携带' });
  }
  if (mc.value.物品栏 && typeof mc.value.物品栏 === 'object') {
    for (const [name, info] of Object.entries(mc.value.物品栏)) {
      if (name && name !== '$meta') merged.set(name, info);
    }
  }
  return [...merged.entries()];
});

const pVal = (v: unknown) =>
  v === undefined || v === null || v === '' || v === '待建档' ? '待建档（下一轮摘要将自动补建）' : String(v);

const pctOf = (v: unknown) => (isNum(v) ? `${Math.max(0, Math.min(100, v))}%` : '0%');

/* ============ 基础模式（未启用完整模板时展示柏宝书原生记忆） ============ */
type BasicTabKey = 'npcs' | 'protagonist' | 'items' | 'vars';
const basicTab = ref<BasicTabKey>('npcs');
const activeNpcId = ref<string>('');

watch(
  () => props.snapshot.npcs,
  list => {
    if (!list.length) {
      activeNpcId.value = '';
      return;
    }
    if (!activeNpcId.value || !list.some(n => n.id === activeNpcId.value)) {
      activeNpcId.value = list[0].id;
    }
  },
  { immediate: true },
);

const currentNpc = computed<StatusNpcView | null>(
  () => props.snapshot.npcs.find(n => n.id === activeNpcId.value) ?? props.snapshot.npcs[0] ?? null,
);
const varEntries = computed(() => Object.entries(props.snapshot.vars || {}));

function isPlainObject(v: JsonValue): v is Record<string, JsonValue> {
  return Boolean(v && typeof v === 'object' && !Array.isArray(v));
}
function isPercentNum(v: JsonValue): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100;
}
function fmtVarVal(v: JsonValue): string {
  if (v === null || v === undefined) return '无';
  if (typeof v === 'boolean') return v ? '是' : '否';
  if (typeof v === 'number' || typeof v === 'string') return String(v);
  return JSON.stringify(v);
}
function presenceText(p: StatusNpcView['presence']): string {
  if (p === 'present') return '在场';
  if (p === 'nearby') return '附近';
  return '离场';
}
</script>

<template>
  <div class="mvu-hud" :class="{ 'is-compact': compact }">
    <div v-if="!snapshot.hasData" class="mvu-empty">
      当前聊天尚无柏宝书记忆数据（生成几轮后由柏宝书副 API 自动摘要，或前往「摘要」页手动总结）。
    </div>

    <!-- ===== A. 完整 5 标签模式（由柏宝书 vars 引擎维护） ===== -->
    <template v-else-if="full">
      <div v-if="compact" class="mvu-compact-bar" @click="compactExpanded = !compactExpanded">
        <div class="mvu-compact-meta">
          <span class="mvu-pill fantasy">{{ fmtText(world.当前篇章) }}</span>
          <span class="mvu-pill">{{ fmtText(world.时间 || snapshot.time) }}</span>
          <span class="mvu-pill">{{ fmtText(world.地点 || snapshot.location) }}</span>
          <span class="mvu-pill fantasy">{{ fmtNum(world.金币, ' G') }}</span>
        </div>
        <div class="mvu-compact-right">
          <span class="mvu-mini-chip">精力 <strong>{{ mcStamina !== null ? mcStamina : '--' }}%</strong></span>
          <span class="mvu-mini-chip">魔力 <strong>{{ mcMp !== null ? mcMp : '--' }}%</strong></span>
          <button type="button" class="mvu-expand-btn">
            <span>{{ compactExpanded ? '收起状态' : '展开状态' }}</span>
            <Icon name="chevron" :size="13" :style="{ transform: compactExpanded ? 'rotate(180deg)' : 'none' }" />
          </button>
        </div>
      </div>

      <div v-if="!compact || compactExpanded" class="mvu-body">
        <div v-if="!compact" class="mvu-topbar">
          <div class="mvu-top-meta">
            <span class="mvu-pill fantasy">{{ fmtText(world.当前篇章) }}</span>
            <span class="mvu-pill">{{ fmtText(world.时间 || snapshot.time) }}</span>
            <span class="mvu-pill">{{ fmtText(world.地点 || snapshot.location) }}</span>
            <span class="mvu-pill fantasy">{{ fmtNum(world.金币, ' G') }}</span>
          </div>
          <div class="mvu-top-actions">
            <div class="mvu-mini-stat">
              <span>精力</span>
              <div class="mvu-mini-bar"><span :style="{ width: pctOf(mcStamina), background: 'var(--mvu-stamina)' }" /></div>
              <strong>{{ mcStamina !== null ? mcStamina : '--' }}</strong>
            </div>
            <div class="mvu-mini-stat">
              <span>魔力</span>
              <div class="mvu-mini-bar"><span :style="{ width: pctOf(mcMp), background: 'var(--mvu-fantasy)' }" /></div>
              <strong>{{ mcMp !== null ? mcMp : '--' }}</strong>
            </div>
          </div>
        </div>

        <div class="mvu-mc-strip">
          <div class="mvu-mc-left">
            <strong>{{ fmtText(mc.姓名 || snapshot.protagonist.name) }}</strong>
            <span v-if="mc.年龄阶段" class="mvu-badge fantasy">{{ mc.年龄阶段 }}</span>
            <span class="mvu-muted">{{ fmtText(mc.状态 || snapshot.protagonist.condition) }}</span>
          </div>
          <div class="mvu-mc-right">
            <span>精力 <strong style="color: var(--mvu-stamina)">{{ mcStamina !== null ? `${mcStamina}%` : '--' }}</strong></span>
            <span>魔力 <strong style="color: var(--mvu-fantasy)">{{ mcMp !== null ? `${mcMp}%` : '--' }}</strong></span>
            <span>兴奋 <strong style="color: var(--mvu-lust)">{{ mcArousal !== null ? `${mcArousal}%` : '--' }}</strong></span>
          </div>
        </div>

        <div class="mvu-nav-row">
          <div class="mvu-tabs">
            <button type="button" class="mvu-tab" :class="{ active: richTab === 'overview' }" @click="richTab = 'overview'">角色概览</button>
            <button type="button" class="mvu-tab" :class="{ active: richTab === 'persona' }" @click="richTab = 'persona'">性格基调</button>
            <button type="button" class="mvu-tab" :class="{ active: richTab === 'develop' }" @click="richTab = 'develop'">开发 & 履历</button>
            <button type="button" class="mvu-tab" :class="{ active: richTab === 'protagonist' }" @click="richTab = 'protagonist'">主角 & 小队</button>
            <button type="button" class="mvu-tab" :class="{ active: richTab === 'npc' }" @click="richTab = 'npc'">次要角色</button>
          </div>

          <div v-if="sortedRichCharNames.length && richTab !== 'protagonist' && richTab !== 'npc'" class="mvu-char-selector">
            <template v-if="sortedRichCharNames.length <= 4">
              <button
                v-for="name in sortedRichCharNames"
                :key="name"
                type="button"
                class="mvu-char-chip"
                :class="{ active: name === activeRichChar }"
                @click="activeRichChar = name"
              >
                <span v-if="world.在场角色?.[name] === true" class="mvu-dot-present" title="当前在场" />
                {{ name }}
              </button>
            </template>
            <template v-else>
              <select v-model="activeRichChar" class="mvu-char-select" aria-label="切换查看角色">
                <option v-for="name in sortedRichCharNames" :key="name" :value="name">
                  {{ world.在场角色?.[name] === true ? `● ${name}（在场）` : name }}
                </option>
              </select>
              <span class="mvu-count-pill">{{ sortedRichCharNames.length }}人</span>
            </template>
          </div>
        </div>

        <!-- 1. 角色概览 -->
        <div v-if="richTab === 'overview'">
          <div v-if="!sortedRichCharNames.length" class="mvu-empty">
            状态栏模板已就绪，等待柏宝书副 API 在下次摘要时自动建档登场角色（可前往「摘要」页对已有楼层点重新摘要）。
          </div>
          <div v-else class="mvu-grid-2">
            <div class="mvu-box full">
              <div class="mvu-char-header">
                <div>
                  <h3 class="mvu-char-title">
                    <span>{{ activeRichChar }}</span>
                    <span class="mvu-badge">{{ fmtText(base.关系阶段) }}</span>
                    <span class="mvu-badge fantasy">{{ fmtText(base.种族) }} · 魔力 {{ fmtNum(base.魔力, '%') }}</span>
                  </h3>
                  <div class="mvu-char-sub">{{ fmtText(base.身份) }} · {{ fmtText(bwh.体型特征) }}</div>
                  <div v-if="cfg.启用初体验记录 !== false" class="mvu-virgin-pills">
                    <span v-for="p in virginPills" :key="p.label" class="mvu-vpill" :class="p.cls">
                      {{ p.label }}：{{ fmtBool(p.val, p.tText, p.fText) }}{{ p.who }}
                    </span>
                  </div>
                </div>
                <div v-if="cfg.启用三围变化 !== false" class="mvu-bwh">
                  <div class="mvu-bwh-cup">{{ bwh.罩杯 ? `${bwh.罩杯} Cup` : '--' }}</div>
                  <div class="mvu-bwh-nums">
                    <span>身</span><strong>{{ fmtNum(bwh.身高, 'cm') }}</strong>
                    <span>B</span><strong>{{ fmtNum(bwh.胸围) }}</strong>
                    <span>W</span><strong>{{ fmtNum(bwh.腰围) }}</strong>
                    <span>H</span><strong>{{ fmtNum(bwh.臀围) }}</strong>
                  </div>
                </div>
              </div>
              <div class="mvu-thought">{{ fmtText(base.内心念头, '……') }}</div>
            </div>

            <div class="mvu-box">
              <div class="mvu-box-title">心理防线与即时兴奋</div>
              <div class="mvu-bar-grid-2">
                <div v-for="bar in mindBars" :key="bar.label" class="mvu-bar-row">
                  <div class="mvu-bar-head">
                    <span class="mvu-bar-label">
                      {{ bar.label }}
                      <span v-if="bar.stage" class="mvu-bar-stage">({{ bar.stage }})</span>
                    </span>
                    <span class="mvu-bar-val" :style="{ color: isNum(bar.val) ? bar.color : 'var(--bbs-text-muted)' }">
                      {{ isNum(bar.val) ? `${bar.val}%` : '缺失' }}
                    </span>
                  </div>
                  <div class="mvu-bar-track">
                    <div class="mvu-bar-fill" :style="{ width: pctOf(bar.val), background: bar.color }" />
                  </div>
                </div>
              </div>
              <div class="mvu-mind-summary">
                <div class="mvu-mind-summary-head">
                  <span class="mvu-mind-title">性格修正总结</span>
                  <span class="mvu-mind-badge">{{ mindSummary.badge }}</span>
                </div>
                <div class="mvu-mind-text" :class="{ muted: mindSummary.empty }">{{ mindSummary.summary }}</div>
                <div v-if="mindSummary.tags.length" class="mvu-mind-tags">
                  <span v-for="tag in mindSummary.tags" :key="tag" class="mvu-mind-tag">{{ tag }}</span>
                </div>
              </div>
            </div>

            <div class="mvu-box">
              <div class="mvu-box-title">实时体表与生理状态</div>
              <div class="mvu-kv-list">
                <div v-for="[k, v] in bodyRows" :key="k" class="mvu-kv-row">
                  <span class="mvu-kv-k">{{ k }}</span>
                  <span class="mvu-kv-v">{{ v }}</span>
                </div>
              </div>
            </div>

            <div v-if="cfg.启用泌乳追踪 !== false || cfg.启用精液残留追踪 !== false" class="mvu-box full">
              <div class="mvu-fluid-summary">
                <div class="mvu-fluid-items">
                  <span v-if="cfg.启用泌乳追踪 !== false">
                    泌乳：<strong>{{ milkBadge.text }}</strong> ({{ fmtNum(milkVal, '%') }})
                  </span>
                  <span v-if="cfg.启用精液残留追踪 !== false">
                    精液残留：<strong>{{ totalSemenRemain }} ml</strong> · 吸收 {{ fmtNum(semen.累计吸收ml, ' ml') }}
                  </span>
                </div>
                <button type="button" class="mvu-fluid-btn" @click="fluidManualOpen = !fluidExpanded">
                  {{ fluidExpanded ? '收起详情' : '展开详情' }}
                </button>
              </div>
              <div v-if="fluidExpanded" class="mvu-grid-2" style="margin-top: 8px">
                <div v-if="cfg.启用泌乳追踪 !== false" class="mvu-box inset">
                  <div class="mvu-box-title">
                    <span>泌乳与乳汁存量</span>
                    <span class="mvu-badge" :class="milkBadge.cls">{{ milkBadge.text }}</span>
                  </div>
                  <div class="mvu-bar-row" style="margin-bottom: 6px">
                    <div class="mvu-bar-head">
                      <span class="mvu-bar-label">体内乳汁存量 <span class="mvu-bar-stage">({{ milkStage }})</span></span>
                      <span class="mvu-bar-val">{{ milkVal !== null ? `${milkVal}%` : '缺失' }}</span>
                    </div>
                    <div class="mvu-bar-track">
                      <div class="mvu-bar-fill" :style="{ width: pctOf(milkVal), background: '#eab308' }" />
                    </div>
                  </div>
                  <div class="mvu-kv-list">
                    <div class="mvu-kv-row">
                      <span class="mvu-kv-k">泌乳体质</span>
                      <span class="mvu-kv-v">{{ milk.是否泌乳 === true ? '已激活' : milk.是否泌乳 === false ? '未开启' : '未记录' }}</span>
                    </div>
                    <div class="mvu-kv-row">
                      <span class="mvu-kv-k">状态描述</span>
                      <span class="mvu-kv-v">{{ fmtText(milk.泌乳说明) }}</span>
                    </div>
                  </div>
                </div>

                <div v-if="cfg.启用精液残留追踪 !== false" class="mvu-box inset">
                  <div class="mvu-box-title">
                    <span>精液残留与吸收</span>
                    <span class="mvu-badge" :class="!anyValidSemen ? 'warn' : hasSemenOverflow ? 'overflow' : ''">
                      {{
                        !anyValidSemen
                          ? '缺失'
                          : hasSemenOverflow
                            ? `总残留 ${totalSemenRemain} ml · 突破上限！`
                            : `总残留 ${totalSemenRemain} ml · 吸收 ${fmtNum(semen.累计吸收ml, ' ml')}`
                      }}
                    </span>
                  </div>
                  <div class="mvu-bar-list" style="margin-bottom: 6px">
                    <div v-for="c in cavityList" :key="c.label" class="mvu-bar-row">
                      <div class="mvu-bar-head">
                        <span class="mvu-bar-label">
                          {{ c.label }}
                          <span class="mvu-bar-stage" :style="c.over ? 'color:#ef4444;font-weight:600' : ''">({{ c.tag }})</span>
                        </span>
                        <span class="mvu-bar-val">{{ fmtNum(c.val) }} / {{ fmtNum(c.max, ' ml') }}</span>
                      </div>
                      <div class="mvu-bar-track">
                        <div
                          class="mvu-bar-fill"
                          :style="{
                            width: `${c.pct}%`,
                            background: c.over ? 'linear-gradient(90deg,#fb7185,#ef4444)' : 'linear-gradient(90deg,#f9a8d4,#fb7185)',
                          }"
                        />
                      </div>
                    </div>
                  </div>
                  <div class="mvu-kv-list">
                    <div class="mvu-kv-row">
                      <span class="mvu-kv-k">突破上限状态</span>
                      <span class="mvu-kv-v" :style="hasSemenOverflow ? 'color:#ef4444;font-weight:600' : ''">{{ fmtText(semen.突破上限状态) }}</span>
                    </div>
                    <div class="mvu-kv-row">
                      <span class="mvu-kv-k">累计吸收</span>
                      <span class="mvu-kv-v">{{ fmtNum(semen.累计吸收ml, ' ml') }}</span>
                    </div>
                    <div class="mvu-kv-row">
                      <span class="mvu-kv-k">分布情况</span>
                      <span class="mvu-kv-v">{{ fmtText(semen.分布状态) }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 2. 性格基调 -->
        <div v-else-if="richTab === 'persona'" class="mvu-grid-2">
          <div class="mvu-box full">
            <div class="mvu-box-title">
              <span>{{ activeRichChar || '未建档' }} · 性格基调与核心人设锚点</span>
              <span class="mvu-badge fantasy">除重大刺激外基本不变</span>
            </div>
            <div class="mvu-persona-callout">
              <strong style="color: var(--mvu-love); margin-right: 6px">基础性格</strong>{{ pVal(persona.基础性格) }}
            </div>
            <div class="mvu-kv-list">
              <div class="mvu-kv-row"><span class="mvu-kv-k">行为风格</span><span class="mvu-kv-v">{{ pVal(persona.行为风格) }}</span></div>
              <div class="mvu-kv-row"><span class="mvu-kv-k">言谈口癖</span><span class="mvu-kv-v">{{ pVal(persona.言谈口癖) }}</span></div>
            </div>
          </div>
          <div class="mvu-box">
            <div class="mvu-box-title">三观与核心认知</div>
            <div class="mvu-cog-list">
              <div class="mvu-cog-item"><div class="mvu-cog-label">对世界认知</div><div class="mvu-cog-val">{{ pVal(persona.对世界认知) }}</div></div>
              <div class="mvu-cog-item"><div class="mvu-cog-label">对性认知</div><div class="mvu-cog-val">{{ pVal(persona.对性认知) }}</div></div>
              <div class="mvu-cog-item"><div class="mvu-cog-label">对男主认知</div><div class="mvu-cog-val">{{ pVal(persona.对男主认知) }}</div></div>
            </div>
          </div>
          <div class="mvu-box">
            <div class="mvu-box-title">防线与弱点锚点</div>
            <div class="mvu-cog-list">
              <div class="mvu-cog-item"><div class="mvu-cog-label">底线与雷区</div><div class="mvu-cog-val">{{ pVal(persona.底线与雷区) }}</div></div>
              <div class="mvu-cog-item"><div class="mvu-cog-label">弱点与软肋</div><div class="mvu-cog-val">{{ pVal(persona.弱点与软肋) }}</div></div>
            </div>
          </div>
        </div>

        <!-- 3. 开发 & 履历 -->
        <div v-else-if="richTab === 'develop'" class="mvu-grid-2">
          <div class="mvu-box full">
            <div class="mvu-box-title">
              <span>身体部位开发度</span>
              <span class="mvu-muted" style="font-weight: 400">自动换算敏感等级</span>
            </div>
            <div class="mvu-dev-grid">
              <div v-for="item in devEntries" :key="item.part" class="mvu-bar-row">
                <div class="mvu-bar-head">
                  <span class="mvu-bar-label">{{ item.part }} <span class="mvu-lv-tag">{{ getDevLevel(item.val) }}</span></span>
                  <span class="mvu-bar-val" style="color: var(--mvu-lust)">{{ fmtNum(item.val, '%') }}</span>
                </div>
                <div class="mvu-bar-track">
                  <div class="mvu-bar-fill" :style="{ width: pctOf(item.val), background: 'linear-gradient(90deg,var(--mvu-obey),var(--mvu-lust))' }" />
                </div>
              </div>
            </div>
          </div>
          <div class="mvu-box full">
            <div class="mvu-box-title">涩情履历统计</div>
            <div class="mvu-counter-grid">
              <div v-for="[label, cnt] in expCounters" :key="label" class="mvu-counter-cell">
                <div class="mvu-counter-num">{{ isNum(cnt) ? cnt : '--' }}</div>
                <div class="mvu-counter-name">{{ label }}</div>
              </div>
            </div>
            <div v-if="cfg.启用初体验记录 !== false" class="mvu-kv-list" style="margin-top: 10px">
              <div class="mvu-kv-row">
                <span class="mvu-kv-k">初吻状态（{{ fmtBool(exp.初吻状态, '尚在', '已献出') }}）</span>
                <span class="mvu-kv-v">对象：{{ fmtText(exp.初吻对象, '暂无') }} ｜ {{ fmtText(exp.初吻 || exp.初吻详情) }}</span>
              </div>
              <div class="mvu-kv-row">
                <span class="mvu-kv-k">处女状态（{{ fmtBool(exp.处女状态, '处女', '非处') }}）</span>
                <span class="mvu-kv-v">对象：{{ fmtText(exp.破处对象, '暂无') }} ｜ {{ fmtText(exp.处女 || exp.破处详情) }}</span>
              </div>
              <div class="mvu-kv-row">
                <span class="mvu-kv-k">后庭处女状态（{{ fmtBool(exp.后庭处女状态, '未开发', '已开发') }}）</span>
                <span class="mvu-kv-v">对象：{{ fmtText(exp.后庭初夜对象, '暂无') }} ｜ {{ fmtText(exp.后庭初夜 || exp.后庭初夜详情) }}</span>
              </div>
            </div>
          </div>
          <div class="mvu-box">
            <div class="mvu-box-title"><span>特殊体质</span><span class="mvu-badge fantasy">{{ constitutions.length }}/3</span></div>
            <div class="mvu-trait-wrap">
              <span v-for="[name, desc] in constitutions" :key="name" class="mvu-trait-tag">{{ name }}：{{ desc }}</span>
              <span v-if="!constitutions.length" class="mvu-muted">尚未解锁特殊体质</span>
            </div>
          </div>
          <div class="mvu-box">
            <div class="mvu-box-title"><span>已解锁性癖</span><span class="mvu-badge">{{ kinks.length }}/3</span></div>
            <div class="mvu-trait-wrap">
              <span v-for="[name, desc] in kinks" :key="name" class="mvu-trait-tag pink">{{ name }}：{{ desc }}</span>
              <span v-if="!kinks.length" class="mvu-muted">尚未解锁专属性癖</span>
            </div>
          </div>
          <div class="mvu-box full">
            <div class="mvu-box-title"><span>深层器官调律改造</span><span class="mvu-muted" style="font-weight: 400">随柏宝书变量持久记忆</span></div>
            <div class="mvu-kv-list">
              <div class="mvu-kv-row"><span class="mvu-kv-k">乳房改造</span><span class="mvu-kv-v">{{ fmtText(mods.乳房改造, '未改造') }}</span></div>
              <div class="mvu-kv-row"><span class="mvu-kv-k">阴道改造</span><span class="mvu-kv-v">{{ fmtText(mods.阴道改造, '未改造') }}</span></div>
              <div class="mvu-kv-row"><span class="mvu-kv-k">子宫与宫口改造</span><span class="mvu-kv-v">{{ fmtText(mods.子宫与宫口改造, '未改造') }}</span></div>
              <div class="mvu-kv-row"><span class="mvu-kv-k">特殊机制</span><span class="mvu-kv-v">{{ fmtText(mods.特殊机制, '无') }}</span></div>
            </div>
          </div>
        </div>

        <!-- 4. 主角 & 小队 -->
        <div v-else-if="richTab === 'protagonist'" class="mvu-grid-2">
          <div class="mvu-box">
            <div class="mvu-box-title">{{ fmtText(mc.姓名 || snapshot.protagonist.name) }} · 主角规格与状态</div>
            <div class="mvu-bar-list" style="margin-bottom: 8px">
              <div class="mvu-bar-row">
                <div class="mvu-bar-head"><span class="mvu-bar-label">男主精力</span><span class="mvu-bar-val" style="color: var(--mvu-stamina)">{{ mcStamina !== null ? `${mcStamina}%` : '缺失' }}</span></div>
                <div class="mvu-bar-track"><div class="mvu-bar-fill" :style="{ width: pctOf(mcStamina), background: 'var(--mvu-stamina)' }" /></div>
              </div>
              <div class="mvu-bar-row">
                <div class="mvu-bar-head"><span class="mvu-bar-label">男主魔力</span><span class="mvu-bar-val" style="color: var(--mvu-fantasy)">{{ mcMp !== null ? `${mcMp}%` : '缺失' }}</span></div>
                <div class="mvu-bar-track"><div class="mvu-bar-fill" :style="{ width: pctOf(mcMp), background: 'var(--mvu-fantasy)' }" /></div>
              </div>
              <div class="mvu-bar-row">
                <div class="mvu-bar-head"><span class="mvu-bar-label">性兴奋度</span><span class="mvu-bar-val" style="color: var(--mvu-lust)">{{ mcArousal !== null ? `${mcArousal}%` : '缺失' }}</span></div>
                <div class="mvu-bar-track"><div class="mvu-bar-fill" :style="{ width: pctOf(mcArousal), background: 'var(--mvu-lust)' }" /></div>
              </div>
            </div>
            <div class="mvu-kv-list">
              <div class="mvu-kv-row"><span class="mvu-kv-k">年龄阶段</span><span class="mvu-kv-v">{{ fmtText(mc.年龄阶段 || snapshot.protagonist.age) }}</span></div>
              <div class="mvu-kv-row"><span class="mvu-kv-k">职业称号</span><span class="mvu-kv-v">{{ fmtText(mc.职业称号 || snapshot.protagonist.identity) }}</span></div>
              <div class="mvu-kv-row"><span class="mvu-kv-k">当前状态</span><span class="mvu-kv-v">{{ fmtText(mc.状态 || snapshot.protagonist.condition) }}</span></div>
              <div v-if="mc.身体规格" class="mvu-kv-row"><span class="mvu-kv-k">身体规格</span><span class="mvu-kv-v">{{ fmtNum(mc.身体规格.身高, 'cm') }} · {{ fmtNum(mc.身体规格.体重, 'kg') }} · {{ fmtText(mc.身体规格.体型特征) }}</span></div>
              <div v-if="mc.性器规格" class="mvu-kv-row"><span class="mvu-kv-k">性器规格</span><span class="mvu-kv-v">{{ fmtNum(mc.性器规格.长度cm, ' cm') }} ｜ {{ fmtText(mc.性器规格.粗度特征) }} ｜ 单次 {{ fmtNum(mc.性器规格.单次射精量ml, ' ml') }}</span></div>
              <div v-if="mc.性器规格" class="mvu-kv-row"><span class="mvu-kv-k">形态特质</span><span class="mvu-kv-v">{{ fmtText(mc.性器规格.形态与特质) }}</span></div>
              <div v-if="mc.特殊能力" class="mvu-kv-row"><span class="mvu-kv-k">血脉能力</span><span class="mvu-kv-v">{{ mc.特殊能力 }}</span></div>
            </div>
          </div>

          <div class="mvu-box">
            <div class="mvu-box-title">篇章与家族情报</div>
            <div class="mvu-kv-list">
              <div class="mvu-kv-row"><span class="mvu-kv-k">当前篇章</span><span class="mvu-kv-v">{{ fmtText(world.当前篇章) }}</span></div>
              <div class="mvu-kv-row"><span class="mvu-kv-k">家族声望</span><span class="mvu-kv-v">{{ fmtText(world.家族声望) }}</span></div>
              <div class="mvu-kv-row"><span class="mvu-kv-k">持有金币</span><span class="mvu-kv-v">{{ fmtNum(world.金币, ' G') }}</span></div>
              <div class="mvu-kv-row"><span class="mvu-kv-k">当前目标</span><span class="mvu-kv-v">{{ fmtText(world.当前目标) }}</span></div>
            </div>
          </div>

          <div class="mvu-box full">
            <div class="mvu-box-title">随身道具与小队物资</div>
            <div v-if="richItemsList.length" class="mvu-kv-list">
              <div v-for="[name, info] in richItemsList" :key="name" class="mvu-kv-row">
                <span class="mvu-kv-k">{{ name }} × {{ fmtNum(info?.数量) }}</span>
                <span class="mvu-kv-v">{{ fmtText(info?.说明, '') }}</span>
              </div>
            </div>
            <div v-else class="mvu-muted">背包暂时空空如也</div>
          </div>
        </div>

        <!-- 5. 次要角色 -->
        <div v-else-if="richTab === 'npc'" class="mvu-grid-2">
          <div v-if="!richNpcs.length" class="mvu-box full">
            <div class="mvu-muted">暂无记录的次要角色（委托人、势力头目及一次性露水情缘角色会自动归入此处，不占用主角色栏位）。</div>
          </div>
          <div v-for="[npcName, info] in richNpcs" :key="npcName" class="mvu-box">
            <div class="mvu-box-title"><span>{{ npcName }}</span><span class="mvu-badge">{{ fmtText(info.立场态度) }}</span></div>
            <div class="mvu-kv-list">
              <div class="mvu-kv-row"><span class="mvu-kv-k">身份势力</span><span class="mvu-kv-v">{{ fmtText(info.身份势力) }}</span></div>
              <div class="mvu-kv-row"><span class="mvu-kv-k">所在地点</span><span class="mvu-kv-v">{{ fmtText(info.所在地点) }}</span></div>
              <div class="mvu-kv-row"><span class="mvu-kv-k">当前状态</span><span class="mvu-kv-v">{{ fmtText(info.当前状态) }}</span></div>
              <div class="mvu-kv-row"><span class="mvu-kv-k">关键备注</span><span class="mvu-kv-v">{{ fmtText(info.关键备注) }}</span></div>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- ===== B. 基础记忆模式（尚未载入完整状态栏模板时） ===== -->
    <template v-else>
      <div v-if="compact" class="mvu-compact-bar" @click="compactExpanded = !compactExpanded">
        <div class="mvu-compact-meta">
          <span v-if="snapshot.time" class="mvu-pill">🕒 {{ snapshot.time }}</span>
          <span v-if="snapshot.location" class="mvu-pill fantasy">📍 {{ snapshot.location }}</span>
          <span v-if="snapshot.presentNpcs.length" class="mvu-pill">
            在场：{{ snapshot.presentNpcs.map(n => n.name).slice(0, 3).join('、') }}
          </span>
        </div>
        <div class="mvu-compact-right">
          <span class="mvu-mini-chip">物品 <strong>{{ snapshot.carriedItems.length }}</strong></span>
          <span class="mvu-mini-chip">角色 <strong>{{ snapshot.npcs.length }}</strong></span>
          <button type="button" class="mvu-expand-btn">
            <span>{{ compactExpanded ? '收起状态' : '展开状态' }}</span>
            <Icon name="chevron" :size="13" :style="{ transform: compactExpanded ? 'rotate(180deg)' : 'none' }" />
          </button>
        </div>
      </div>

      <div v-if="!compact || compactExpanded" class="mvu-body">
        <div v-if="!compact" class="mvu-topbar">
          <div class="mvu-top-meta">
            <span v-if="snapshot.time" class="mvu-pill">🕒 {{ snapshot.time }}</span>
            <span v-if="snapshot.location" class="mvu-pill fantasy">📍 {{ snapshot.location }}</span>
            <span v-if="snapshot.sceneFocus" class="mvu-pill">{{ snapshot.sceneFocus }}</span>
          </div>
          <div class="mvu-top-actions">
            <span class="mvu-mini-chip">在场 <strong>{{ snapshot.presentNpcs.length }}</strong></span>
            <span class="mvu-mini-chip">随身物品 <strong>{{ snapshot.carriedItems.length }}</strong></span>
          </div>
        </div>

        <div class="mvu-mc-strip">
          <div class="mvu-mc-left">
            <strong>{{ snapshot.protagonist.name }}</strong>
            <span v-if="snapshot.protagonist.age" class="mvu-badge fantasy">{{ snapshot.protagonist.age }}</span>
            <span v-if="snapshot.protagonist.identity" class="mvu-muted">{{ snapshot.protagonist.identity }}</span>
          </div>
          <div class="mvu-mc-right">
            <span v-if="snapshot.protagonist.condition" class="mvu-badge warn">{{ snapshot.protagonist.condition }}</span>
            <span v-if="snapshot.protagonist.outfit" class="mvu-muted">{{ snapshot.protagonist.outfit }}</span>
          </div>
        </div>

        <div class="mvu-nav-row">
          <div class="mvu-tabs">
            <button type="button" class="mvu-tab" :class="{ active: basicTab === 'npcs' }" @click="basicTab = 'npcs'">在场与角色</button>
            <button type="button" class="mvu-tab" :class="{ active: basicTab === 'protagonist' }" @click="basicTab = 'protagonist'">主角与局势</button>
            <button type="button" class="mvu-tab" :class="{ active: basicTab === 'items' }" @click="basicTab = 'items'">物品与物资</button>
            <button type="button" class="mvu-tab" :class="{ active: basicTab === 'vars' }" @click="basicTab = 'vars'">自定义变量</button>
          </div>
          <div v-if="basicTab === 'npcs' && snapshot.npcs.length" class="mvu-char-selector">
            <button
              v-for="npc in snapshot.npcs"
              :key="npc.id"
              type="button"
              class="mvu-char-chip"
              :class="{ active: npc.id === currentNpc?.id }"
              @click="activeNpcId = npc.id"
            >
              <span v-if="npc.presence === 'present'" class="mvu-dot-present" />
              <span v-else-if="npc.presence === 'nearby'" class="mvu-dot-nearby" />
              {{ npc.name }}
            </button>
          </div>
        </div>

        <div v-if="basicTab === 'npcs'">
          <div v-if="!currentNpc" class="mvu-empty">暂未记录角色档案。</div>
          <div v-else class="mvu-grid-2">
            <div class="mvu-box full">
              <div class="mvu-char-header">
                <div>
                  <h3 class="mvu-char-title">
                    <span>{{ currentNpc.name }}</span>
                    <span class="mvu-badge">{{ currentNpc.relation || '关系待定' }}</span>
                    <span class="mvu-badge fantasy">{{ presenceText(currentNpc.presence) }}</span>
                    <span v-if="currentNpc.important" class="mvu-badge warn">主要角色</span>
                  </h3>
                  <div class="mvu-char-sub">{{ [currentNpc.gender, currentNpc.age, currentNpc.title].filter(Boolean).join(' · ') }}</div>
                </div>
                <div v-if="currentNpc.location" class="mvu-pill">📍 {{ currentNpc.location }}</div>
              </div>
              <div v-if="currentNpc.personality" class="mvu-thought">性格：{{ currentNpc.personality }}</div>
            </div>
            <div class="mvu-box">
              <div class="mvu-box-title">好感与态度</div>
              <div class="mvu-bar-list">
                <div class="mvu-bar-row">
                  <div class="mvu-bar-head">
                    <span class="mvu-bar-label">内心好感 <span class="mvu-bar-stage">({{ affinityLabel(currentNpc.affinityInner) }})</span></span>
                    <span class="mvu-bar-val">{{ currentNpc.affinityInner ?? '--' }}</span>
                  </div>
                  <div class="mvu-bar-track"><div class="mvu-bar-fill" :style="{ width: `${affinityPercent(currentNpc.affinityInner) ?? 0}%`, background: 'var(--mvu-love)' }" /></div>
                </div>
                <div class="mvu-bar-row">
                  <div class="mvu-bar-head">
                    <span class="mvu-bar-label">外在态度 <span class="mvu-bar-stage">({{ affinityLabel(currentNpc.affinityOuter) }})</span></span>
                    <span class="mvu-bar-val">{{ currentNpc.affinityOuter ?? '--' }}</span>
                  </div>
                  <div class="mvu-bar-track"><div class="mvu-bar-fill" :style="{ width: `${affinityPercent(currentNpc.affinityOuter) ?? 0}%`, background: 'var(--mvu-obey)' }" /></div>
                </div>
              </div>
            </div>
            <div class="mvu-box">
              <div class="mvu-box-title">即时状态与档案</div>
              <div class="mvu-kv-list">
                <div class="mvu-kv-row"><span class="mvu-kv-k">当前着装</span><span class="mvu-kv-v">{{ currentNpc.outfit || '未记录' }}</span></div>
                <div class="mvu-kv-row"><span class="mvu-kv-k">身体/状态</span><span class="mvu-kv-v">{{ currentNpc.condition || '正常' }}</span></div>
                <div class="mvu-kv-row"><span class="mvu-kv-k">外貌特征</span><span class="mvu-kv-v">{{ currentNpc.desc || '未记录' }}</span></div>
              </div>
            </div>
          </div>
        </div>

        <div v-else-if="basicTab === 'protagonist'" class="mvu-grid-2">
          <div class="mvu-box">
            <div class="mvu-box-title">{{ snapshot.protagonist.name }} · 主角档案</div>
            <div class="mvu-kv-list">
              <div class="mvu-kv-row"><span class="mvu-kv-k">身份定位</span><span class="mvu-kv-v">{{ snapshot.protagonist.identity || '未记录' }}</span></div>
              <div class="mvu-kv-row"><span class="mvu-kv-k">当前着装</span><span class="mvu-kv-v">{{ snapshot.protagonist.outfit || '未记录' }}</span></div>
              <div class="mvu-kv-row"><span class="mvu-kv-k">当前状态</span><span class="mvu-kv-v">{{ snapshot.protagonist.condition || '正常' }}</span></div>
            </div>
          </div>
          <div class="mvu-box">
            <div class="mvu-box-title">当前时空与局势</div>
            <div class="mvu-kv-list">
              <div class="mvu-kv-row"><span class="mvu-kv-k">故事时间</span><span class="mvu-kv-v">{{ snapshot.time || '未记录' }}</span></div>
              <div class="mvu-kv-row"><span class="mvu-kv-k">当前地点</span><span class="mvu-kv-v">{{ snapshot.location || '未记录' }}</span></div>
              <div class="mvu-kv-row"><span class="mvu-kv-k">场景焦点</span><span class="mvu-kv-v">{{ snapshot.sceneFocus || '暂无' }}</span></div>
            </div>
          </div>
        </div>

        <div v-else-if="basicTab === 'items'" class="mvu-grid-2">
          <div class="mvu-box">
            <div class="mvu-box-title">随身物品（{{ snapshot.carriedItems.length }}）</div>
            <div v-if="snapshot.carriedItems.length" class="mvu-kv-list">
              <div v-for="item in snapshot.carriedItems" :key="item.id" class="mvu-kv-row">
                <span class="mvu-kv-k">{{ item.name }}{{ item.qty !== undefined ? ` × ${item.qty}` : '' }}</span>
                <span class="mvu-kv-v">{{ item.desc || '随身携带' }}</span>
              </div>
            </div>
            <div v-else class="mvu-muted">暂无记录</div>
          </div>
          <div class="mvu-box">
            <div class="mvu-box-title">存放别处（{{ snapshot.storedItems.length }}）</div>
            <div v-if="snapshot.storedItems.length" class="mvu-kv-list">
              <div v-for="item in snapshot.storedItems" :key="item.id" class="mvu-kv-row">
                <span class="mvu-kv-k">{{ item.name }}</span>
                <span class="mvu-kv-v">{{ item.location || '存放中' }}</span>
              </div>
            </div>
            <div v-else class="mvu-muted">暂无记录</div>
          </div>
        </div>

        <div v-else-if="basicTab === 'vars'" class="mvu-grid-2">
          <div v-if="!varEntries.length" class="mvu-box full">
            <div class="mvu-muted">暂无自定义变量。点击上方「一键载入完整状态栏模板」即可开启开发度、色情履历、体液、心理数值追踪。</div>
          </div>
          <div v-for="[k, v] in varEntries" :key="k" class="mvu-box">
            <div class="mvu-box-title">{{ k }}</div>
            <div v-if="isPercentNum(v)" class="mvu-bar-row">
              <div class="mvu-bar-head"><span class="mvu-bar-label">数值</span><span class="mvu-bar-val">{{ v }}%</span></div>
              <div class="mvu-bar-track"><div class="mvu-bar-fill" :style="{ width: `${v}%`, background: 'var(--mvu-love)' }" /></div>
            </div>
            <div v-else-if="isPlainObject(v)" class="mvu-kv-list">
              <div v-for="[subK, subV] in Object.entries(v)" :key="subK" class="mvu-kv-row">
                <span class="mvu-kv-k">{{ subK }}</span>
                <span class="mvu-kv-v">{{ fmtVarVal(subV) }}</span>
              </div>
            </div>
            <div v-else class="mvu-kv-list">
              <div class="mvu-kv-row"><span class="mvu-kv-k">值</span><span class="mvu-kv-v">{{ fmtVarVal(v) }}</span></div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.mvu-hud {
  --mvu-love: #ec4899;
  --mvu-obey: #8b5cf6;
  --mvu-lust: #f43f5e;
  --mvu-shame: #f59e0b;
  --mvu-fantasy: #0ea5e9;
  --mvu-stamina: #10b981;
  color: var(--bbs-text, #1c242c);
  font-size: 12.5px;
  line-height: 1.45;
}
.mvu-empty { font-size: 12px; color: var(--bbs-text-muted, #64748b); padding: 10px 4px; }
.mvu-muted { color: var(--bbs-text-muted, #64748b); font-size: 12px; }
.mvu-compact-bar {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px;
  padding: 8px 10px; border-radius: 10px;
  background: var(--bbs-surface-2, rgba(128, 128, 128, 0.08));
  border: 1px solid var(--bbs-border, rgba(128, 128, 128, 0.2));
  cursor: pointer;
}
.mvu-compact-meta, .mvu-compact-right, .mvu-top-meta, .mvu-top-actions {
  display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px;
}
.mvu-mini-chip { font-size: 11.5px; color: var(--bbs-text-muted, #64748b); }
.mvu-expand-btn {
  display: inline-flex; align-items: center; gap: 4px;
  border: 1px solid var(--bbs-border, rgba(128, 128, 128, 0.25));
  background: var(--bbs-surface, transparent); color: var(--bbs-text, inherit);
  border-radius: 999px; padding: 2px 9px; font-size: 11px; cursor: pointer;
}
.mvu-body { display: flex; flex-direction: column; gap: 10px; }
.is-compact .mvu-body { margin-top: 8px; }
.mvu-topbar {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px;
  padding: 9px 12px; border-radius: 10px;
  background: var(--bbs-surface-2, rgba(128, 128, 128, 0.08));
  border: 1px solid var(--bbs-border, rgba(128, 128, 128, 0.2));
}
.mvu-pill {
  font-size: 12px; padding: 2px 8px; border-radius: 999px;
  background: var(--bbs-surface, rgba(255, 255, 255, 0.06));
  border: 1px solid var(--bbs-border, rgba(128, 128, 128, 0.2));
}
.mvu-pill.fantasy { border-color: rgba(14, 165, 233, 0.35); }
.mvu-mini-stat { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; }
.mvu-mini-bar { width: 44px; height: 6px; border-radius: 999px; background: rgba(128, 128, 128, 0.2); overflow: hidden; }
.mvu-mini-bar > span { display: block; height: 100%; border-radius: 999px; }
.mvu-mc-strip {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 10px;
  padding: 7px 10px; border-radius: 8px;
  background: var(--bbs-surface-2, rgba(128, 128, 128, 0.08));
  border: 1px solid rgba(14, 165, 233, 0.25);
}
.mvu-mc-left, .mvu-mc-right { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.mvu-nav-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
.mvu-tabs {
  display: flex; flex-wrap: wrap; gap: 4px; padding: 3px; border-radius: 9px;
  background: var(--bbs-surface-2, rgba(128, 128, 128, 0.08));
  border: 1px solid var(--bbs-border, rgba(128, 128, 128, 0.2));
}
.mvu-tab {
  border: none; background: transparent; color: var(--bbs-text-muted, #64748b);
  font-size: 12px; padding: 4px 10px; border-radius: 6px; cursor: pointer;
}
.mvu-tab.active { background: var(--bbs-accent-soft, rgba(236, 72, 153, 0.16)); color: var(--bbs-text, inherit); font-weight: 600; }
.mvu-char-selector { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.mvu-char-chip {
  display: inline-flex; align-items: center; gap: 5px;
  border: 1px solid var(--bbs-border, rgba(128, 128, 128, 0.25));
  background: var(--bbs-surface, transparent); color: var(--bbs-text, inherit);
  padding: 3px 10px; border-radius: 999px; font-size: 12px; cursor: pointer;
}
.mvu-char-chip.active { border-color: var(--mvu-love); background: rgba(236, 72, 153, 0.14); font-weight: 600; }
.mvu-dot-present { width: 6px; height: 6px; border-radius: 50%; background: var(--mvu-stamina); }
.mvu-dot-nearby { width: 6px; height: 6px; border-radius: 50%; background: var(--mvu-fantasy); }
.mvu-char-select {
  border: 1px solid var(--bbs-border, rgba(128, 128, 128, 0.3));
  background: var(--bbs-surface, transparent); color: var(--bbs-text, inherit);
  border-radius: 999px; padding: 3px 10px; font-size: 12px;
}
.mvu-count-pill { font-size: 11px; color: var(--bbs-text-muted, #64748b); }
.mvu-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
@media (max-width: 540px) { .mvu-grid-2 { grid-template-columns: 1fr; } }
.mvu-box {
  background: var(--bbs-surface-2, rgba(128, 128, 128, 0.06));
  border: 1px solid var(--bbs-border, rgba(128, 128, 128, 0.2));
  border-radius: 10px; padding: 9px 11px;
}
.mvu-box.inset { background: var(--bbs-surface, rgba(128, 128, 128, 0.04)); }
.mvu-box.full { grid-column: 1 / -1; }
.mvu-box-title { display: flex; align-items: center; justify-content: space-between; gap: 6px; font-size: 12px; font-weight: 600; margin-bottom: 7px; }
.mvu-char-header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 8px; }
.mvu-char-title { margin: 0; font-size: 15px; display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.mvu-char-sub { margin-top: 3px; font-size: 12px; color: var(--bbs-text-muted, #64748b); }
.mvu-badge {
  font-size: 11px; font-weight: 500; padding: 1px 7px; border-radius: 999px;
  background: rgba(236, 72, 153, 0.14); border: 1px solid rgba(236, 72, 153, 0.35);
}
.mvu-badge.fantasy { background: rgba(14, 165, 233, 0.12); border-color: rgba(14, 165, 233, 0.35); }
.mvu-badge.warn { background: rgba(245, 158, 11, 0.14); border-color: rgba(245, 158, 11, 0.35); }
.mvu-badge.overflow { background: rgba(239, 68, 68, 0.18); border-color: rgba(239, 68, 68, 0.55); color: #ef4444; font-weight: 600; }
.mvu-virgin-pills { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 6px; }
.mvu-vpill { font-size: 11px; padding: 1px 7px; border-radius: 999px; border: 1px solid var(--bbs-border, rgba(128, 128, 128, 0.25)); }
.mvu-vpill.intact { border-color: rgba(16, 185, 129, 0.45); }
.mvu-vpill.lost { border-color: rgba(236, 72, 153, 0.45); }
.mvu-bwh { display: flex; align-items: center; gap: 8px; padding: 5px 9px; border-radius: 8px; border: 1px solid var(--bbs-border, rgba(128, 128, 128, 0.2)); font-size: 12px; }
.mvu-bwh-cup { font-weight: 700; color: var(--mvu-love); padding-right: 8px; border-right: 1px solid var(--bbs-border, rgba(128, 128, 128, 0.2)); }
.mvu-bwh-nums { display: flex; flex-wrap: wrap; gap: 3px 6px; }
.mvu-bwh-nums span { color: var(--bbs-text-muted, #64748b); }
.mvu-thought { margin-top: 7px; padding: 6px 9px; border-left: 3px solid var(--mvu-love); background: var(--bbs-surface, rgba(128, 128, 128, 0.05)); border-radius: 0 6px 6px 0; font-size: 12px; }
.mvu-bar-list { display: flex; flex-direction: column; gap: 6px; }
.mvu-bar-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px 10px; }
@media (max-width: 520px) { .mvu-bar-grid-2 { grid-template-columns: 1fr; } }
.mvu-bar-row { display: flex; flex-direction: column; gap: 3px; }
.mvu-bar-head { display: flex; justify-content: space-between; align-items: center; font-size: 11.5px; }
.mvu-bar-stage { font-size: 10.5px; color: var(--bbs-text-muted, #64748b); }
.mvu-bar-val { font-weight: 600; font-variant-numeric: tabular-nums; }
.mvu-bar-track { height: 6px; border-radius: 999px; background: rgba(128, 128, 128, 0.16); overflow: hidden; }
.mvu-bar-fill { height: 100%; border-radius: 999px; transition: width 0.3s ease; }
.mvu-mind-summary { margin-top: 9px; padding: 7px 9px; border-radius: 6px; border: 1px solid var(--bbs-border, rgba(128, 128, 128, 0.2)); border-left: 3px solid var(--mvu-obey); display: flex; flex-direction: column; gap: 4px; }
.mvu-mind-summary-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.mvu-mind-title { font-size: 11px; font-weight: 600; color: var(--bbs-text-muted, #64748b); }
.mvu-mind-badge { font-size: 11px; font-weight: 600; padding: 1px 7px; border-radius: 999px; background: rgba(139, 92, 246, 0.14); color: var(--mvu-obey); }
.mvu-mind-text { font-size: 11.5px; }
.mvu-mind-tags { display: flex; flex-wrap: wrap; gap: 4px; }
.mvu-mind-tag { font-size: 10.5px; padding: 1px 6px; border-radius: 4px; border: 1px solid var(--bbs-border, rgba(128, 128, 128, 0.2)); }
.mvu-kv-list { display: flex; flex-direction: column; gap: 5px; font-size: 12px; }
.mvu-kv-row { display: flex; justify-content: space-between; gap: 8px; padding-bottom: 4px; border-bottom: 1px dashed var(--bbs-border, rgba(128, 128, 128, 0.18)); }
.mvu-kv-row:last-child { border-bottom: none; padding-bottom: 0; }
.mvu-kv-k { color: var(--bbs-text-muted, #64748b); flex-shrink: 0; }
.mvu-kv-v { text-align: right; }
.mvu-fluid-summary { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; font-size: 11.5px; }
.mvu-fluid-items { display: flex; flex-wrap: wrap; gap: 6px 12px; }
.mvu-fluid-btn { border: 1px solid var(--bbs-border, rgba(128, 128, 128, 0.25)); background: transparent; color: inherit; border-radius: 999px; padding: 2px 9px; font-size: 11px; cursor: pointer; }
.mvu-persona-callout { padding: 8px 10px; border-radius: 6px; border: 1px solid var(--bbs-border, rgba(128, 128, 128, 0.2)); border-left: 3px solid var(--mvu-love); margin-bottom: 8px; }
.mvu-cog-list { display: flex; flex-direction: column; gap: 7px; }
.mvu-cog-item { padding: 7px 9px; border-radius: 6px; border: 1px solid var(--bbs-border, rgba(128, 128, 128, 0.2)); }
.mvu-cog-label { font-size: 11px; font-weight: 600; color: var(--mvu-obey); margin-bottom: 2px; }
.mvu-dev-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px 12px; }
@media (max-width: 620px) { .mvu-dev-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 440px) { .mvu-dev-grid { grid-template-columns: 1fr; } }
.mvu-lv-tag { font-size: 10px; padding: 1px 5px; border-radius: 4px; background: rgba(244, 63, 94, 0.14); color: var(--mvu-lust); }
.mvu-counter-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; text-align: center; }
@media (max-width: 520px) { .mvu-counter-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
.mvu-counter-cell { padding: 7px 4px; border-radius: 6px; border: 1px solid var(--bbs-border, rgba(128, 128, 128, 0.2)); }
.mvu-counter-num { font-size: 15px; font-weight: 700; color: var(--mvu-love); }
.mvu-counter-name { font-size: 11px; color: var(--bbs-text-muted, #64748b); }
.mvu-trait-wrap { display: flex; flex-wrap: wrap; gap: 6px; }
.mvu-trait-tag { font-size: 11.5px; padding: 3px 8px; border-radius: 6px; background: rgba(139, 92, 246, 0.14); border: 1px solid rgba(139, 92, 246, 0.3); }
.mvu-trait-tag.pink { background: rgba(236, 72, 153, 0.14); border-color: rgba(236, 72, 153, 0.3); }
</style>
