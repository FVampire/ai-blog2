import Link from 'next/link';

import type { Metadata } from 'next';

import { AgentEmbed, PufferFilm, StageTour } from './AgentShowcase';
import s from './seam.module.css';
import Footer from '../../../components/Footer';
import Header from '../../../components/Header';

const BASE = '/projects/ai-garment-pattern-agent';
const SITE_NAME = '五月的火';
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
const PAGE_TITLE = 'SEAM · 会打版的 AI Agent - 五月的火';
const PAGE_DESCRIPTION = 'SEAM 打版工作台：从参考图到设计图、纸样、3D、效果图和工艺单的完整打版流程。默认加载模特净尺寸、按面料匹配松量规则，一句修改意见就能沉淀成规则并重新出图。';
const PAGE_IMAGE = `${BASE}/cover.webp`;

export const metadata: Metadata = {
  title: { absolute: PAGE_TITLE },
  description: PAGE_DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/projects/ai-garment-pattern-agent` },
  openGraph: {
    type: 'article', title: PAGE_TITLE, description: PAGE_DESCRIPTION,
    url: `${SITE_URL}/projects/ai-garment-pattern-agent`, siteName: SITE_NAME, locale: 'zh_CN',
    images: [{ url: PAGE_IMAGE, width: 1600, height: 1000, alt: 'SEAM 打版工作台' }],
  },
  twitter: { card: 'summary_large_image', title: PAGE_TITLE, description: PAGE_DESCRIPTION, images: [PAGE_IMAGE] },
};

const facts = [
  ['5', '阶段：设计图到工艺单'],
  ['40', '羽绒服裁片'],
  ['55', '组缝合逐项量长'],
  ['121', '道缝制工序'],
  ['0.5 mm', '缝合长度公差'],
  ['DXF', '直接用 ET 打开'],
];

const pillars = [
  ['像成熟 Agent 一样工作', '先列计划，再调用工具；思考、参数、结果和耗时都摊开给你看。工具报错时按错误路径修正重试，关键决定停下来等你确认。'],
  ['尺寸有出处', '默认加载模特净尺寸，按面料匹配松量规则推出成衣尺寸；每个部位都能追到规则编号和表达式，用户给的目标优先。'],
  ['几何由内核计算', 'LLM 负责理解与决策，纸样由确定性几何内核生成：净样、毛样、刀口、绗线，缝合长度逐组量，DXF 可直接进 CAD。'],
  ['修改会变成规则', '你说“袖笼不太对，胸背宽加大一些”，Agent 先找根因，再改规则、整件重算、回查关联部位，同类款式以后默认生效。'],
];

export default function SeamPage() {
  return (
    <div className={s.shell}>
      <Header />
      <main className={s.page}>
        <section className={s.hero}>
          <div className={s.topline}>
            <div><Link href="/">首页</Link><i>/</i><Link href="/projects">项目</Link><i>/</i><span>SEAM</span></div>
            <span>AI PATTERNMAKING AGENT · 2026</span>
          </div>
          <div className={s.heroCopy}>
            <p className={s.eyebrow}>PRODUCT DESIGN &amp; ENGINEERING</p>
            <h1>SEAM<span aria-hidden="true">✳</span></h1>
            <h2>会打版的 AI Agent。</h2>
            <p>上传一张参考图，SEAM 理解款式、画出设计图，按你的模特和面料生成纸样，再做 3D 预览、效果图和工艺单。你的一句修改意见，会变成下一版纸样和一条可复用的规则。</p>
          </div>
          <PufferFilm />
          <dl className={s.facts}>
            {facts.map(([value, label]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
        </section>

        <section className={s.pillars}>
          <div className={s.heading}>
            <span>01 · WHY SEAM</span>
            <h2>一张好看的款式图，<br />离一件能做出来的衣服还很远。</h2>
          </div>
          <div className={s.pillarGrid}>
            {pillars.map(([title, copy], i) => <article key={title}><span>0{i + 1}</span><h3>{title}</h3><p>{copy}</p></article>)}
          </div>
        </section>

        <section className={s.flow}>
          <div className={s.heading}>
            <span>02 · ONE JACKET, END TO END</span>
            <h2>设计图、纸样、3D、效果图、工艺单，<br />一条连续的打版流程。</h2>
            <p>以一件男款立领短羽绒服为例。每一步都是一次工具调用：理解款式、提出部件组合、确定性几何内核出纸样、按纸样装配 3D、生成效果图和工艺单。</p>
          </div>
          <StageTour />
        </section>

        <section className={s.delivery}>
          <div className={s.heading}>
            <span>03 · TRY IT</span>
            <h2>亲手打一件衬衫。</h2>
            <p>下面就是工作台本身：确认方案后生成纸样、工艺单、3D 和效果图，再点几次修改，看纸样怎么跟着变，最后可以下载 DXF。</p>
          </div>
          <AgentEmbed />
        </section>

        <section className={s.closing}>
          <span>SEAM · AI PATTERNMAKING AGENT</span>
          <h2>把设计意图，<br />变成制造语言。</h2>
        </section>

        <div className={s.backLink}>
          <Link href="/projects">← 返回项目归档</Link>
          <span>SEAM · AI 打版工作台</span>
        </div>
      </main>
      <Footer />
    </div>
  );
}
