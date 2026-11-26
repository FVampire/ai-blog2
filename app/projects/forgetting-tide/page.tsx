import Image from 'next/image';
import Link from 'next/link';

import type { Metadata } from 'next';

import { BASE_PATH, PAGE_IMAGE, SITE_NAME, SITE_URL, npcs } from './data';
import styles from './forgetting-tide.module.css';
import { TideAnchors } from './TideFrame';

const PAGE_TITLE = '遗忘潮汐 · 维拉汀宇宙';
const PAGE_DESCRIPTION = '叙事构筑游戏《遗忘潮汐》的宇宙门户：世界、背景故事、人物与玩法。玩家决定哪一种现实会留下来。';

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: { canonical: `${SITE_URL}${BASE_PATH}` },
  openGraph: {
    type: 'article',
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: `${SITE_URL}${BASE_PATH}`,
    siteName: SITE_NAME,
    locale: 'zh_CN',
    images: [{ url: PAGE_IMAGE, width: 1200, height: 630, alt: PAGE_TITLE }],
  },
  twitter: {
    card: 'summary_large_image',
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    images: [PAGE_IMAGE],
  },
};

const portals = [
  {
    href: `${BASE_PATH}/world`,
    kicker: 'WORLD',
    title: '维拉汀',
    copy: '潮汐不带走东西，它带走东西之间的关系。',
    image: '/projects/forgetting-tide/concepts/world-atlas.png',
    alt: '维拉汀世界地图',
  },
  {
    href: `${BASE_PATH}/story`,
    kicker: 'LORE',
    title: '灰烬医院',
    copy: '三种证词都成立。你决定哪一种留下来。',
    image: '/projects/forgetting-tide/concepts/three-truths.png',
    alt: '灰烬医院三种现实',
  },
  {
    href: `${BASE_PATH}/npcs`,
    kicker: 'CHAMPIONS',
    title: '人物名册',
    copy: '姓名被切除以后，还剩什么可以认人。',
    image: '/projects/forgetting-tide/characters/tidewalker.png',
    alt: '寻潮者立绘',
  },
] as const;

const featured = npcs.filter((npc) => ['tidewalker', 'irie', 'seller', 'mia'].includes(npc.id));

const expeditionSteps = [
  ['01', '编队', '决定你能用什么方式理解遗迹'],
  ['02', '远征', '把路线变成一份风险计划'],
  ['03', '战斗', '公开意图，重排每次行动'],
  ['04', '见证', '让互相冲突的证词同时成立'],
  ['05', '映照', '固定一套可继续游玩的现实'],
  ['06', '归航', '把结果带回会变化的社区'],
] as const;

