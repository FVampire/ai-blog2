'use client';

import { useEffect, useRef, useState } from 'react';

import styles from './forgetting-tide.module.css';

const tracks = [
  {
    id: 'lantern',
    index: '01',
    title: '灯下遗名',
    titleEn: 'Forgotten Lantern',
    scene: '开始界面 · 4/4 · 72 BPM',
    note: '钢琴潮纹与大提琴守夜，单簧管吹出“名字”动机，钟琴与竖琴在远处把人引回灯塔。',
    src: '/projects/forgetting-tide/audio/ost-01-forgotten-lantern.ogg',
  },
  {
    id: 'driftwood',
    index: '02',
    title: '潮木晨光',
    titleEn: 'Driftwood Dawn',
    scene: '营地 · 4/4 · 92 BPM',
    note: '竖琴分解和弦与长笛，双簧管低声应答；开阔、朴素，是每次归航后第一缕晨光。',
    src: '/projects/forgetting-tide/audio/ost-02-driftwood-dawn.ogg',
  },
  {
    id: 'gauge',
    index: '03',
    title: '第七码尺',
    titleEn: 'Seventh Gauge',
    scene: '遗忘十字路 · 5/4 · 84 BPM',
    note: '3+2 的潮汐脉冲，大提琴拨弦与巴松下潜，长笛在变形后带回主声部。',
    src: '/projects/forgetting-tide/audio/ost-03-seventh-gauge.ogg',
  },
  {
    id: 'triage',
    index: '04',
    title: '模糊分诊环',
    titleEn: 'Blurred Triage Ring',
    scene: '灰烬医院 · 7/4 · 104 BPM',
    note: '弱音钢琴模仿走调的八音盒，钟琴与被截断的单簧管，像一份写到一半的病历。',
    src: '/projects/forgetting-tide/audio/ost-04-blurred-triage-ring.ogg',
  },
  {
    id: 'fever',
    index: '05',
    title: '高热孵化巢',
    titleEn: 'Fever Nest',
    scene: '兽巢 · 6/4 · 116 BPM',
    note: '通鼓与大提琴断奏驱动的原始舞步，双簧管和长笛彼此呼应。',
    src: '/projects/forgetting-tide/audio/ost-05-fever-nest.ogg',
  },
  {
    id: 'verdict',
    index: '06',
    title: '潮汐裁决',
    titleEn: 'Tidal Verdict',
    scene: '战斗 · 4/4 · 128 BPM',
    note: '预兆、行进、暗流、裁决四段结构；低弦与中提琴铺底，圆号、长号与小号推进裁决段。',
    src: '/projects/forgetting-tide/audio/ost-06-tidal-verdict.ogg',
  },
];

export default function MusicPlayer() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  const current = tracks[active];

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (playing) {
      audio.play().catch(() => setPlaying(false));
    } else {
      audio.pause();
    }
  }, [active, playing]);

  const toggle = () => {
    setPlaying((value) => !value);
  };

  const choose = (index: number) => {
    if (index === active) return toggle();
    setActive(index);
    setPlaying(true);
  };

  const formatTime = (seconds: number) => {
    if (!Number.isFinite(seconds)) return '0:00';
    const minutes = Math.floor(seconds / 60);
    return `${minutes}:${Math.floor(seconds % 60).toString().padStart(2, '0')}`;
  };

  return (
    <div className={styles.musicPlayer}>
      <audio
        ref={audioRef}
        src={current.src}
        loop
        onLoadStart={() => setProgress(0)}
        onTimeUpdate={(event) => setProgress(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
      />

      <div className={styles.nowPlaying}>
        <div className={`${styles.vinyl} ${playing ? styles.vinylPlaying : ''}`} aria-hidden="true">
          <div><span /></div>
        </div>
        <div className={styles.nowCopy}>
          <p>NOW PLAYING · ORIGINAL SCORE</p>
          <h3>{current.title}</h3>
          <span>{current.titleEn}</span>
          <p className={styles.trackNote}>{current.note}</p>
        </div>
        <button className={styles.mainPlay} onClick={toggle} aria-label={playing ? '暂停' : '播放'}>
          {playing ? 'Ⅱ' : '▶'}
        </button>
        <div className={styles.timeline}>
          <button
            aria-label="调整播放进度"
            onClick={(event) => {
              const rect = event.currentTarget.getBoundingClientRect();
              const next = ((event.clientX - rect.left) / rect.width) * duration;
              if (audioRef.current) audioRef.current.currentTime = next;
            }}
          >
            <span style={{ width: `${duration ? (progress / duration) * 100 : 0}%` }} />
          </button>
          <div><span>{formatTime(progress)}</span><span>{formatTime(duration)}</span></div>
        </div>
      </div>

      <div className={styles.trackList}>
        {tracks.map((track, index) => (
          <button
            key={track.id}
            className={index === active ? styles.activeTrack : ''}
            onClick={() => choose(index)}
          >
            <span className={styles.trackIndex}>{index === active && playing ? '◼' : track.index}</span>
            <span className={styles.trackTitle}><b>{track.title}</b><small>{track.titleEn}</small></span>
            <span className={styles.trackScene}>{track.scene}</span>
            <span className={styles.trackAction}>{index === active && playing ? 'PAUSE' : 'PLAY'}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
