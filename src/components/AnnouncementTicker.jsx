import { useEffect, useRef, useState } from 'react';
import { Pause, Play, ChevronLeft, ChevronRight } from 'lucide-react';
import { supabase } from '../lib/supabase.js';

export default function AnnouncementTicker() {
  const [items, setItems] = useState([]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [repeat, setRepeat] = useState(2);
  const viewport = useRef(null);
  const sample = useRef(null);

  useEffect(() => {
    if (!supabase) return undefined;
    let active = true;
    let pending = false;
    const refresh = async () => {
      if (pending || document.hidden) return;
      pending = true;
      try {
        const { data, error } = await supabase.from('announcements').select('*')
          .eq('is_active', true).order('sort_order').order('created_at');
        if (active && !error) setItems(data || []);
      } finally { pending = false; }
    };
    refresh();
    const timer = window.setInterval(refresh, 120000);
    const onVisible = () => { if (!document.hidden) refresh(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { active = false; window.clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, []);

  const current = items[index % Math.max(items.length, 1)];
  useEffect(() => {
    if (paused || items.length < 2) return undefined;
    const seconds = { slow: 16, normal: 12, fast: 9 }[current?.scroll_speed] || 12;
    const timer = window.setTimeout(() => setIndex((n) => (n + 1) % items.length), seconds * 1000);
    return () => window.clearTimeout(timer);
  }, [paused, items.length, current?.id, current?.scroll_speed]);

  useEffect(() => {
    if (!viewport.current || !sample.current) return undefined;
    const measure = () => {
      const width = sample.current?.getBoundingClientRect().width || 1;
      setRepeat(Math.max(1, Math.ceil(viewport.current.clientWidth / width)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport.current);
    observer.observe(sample.current);
    return () => observer.disconnect();
  }, [current?.id, current?.message]);

  if (!current) return null;
  const isStatic = current.animation_style === 'static';
  const speed = { slow: 24, normal: 40, fast: 62 }[current.scroll_speed] || 40;
  const duration = Math.max(8, (sample.current?.getBoundingClientRect().width || 240) * repeat / speed);
  const group = (duplicate) => <div className="announcement-group" aria-hidden={duplicate || undefined}>
    {Array.from({ length: isStatic ? 1 : repeat }, (_, n) => <span
      ref={!duplicate && n === 0 ? sample : undefined}
      className={`announcement-item announcement-item--${current.animation_style || 'scroll'} ${current.text_effect === 'rainbow' ? 'announcement-item--rainbow' : ''}`}
      key={n} aria-hidden={n > 0 || duplicate || undefined}>
      <span className="announcement-item__message">{current.message}</span><span className="announcement-item__separator" aria-hidden="true">✦</span>
    </span>)}
  </div>;
  const step = (direction) => setIndex((n) => (n + direction + items.length) % items.length);
  return <div className={`announcement ${isStatic ? 'announcement--static' : ''} ${paused ? 'announcement--paused' : ''}`}
    style={{ '--announcement-background': current.background_color || '#07392c', '--announcement-text-color': current.text_color || '#f5e8cf', '--announcement-duration': `${duration}s` }}
    role="region" aria-label="Lavéra announcements">
    <div className="announcement-viewport" ref={viewport}>
      <div className="announcement-track" key={current.id}>{group(false)}{!isStatic && group(true)}</div>
    </div>
    <div className="announcement-controls">
      {items.length > 1 && <button type="button" onClick={() => step(-1)} aria-label="Previous announcement"><ChevronLeft size={15} /></button>}
      <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? 'Resume announcements' : 'Pause announcements'}>{paused ? <Play size={13} /> : <Pause size={13} />}</button>
      {items.length > 1 && <button type="button" onClick={() => step(1)} aria-label="Next announcement"><ChevronRight size={15} /></button>}
    </div>
  </div>;
}
