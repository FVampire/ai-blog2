import Image from 'next/image';
import Link from 'next/link';

import type { Metadata } from 'next';

import { FLOW_SHOTS } from './gallery-data';
import s from './moyun.module.css';
import { ClipStrip, FeatureGallery, FlowFilm, StudioEmbed } from './MoyunShowcase';
import Footer from '../../../components/Footer';
import Header from '../../../components/Header';
import { projectMedia } from '../media';

const BASE = '/projects/moling';
const MEDIA = projectMedia(BASE);
const SITE_NAME = '五月的火';
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
const PAGE_TITLE = '墨韵 Moyun · 长篇 AI 创作工作台 - 五月的火';
const PAGE_DESCRIPTION = '墨韵是一款长篇小说创作工作台原型。以《全宗门只有我认真修仙》第 112 章为例，查看章节细纲、三个候选开头，以及定稿后的人物和伏笔记录。';
const PAGE_IMAGE = `${BASE}/cover.webp`;

export const metadata: Metadata = {
  title: { absolute: PAGE_TITLE },
  description: PAGE_DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/projects/moling` },
  openGraph: {
    type: 'article', title: PAGE_TITLE, description: PAGE_DESCRIPTION,
    url: `${SITE_URL}/projects/moling`, siteName: SITE_NAME, locale: 'zh_CN',
    images: [{ url: PAGE_IMAGE, width: 1600, height: 1000, alt: '墨韵 Moyun' }],
  },
  twitter: { card: 'summary_large_image', title: PAGE_TITLE, description: PAGE_DESCRIPTION, images: [PAGE_IMAGE] },
};

const pillars = [
  ['章节上下文', '起草前先看上一章的结尾、出场人物的近况，以及本章要接上的伏笔。'],
  ['多模型竞选', '几个模型按同一份细纲各写一个开头。把候选稿并排读，可以看到同一个情节有哪几种写法。'],
  ['人物状态', '定稿后核对人物去了哪里、手里还留着什么。确认过的变化按章节记入档案。'],
  ['伏笔进度', '一条线索可以跨好几章。看板分别列出刚埋下、已有进展和已经回收的伏笔。'],
];



export default function MoyunPage() {
  return (
    <div className={s.shell}>
      <Header />
      <main className={s.page}>
        <section className={s.hero}>
          <div className={s.topline}>
            <div><Link href="/">首页</Link><i>/</i><Link href="/projects">项目</Link><i>/</i><span>墨韵</span></div>
            <span>LONGFORM AI STUDIO · 2026</span>
          </div>
          <div className={s.heroCopy}>
            <p className={s.eyebrow}>交互原型</p>
            <h1><span>墨韵</span><i>Moyun</i></h1>
            <h2>长篇小说创作工作台</h2>
            <p>《全宗门只有我认真修仙》第 111 章，李稳送还了一只空桶。下一章从一张没有署名的欠条写起。</p>
          </div>
          <FlowFilm />
        </section>

        <section className={s.pillars}>
          <div className={s.heading}>
            <span>01 · WHY MOYUN</span>
            <h2>写下一章，要接住哪些前情？</h2>
          </div>
          <div className={s.pillarGrid}>
            {pillars.map(([title, copy], i) => <article key={title}><span>0{i + 1}</span><h3>{title}</h3><p>{copy}</p></article>)}
          </div>
        </section>

        <section className={s.flow}>
          <div className={s.heading}>
            <span>02 · ONE CHAPTER</span>
            <h2>第 112 章《此桶概不赊账》</h2>
          </div>
          <ClipStrip />
          <div className={s.compete}>
            <div className={s.competeCopy}>
              <h3>同一只空桶，三种开头</h3>
              <p>松风写李稳拿竹尺压住欠条，照夜写他翻过欠条记账，听澜则从桶里的竹露声写起。</p>
            </div>
            <ol className={s.competeSteps}>
              {([
                ['stream', '各自起笔', '三份稿子并排展开，每栏都能看到已经写出的文字和字数。'],
                ['wait', '等待收笔', '松风最先写完。等另外两稿都收笔，再一起评审。'],
                ['review', '对照原文评分', '逐项看连贯性、人物一致性、伏笔呼应和文风。'],
                ['winner', '接着照夜的开头写', '照夜让李稳在欠条背面写下“利息请找下雨的人”。评语点出，这句玩笑也保留了他随手记账的习惯。其余两稿仍可展开阅读全文。'],
              ] as const).map(([key, title, copy], i) => {
                const shot = FLOW_SHOTS[key];
                return (
                  <li key={key}>
                    <div><span>0{i + 1}</span><b>{title}</b><p>{copy}</p></div>
                    {key === 'stream' || key === 'review' ? <figure><Image unoptimized src={`${MEDIA}/shots-r6/${shot.shot}.webp`} alt={`多模型竞选：${title}`} width={shot.w} height={shot.h} sizes="(max-width: 900px) 100vw, 860px" /></figure> : null}
                  </li>
                );
              })}
            </ol>
          </div>
        </section>


        <section className={s.gallery}>
          <div className={s.heading}>
            <span>03 · THE STUDIO</span>
            <h2>工作台界面</h2>
          </div>
          <FeatureGallery />
        </section>

        <section className={s.delivery}>
          <div className={s.heading}>
            <span>04 · TRY IT</span>
            <h2>回放第 112 章的写作过程</h2>
          </div>
          <StudioEmbed />
        </section>

        <div className={s.backLink}>
          <Link href="/projects">← 返回项目归档</Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
