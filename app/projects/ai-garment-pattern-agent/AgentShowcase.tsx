'use client';

import { useRef, useState } from 'react';

import Image from 'next/image';

import s from './seam.module.css';
import { projectMedia } from '../media';

const BASE = '/projects/ai-garment-pattern-agent/studio';
const AGENT_APP = `${BASE}/agent/index.html`;
const AGENT_MEDIA = projectMedia(`${BASE}/agent-media-r1`);
const shot = (name: string) => `${AGENT_MEDIA}/shots/${name}.webp`;

/** Recorded down-jacket session: upload → pattern → natural-language edits → DXF → ET. */
export function PufferFilm() {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  return (
    <figure className={s.film}>
      <video
        ref={ref}
        src={`${AGENT_MEDIA}/video/seam-puffer.mp4`}
        poster={`${AGENT_MEDIA}/video/seam-puffer.webp`}
        width={1600}
        height={1000}
        preload="none"
        playsInline
        controls={playing}
        onPlay={() => setPlaying(true)}
      />
      {!playing && (
        <button type="button" className={s.filmPlay} onClick={() => void ref.current?.play()}>
          <span aria-hidden="true">▶</span>
          <b>看一件羽绒服怎么打版</b>
          <small>上传参考图 → 生成纸样 → 提修改意见 → Agent 分析意图并调整 → 下载 DXF 用 ET 打开</small>
        </button>
      )}
    </figure>
  );
}

export function AgentEmbed() {
  const [started, setStarted] = useState(false);
  const query = `flow=shirt&media=${encodeURIComponent(AGENT_MEDIA)}`;
  return (
    <div className={s.embed}>
      <div className={s.embedBar}>
        <span><i aria-hidden="true" />SEAM 打版工作台 · 衬衫试用</span>
        <a href={`${AGENT_APP}?${query}`} target="_blank" rel="noreferrer">全屏打开 ↗</a>
      </div>
      <div className={s.embedStage}>
        {started ? (
          <iframe src={`${AGENT_APP}?embed=1&${query}`} title="SEAM 打版工作台" allow="clipboard-write" />
        ) : (
          <>
            <Image unoptimized src={shot('shirt')} alt="SEAM 打版工作台：衬衫试用" fill sizes="(max-width: 900px) 100vw, 1300px" />
            <div className={s.embedStart}>
              <button type="button" onClick={() => setStarted(true)}>打开打版工作台 <b aria-hidden="true">↗</b></button>
              <small>设计图 → 纸样 → 工艺单与 BOM → 3D → 效果图 → 点选修改</small>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

const STAGES = [
  { shot: 'design', n: '01', title: '设计图', copy: '读参考图，查品类决策目录，提出 10 类部件组合，画出分片示意和四视图设计图。图上辨认不清的左胸嵌条如实标为“待解决”。', tools: ['view_reference', 'decision_summary', 'preview_change', 'generate_concept'] },
  { shot: 'pattern', n: '02', title: '纸样生成', copy: '默认加载模特净尺寸，按面料匹配羽绒服松量规则补齐成衣尺寸，再由确定性几何内核逐片出图：净样、毛样、刀口、绗线、布纹，缝合关系逐组量长度。', tools: ['set_parameters', 'resolve_finished_spec', 'draft_pattern', 'validate_seams'] },
  { shot: '3d', n: '03', title: '3D 展示', copy: '把每一版纸样按净样缝合关系装配到按净体校准的人台上。换模特、换松量、每次修改都重新计算。', tools: ['build_structure_preview'] },
  { shot: 'render', n: '04', title: '效果图', copy: '以确认的设计图为参考，生成棚拍、街拍、细节和平铺效果图，面料颜色与口袋位置保持一致。', tools: ['render_lookbook'] },
  { shot: 'tech', n: '05', title: '工艺单与 BOM', copy: '从同一版纸样生成工艺单：用料表、逐片充绒克数、分部位工艺、121 道缝制工序、工艺图和刀口对位表，可下载 Excel。', tools: ['build_tech_pack'] },
] as const;

export function StageTour() {
  const [i, setI] = useState(0);
  const st = STAGES[i];
  return (
    <div className={s.clips}>
      <div className={s.clipList} role="tablist" aria-label="打版阶段">
        {STAGES.map((x, k) => (
          <button key={x.shot} type="button" role="tab" aria-selected={k === i} onClick={() => setI(k)}>
            <span>{x.n}</span>
            <b>{x.title}</b>
            <p>{x.copy}</p>
          </button>
        ))}
      </div>
      <figure className={s.stageShot}>
        <Image unoptimized key={st.shot} src={shot(st.shot)} alt={st.title} width={1600} height={1000} sizes="(max-width: 900px) 100vw, 900px" />
        <figcaption>{st.tools.map((t) => <code key={t}>{t}</code>)}</figcaption>
      </figure>
    </div>
  );
}
