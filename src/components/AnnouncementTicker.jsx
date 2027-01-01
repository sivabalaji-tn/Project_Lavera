import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';

export default function AnnouncementTicker() {
  const [announcements, setAnnouncements] = useState([]);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!supabase) return undefined;
    let active = true;
    const refresh = async () => {
      const { data, error } = await supabase
        .from('announcements')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true });
      if (!active) return;
      if (error) console.warn('Could not load Lavéra announcements:', error.message);
      else setAnnouncements(data || []);
    };
    refresh();
    const timer = window.setInterval(refresh, 45_000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  const current = announcements[index % Math.max(announcements.length, 1)];
  useEffect(() => {
    if (announcements.length < 2) return undefined;
    const seconds = { slow: 14, normal: 10, fast: 7 }[current?.scroll_speed] || 10;
    const timer = window.setTimeout(() => setIndex((value) => (value + 1) % announcements.length), seconds * 1000);
    return () => window.clearTimeout(timer);
  }, [announcements.length, current?.id, current?.scroll_speed]);

  if (!announcements.length) return null;
  const duration = `${Math.max(12, current.message.length * 0.24)}s`;
  const renderItems = (duplicate = false) => Array.from({ length: current.animation_style === 'static' ? 1 : 8 }, (_, repeat) => ({ ...current, repeat })).map((item) => (
    <span
      className={`announcement-item announcement-item--${item.animation_style || 'scroll'} ${item.text_effect === 'rainbow' ? 'announcement-item--rainbow' : ''}`}
      key={`${duplicate ? 'copy-' : ''}${item.id}-${item.repeat}`}
      aria-hidden={duplicate || item.repeat > 0 ? true : undefined}
      style={{ '--announcement-background': item.background_color, '--announcement-text-color': item.text_color }}
    >
      <span className="announcement-item__message">{item.message}</span>
      <span className="announcement-item__separator" aria-hidden="true">✦</span>
    </span>
  ));

  return (
    <div className={`announcement ${current.animation_style === 'static' ? 'announcement--static' : ''}`} role="region" aria-label="Lavéra announcements">
      <div className="announcement-track" style={{ '--announcement-duration': `calc(${duration} * ${{ slow: 1.5, normal: 1, fast: 0.65 }[current.scroll_speed] || 1})` }}>
        {renderItems()}
        <div className="announcement-track__duplicate" aria-hidden="true">{renderItems(true)}</div>
      </div>
    </div>
  );
}
