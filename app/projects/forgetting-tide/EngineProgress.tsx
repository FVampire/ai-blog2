'use client';

import { useState } from 'react';

import Image from 'next/image';

import styles from './forgetting-tide.module.css';

const pairs = [
  {
    id: 'camp',
    label: '营地枢纽',
    target: '/projects/forgetting-tide/vision/camp-final.png',
    targetAlt: '潮灯之家营地目标画面',
    engine: '/projects/forgetting-tide/ingame/camp-hub.webp',
    engineAlt: '潮灯之家营地 Godot 实机画面',
    done: '3D 营地、第三人称移动、功能点交互与侧栏系统入口已接入；资源栏、灯塔状态和启程面板与目标布局一致。',
    next: '同行生物在营地中自由活动、灯塔光束与雨夜体积光、建筑密度与远景层次。',
  },
  {
    id: 'battle',
    label: '回合战斗',
    target: '/projects/forgetting-tide/vision/battle-target-ui.webp',
    targetAlt: '手术剧场 Boss 战斗目标界面',
    engine: '/projects/forgetting-tide/ingame/battle-intent.webp',
    engineAlt: '回合战斗 Godot 实机画面：敌人意图与命中预估',
    done: '三生物轮流行动、敌人意图公开、目标与基础伤害预览、敌方详情面板、队长技与共享生命已可玩。',
    next: '技能特效与连携演出、Boss 场景美术、敌人立绘替换为完整动画模型。',
  },
  {
    id: 'codex',
    label: '生物图鉴',
    target: '/projects/forgetting-tide/vision/creature-codex-final.png',
    targetAlt: '生物图鉴目标界面',
    engine: '/projects/forgetting-tide/ingame/codex-lantern.webp',
    engineAlt: '灯笼菇生物档案 Godot 实机界面',
    done: '属性、个体核心、队长能力、三阶段进化路线与独立构筑保存均由数据表驱动。',
    next: '生态观察记录、召回进度可视化和同行记忆分支的完整图鉴版式。',
  },
  {
    id: 'expedition',
    label: '远征地图',
    target: '/projects/forgetting-tide/gameplay-frames/03-hospital-entry-start.png',
    targetAlt: '灰烬医院入口目标画面',
    engine: '/projects/forgetting-tide/ingame/expedition-map.webp',
    engineAlt: '灰烬医院远征地图 Godot 实机界面',
    done: '网格地图、迷雾探索、点击寻路、可达路线、现实映照状态与撤离结算可完整走通。实机 HUD 仍是早期内部代号「失忆之潮」。',
    next: '把平面调查图替换为第三人称医院场景，路线与见证者在空间中直接显形。',
  },
] as const;

export default function EngineProgress() {
  const [activeId, setActiveId] = useState<string>(pairs[0].id);
  const active = pairs.find((item) => item.id === activeId) ?? pairs[0];

  return (
    <div className={styles.engineProgress}>
      <div className={styles.visionTabs} role="tablist" aria-label="目标画面与实机对照">
        {pairs.map((item, index) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={item.id === active.id}
            className={item.id === active.id ? styles.activeVisionTab : ''}
            onClick={() => setActiveId(item.id)}
          >
            <span>0{index + 1}</span><b>{item.label}</b>
          </button>
        ))}
      </div>
      <div className={styles.enginePair} role="tabpanel">
        <figure>
          <div><Image src={active.target} alt={active.targetAlt} fill sizes="(max-width: 900px) 100vw, 50vw" /></div>
          <figcaption><b>目标画面</b><i>TARGET VISION</i></figcaption>
        </figure>
        <figure>
          <div><Image src={active.engine} alt={active.engineAlt} fill sizes="(max-width: 900px) 100vw, 50vw" /></div>
          <figcaption><b>当前实机</b><i>GODOT 4 · IN ENGINE</i></figcaption>
        </figure>
      </div>
      <dl className={styles.engineNotes}>
        <div><dt>已实现</dt><dd>{active.done}</dd></div>
        <div><dt>下一步</dt><dd>{active.next}</dd></div>
      </dl>
    </div>
  );
}