export default function ForgettingTideHomePage() {
  return (
    <main className={styles.page}>
      <TideAnchors items={[['hero', '进入'], ['portals', '宇宙'], ['chapter', '首章'], ['loop', '循环'], ['cast', '人物'], ['product', '成品']]} />

      <section className={styles.hero} id="hero">
        <Image src="/projects/forgetting-tide/hero.png" alt="寻潮者与三只残响生物走向记忆灯塔" fill priority sizes="100vw" />
        <div className={styles.heroShade} />
        <span className={styles.pageHeroKicker}>KEY ART · 概念图</span>
        <div className={styles.heroTopline}>
          <div className={styles.breadcrumbs}>
            <Link href="/">首页</Link><i>/</i><Link href="/projects">项目</Link><i>/</i><span>遗忘潮汐</span>
          </div>
          <span>NARRATIVE ROGUELITE · 2026</span>
        </div>
        <div className={styles.heroCopy}>
          <p className={styles.heroEyebrow}>VILLATIN UNIVERSE</p>
          <h1>遗忘潮汐</h1>
          <div className={styles.englishTitle}>THE FORGETTING TIDE</div>
          <p className={styles.lead}>带领三只残响生物进入不断改写自身的遗迹。队伍决定你能取得什么证据，而你选择保留的证词，将成为下一次远征里的道路、敌人与居民。</p>
          <div className={styles.heroActions}>
            <Link href={`${BASE_PATH}/story`}>阅读故事</Link>
            <Link href={`${BASE_PATH}/npcs`}>认识人物</Link>
            <Link href={`${BASE_PATH}/play`}>进入玩法</Link>
          </div>
        </div>
        <div className={styles.heroMeta}>
          <div><span>PRODUCT</span><b>单机叙事构筑 Roguelite</b></div>
          <div><span>ROLE</span><b>主创 / 企划 / 系统设计 / AI 协作开发</b></div>
          <div><span>PLATFORM</span><b>Windows PC · Godot 4</b></div>
          <div><span>STATUS</span><b>开发中 · 首章可玩原型</b></div>
        </div>
      </section>

      <section className={styles.universeIntro} id="portals">
        <div className={styles.sectionMark}>00 / UNIVERSE</div>
        <div className={styles.introStatement}>
          <h2>玩家不是判断谁说了真话，<br />而是决定哪一种现实会留下来。</h2>
          <div>
            <p>《遗忘潮汐》把剧情选择放进核心循环：队伍构筑决定调查能力，远征路线决定能找到哪些旁证，章节结尾的映照再把选择写回地图、生态与战斗规则。</p>
            <dl className={styles.memoryBrief}>
              <div><dt>潮汐带走</dt><dd>姓名、日期与事物之间的关系</dd></div>
              <div><dt>玩家带回</dt><dd>证词、旁证与仍被记得的手势</dd></div>
              <div><dt>灯塔留下</dt><dd>一套会继续影响世界的现实</dd></div>
            </dl>
          </div>
        </div>
        <div className={styles.portalGrid}>
          {portals.map((portal) => (
            <Link key={portal.href} href={portal.href} className={styles.portalCard}>
              <div>
                <Image src={portal.image} alt={portal.alt} fill sizes="(max-width: 900px) 100vw, 33vw" />
              </div>
              <span>{portal.kicker}</span>
              <h3>{portal.title}</h3>
              <p>{portal.copy}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className={styles.chapterSpotlight} id="chapter">
        <div className={styles.chapterSpotlightArt}>
          <Image
            src="/projects/forgetting-tide/ingame/battle-intent.webp"
            alt="灰烬医院回合战斗 Godot 实机画面"
            fill
            loading="eager"
            sizes="(max-width: 980px) 100vw, 58vw"
          />
          <span>CHAPTER 01 · 实机 · 回合战斗</span>
        </div>
        <div className={styles.chapterSpotlightCopy}>
          <span>正在退潮的地点</span>
          <h2>灰烬医院</h2>
          <p className={styles.chapterClaim}>它救过人，囚禁过人，也把大人的恐惧养成了真的东西。</p>
          <p>挂钩仓库、编号监与蜡笔城堡三扇门共用一把钥匙，只能先稳定一处。路线决定你先听见哪一种证词，也决定首领战的阶段顺序。当前文字试玩版（纯文本界面，验证叙事与数值闭环）先开放「夜班岗」这条完整调查线。</p>
          <div className={styles.chapterNumbers}>
            <div><strong>08</strong><span>章节设计节点</span></div>
            <div><strong>01/03</strong><span>可玩映照</span></div>
            <div><strong>01</strong><span>多阶段首领</span></div>
          </div>
          <div className={styles.inlineCta}>
            <Link href={`${BASE_PATH}/story`}>进入首章故事</Link>
            <Link href={`${BASE_PATH}/play`}>查看玩法拆解</Link>
          </div>
        </div>
      </section>

      <section className={styles.loopPreview} id="loop">
        <div className={styles.sectionHeading}>
          <div><span>01</span><p>EXPEDITION LOOP</p></div>
          <h2>每一次远征，<br />都把选择交给下一步。</h2>
          <p>六步不是六个互不相干的菜单。队伍决定调查方式，证据改变首领战，映照再把结果写回营地。</p>
        </div>
        <ol className={styles.loopPreviewRail}>
          {expeditionSteps.map(([index, title, copy]) => (
            <li key={index}>
              <span>{index}</span>
              <b>{title}</b>
              <p>{copy}</p>
            </li>
          ))}
        </ol>
        <div className={styles.inlineCta}>
          <Link href={`${BASE_PATH}/play#loop`}>展开交互式核心循环</Link>
        </div>
      </section>

      <section className={styles.featuredCast} id="cast">
        <div className={styles.sectionHeading}>
          <div><span>02</span><p>CHAMPIONS</p></div>
          <h2>姓名被切除以后，<br />还剩什么可以认人。</h2>
          <p>从潮灯之家的寻潮者，到灰烬医院三位互相冲突的见证者。</p>
        </div>
        <div className={styles.homeCastGrid}>
          {featured.map((npc) => (
            <Link key={npc.id} href={`${BASE_PATH}/npcs#${npc.id}`} className={styles.championTile}>
              <div className={styles.castPortrait}>
                {npc.src ? (
                  <Image src={npc.src} alt={`${npc.name}立绘`} fill sizes="(max-width: 700px) 50vw, 22vw" />
                ) : null}
                <span className={styles.portraitArchive}>ARCHIVE {npc.archive}</span>
              </div>
              <span>
                <b>{npc.name}</b>
                <i>{npc.nameEn}</i>
                <small>{npc.title}</small>
              </span>
            </Link>
          ))}
        </div>
        <div className={styles.inlineCta}>
          <Link href={`${BASE_PATH}/npcs`}>查看全部人物名册</Link>
        </div>
      </section>

      <section className={styles.productPreview} id="product">
        <div className={styles.productPreviewCopy}>
          <span>TARGET VISION · 目标画面</span>
          <h2>先定下终点，<br />再在引擎里<br />逼近它。</h2>
          <p>营地把灯塔工程、同行生物、资源状态与远征入口收进同一个可观察空间。玩家恢复的不只是功能按钮，而是一座逐渐重新有人居住的社区。</p>
          <ul>
            <li>营地枢纽与远征入口已在 Godot 中可玩</li>
            <li>生物图鉴、共享技能池与见证墙的目标界面</li>
            <li>6 首已接入游戏的原创场景配乐（程序化编曲 · 采样渲染）</li>
          </ul>
          <div className={styles.inlineCta}>
            <Link href={`${BASE_PATH}/play#progress`}>对照目标画面与当前实机</Link>
          </div>
        </div>
        <div className={styles.productPreviewArt}>
          <Image
            src="/projects/forgetting-tide/vision/camp-final.png"
            alt="遗忘潮汐营地枢纽目标画面"
            fill
            sizes="(max-width: 980px) 100vw, 64vw"
          />
          <span>潮灯之家 · 目标画面</span>
        </div>
      </section>

      <section className={styles.homeFacts}>
        <div className={styles.factStrip}>
          <div><strong>21</strong><span>只残响生物数据定义 · 三阶段进化 · 序章与首章可遇 11 只</span></div>
          <div><strong>201</strong><span>条战斗技能数据 · 五属性行动语法</span></div>
          <div><strong>3</strong><span>种映照规则已实装 · 自动化闭环验证 · 文字试玩版开放 1 条完整调查</span></div>
          <div><strong>6</strong><span>首原创场景配乐 · 程序化编曲 · 已接入游戏</span></div>
        </div>
        <p className={styles.factPlan}>以上为当前 Godot 原型中的实装与数据定义数量。<b>完整版规划</b>：80 只可召回生物 · 五座主遗迹 · 15 种永久现实。</p>
        <p className={styles.creditNote}>制作说明：程序与配乐编曲在 AI 编程助手（Codex / Claude）协作下完成，作者负责企划、系统设计、需求拆解、验收与取舍；世界概念图、目标画面与角色立绘使用 AI 图像工具生成后筛选、修改；部分 3D 模型与贴图来自 Kenney、Quaternius、Poly Haven 等 CC0 资源，以及 Slavic World（CC BY 4.0）、Brol Game Studio（MIT），完整清单见项目 ART_CREDITS；配乐为程序化编曲，使用 Salamander Grand Piano 与 VSCO 2 CE 采样渲染。</p>
        <div className={styles.closingQuote}>
          <p>《遗忘潮汐》的设计命题</p>
          <strong>人们仍有能力共同决定，接下来要记住什么。</strong>
        </div>
        <div className={styles.inlineCta}>
          <Link href={`${BASE_PATH}/play`}>查看系统设计与开发进展</Link>
        </div>
      </section>
    </main>
  );
}
