/**
 * 西幻 / 王都篇 MVU stat_data 类型定义。
 * 与 Zod Schema 对齐，全部字段保持可选以兼容缺失或未初始化的楼层。
 */

export interface MvuConfig {
  启用三围变化?: boolean;
  启用初体验记录?: boolean;
  启用泌乳追踪?: boolean;
  启用精液残留追踪?: boolean;
  启用生理妊娠?: boolean;
  [k: string]: unknown;
}

export interface MvuWorld {
  当前篇章?: string;
  时间?: string;
  地点?: string;
  金币?: number;
  家族声望?: string;
  当前目标?: string;
  在场角色?: Record<string, boolean>;
  [k: string]: unknown;
}

export interface MvuProtagonist {
  姓名?: string;
  年龄阶段?: string;
  职业称号?: string;
  状态?: string;
  体力?: number;
  魔力?: number;
  兴奋度?: number;
  特殊能力?: string;
  身体规格?: {
    身高?: number;
    体重?: number;
    体型特征?: string;
  };
  性器规格?: {
    长度cm?: number;
    粗度特征?: string;
    单次射精量ml?: number;
    形态与特质?: string;
  };
  物品栏?: Record<string, { 数量?: number; 说明?: string }>;
  [k: string]: unknown;
}

export interface MvuCharacter {
  基础?: {
    关系阶段?: string;
    种族?: string;
    魔力?: number;
    身份?: string;
    内心念头?: string;
    魔纹或契约?: string;
    性格修正?: string;
  };
  体型三围?: {
    罩杯?: string;
    身高?: number;
    胸围?: number;
    腰围?: number;
    臀围?: number;
    体型特征?: string;
  };
  心理数值?: {
    爱意?: number;
    顺从?: number;
    淫乱?: number;
    羞耻?: number;
    性格修正?: string;
  };
  即时槽?: {
    快感?: number;
    抗拒?: number;
  };
  性格基调?: {
    基础性格?: string;
    行为风格?: string;
    言谈口癖?: string;
    对世界认知?: string;
    对性认知?: string;
    对男主认知?: string;
    底线与雷区?: string;
    弱点与软肋?: string;
  };
  体表状态?: {
    着装?: string;
    体表痕迹?: string;
    残留分泌?: string;
  };
  生理状态?: {
    异常状态?: string;
    生理周期?: string;
    妊娠状态?: string;
  };
  泌乳状态?: {
    是否泌乳?: boolean;
    乳汁存量?: number;
    泌乳说明?: string;
  };
  精液追踪?: {
    部位残留?: {
      口腔与咽喉ml?: number;
      花穴与子宫ml?: number;
      后庭与肠道ml?: number;
    };
    容量上限?: {
      口腔上限ml?: number;
      花穴上限ml?: number;
      后庭上限ml?: number;
    };
    突破上限状态?: string;
    累计吸收ml?: number;
    分布状态?: string;
  };
  部位开发?: Record<string, number>;
  涩情履历?: {
    初吻状态?: boolean;
    初吻对象?: string;
    初吻?: string;
    初吻详情?: string;
    处女状态?: boolean;
    破处对象?: string;
    处女?: string;
    破处详情?: string;
    后庭处女状态?: boolean;
    后庭初夜对象?: string;
    后庭初夜?: string;
    后庭初夜详情?: string;
    性交次数?: number;
    高潮次数?: number;
    口交次数?: number;
    后庭次数?: number;
    内射次数?: number;
    阴道内射次数?: number;
    后庭内射次数?: number;
    已解锁体质?: Record<string, string>;
    已解锁性癖?: Record<string, string>;
  };
  深层改造?: {
    乳房改造?: string;
    阴道改造?: string;
    子宫与宫口改造?: string;
    特殊机制?: string;
  };
  出场事件?: Array<{
    时间?: string;
    地点?: string;
    事件?: string;
  }>;
  [k: string]: unknown;
}

export interface MvuImportantNpc {
  身份势力?: string;
  立场态度?: string;
  所在地点?: string;
  当前状态?: string;
  关键备注?: string;
  [k: string]: unknown;
}

export interface MvuStatData {
  配置?: MvuConfig;
  世界?: MvuWorld;
  男主?: MvuProtagonist;
  角色?: Record<string, MvuCharacter>;
  重要角色?: Record<string, MvuImportantNpc>;
  [k: string]: unknown;
}
