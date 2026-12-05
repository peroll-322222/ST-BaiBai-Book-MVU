<script setup lang="ts">
import { computed, ref } from 'vue';
import Icon from '@/components/Icon.vue';
import MvuStatusView from '@/components/MvuStatusView.vue';
import { currentCharKey } from '@/api/settings';
import { refreshInjection } from '@/memory/inject';
import { derivedMeta, memory, recomputeDerived, replaceVarsTemplate } from '@/memory/store';
import { readStatusSnapshot } from '@/mvu/bridge';
import { EROGE_FULL_VAR_TEMPLATE } from '@/mvu/presetTemplate';
import { getContext } from '@/st/context';
import { toast } from '@/st/toast';

const selectedFloor = ref<'latest' | number>('latest');

const floorOptions = computed(() => {
  void derivedMeta.rev;
  const chat = getContext()?.chat ?? [];
  const list: { value: number; label: string }[] = [];
  for (let i = chat.length - 1; i >= 0; i--) {
    const m = chat[i];
    if (m && !m.is_user && !m.is_system) {
      list.push({ value: i, label: `#${i} ${m.name || 'AI'}` });
    }
  }
  return list;
});

const snapshot = computed(() => {
  void derivedMeta.rev;
  return readStatusSnapshot(selectedFloor.value === 'latest' ? undefined : selectedFloor.value);
});

const needsTemplateSync = computed(() => {
  void derivedMeta.rev;
  if (!snapshot.value.fullStat) return false;
  const tier = currentCharKey() !== null ? 'char' : 'chat';
  const tpl = memory.varTemplates[tier];
  const mcJson = (tpl.json?.男主 as Record<string, unknown> | undefined) ?? {};
  const penis = (mcJson.性器规格 as Record<string, unknown> | undefined) ?? {};
  return !tpl.rule.includes('出场事件') || !tpl.rule.includes('射精后') || !tpl.rule.includes('口腔上限ml') || !tpl.rule.includes('露水情缘') || penis.长度cm !== 33 || penis.单次射精量ml !== 350;
});

function installRichTemplate() {
  const tier = currentCharKey() !== null ? 'char' : 'chat';
  replaceVarsTemplate(tier, JSON.parse(JSON.stringify(EROGE_FULL_VAR_TEMPLATE)));
  refreshInjection();
  toast('已开启完整状态栏变量模板！', 'success');
}

function syncLatestTemplate() {
  const tier = currentCharKey() !== null ? 'char' : 'chat';
  replaceVarsTemplate(tier, JSON.parse(JSON.stringify(EROGE_FULL_VAR_TEMPLATE)));
  refreshInjection();
  toast('已同步最新模板（已清除旧版 16cm 伪默认值并更新规则）！', 'success');
}
</script>

<template>
  <div class="bbs-page mvu-page">
    <div class="mvu-page-head">
      <div class="mvu-page-title">
        <Icon name="mvu" :size="16" />
        <span>实时状态栏</span>
      </div>
      <div class="mvu-page-tools">
        <select v-model="selectedFloor" class="mvu-floor-select" aria-label="选择查看楼层">
          <option value="latest">最新状态</option>
          <option v-for="opt in floorOptions" :key="opt.value" :value="opt.value">
            {{ opt.label }}
          </option>
        </select>
        <button type="button" class="bbs-btn-ghost" title="刷新状态" @click="recomputeDerived()">
          <Icon name="refresh" :size="14" />
          <span>刷新</span>
        </button>
      </div>
    </div>

    <!-- 一键升级完整状态栏引导（未开启完整模板时展示） -->
    <div v-if="!snapshot.fullStat" class="mvu-upgrade-banner">
      <div class="mvu-upgrade-text">
        <strong>当前为基础记忆视图</strong>
        <span>缺少开发度、色情履历、体液、三围与心理数值？可一键将完整状态栏模板写入柏宝书「变量」页，由柏宝书同一副 API 自动更新（无需 MVU 插件）。</span>
      </div>
      <button type="button" class="bbs-btn bbs-btn-sm bbs-btn-primary" @click="installRichTemplate">
        一键开启完整状态栏模板
      </button>
    </div>

    <!-- 一键同步最新模板提示 -->
    <div v-else-if="needsTemplateSync" class="mvu-upgrade-banner">
      <div class="mvu-upgrade-text">
        <strong>检测到旧版状态栏模板（含旧版初始规格）</strong>
        <span>点击右侧按钮同步最新初始模板（33 cm / 350 ml 等）与规则，当前对话也会立即生效。</span>
      </div>
      <button type="button" class="bbs-btn bbs-btn-sm bbs-btn-primary" @click="syncLatestTemplate">
        同步最新模板
      </button>
    </div>

    <MvuStatusView :snapshot="snapshot" :compact="false" />
  </div>
</template>

<style scoped>
.mvu-page {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.mvu-page-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.mvu-page-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 600;
}
.mvu-page-tools {
  display: flex;
  align-items: center;
  gap: 6px;
}
.mvu-floor-select {
  border: 1px solid var(--bbs-border, rgba(128, 128, 128, 0.3));
  background: var(--bbs-surface, transparent);
  color: var(--bbs-text, inherit);
  border-radius: 8px;
  padding: 4px 8px;
  font-size: 12px;
}
.mvu-upgrade-banner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--bbs-accent-soft, rgba(236, 72, 153, 0.1));
  border: 1px solid rgba(236, 72, 153, 0.3);
}
.mvu-upgrade-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 12px;
  flex: 1 1 260px;
}
.mvu-upgrade-text span {
  color: var(--bbs-text-muted, #64748b);
  font-size: 11.5px;
}
</style>
