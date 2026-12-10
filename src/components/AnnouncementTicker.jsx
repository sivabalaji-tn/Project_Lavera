import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';

export default function AnnouncementTicker() {
  const [announcements, setAnnouncements] = useState([]);

  useEffect(() => {
    if (!supabase) return undefined;
    let active = true;
    const refresh = async () => {
      const { data, error } = await supabase
        .from('announcements')
        .select('id, message, background_color, text_color, text_effect, sort_order')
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

  if (!announcements.length) return null;
  const characterCount = announcements.reduce((total, item) => total + item.message.length, 0);
  const duration = `${Math.max(20, characterCount * 0.16 + announcements.length * 2)}s`;
  const renderItems = (duplicate = false) => announcements.map((item) => (
    <span
      className={`announcement-item ${item.text_effect === 'rainbow' ? 'announcement-item--rainbow' : ''}`}
      key={`${duplicate ? 'copy-' : ''}${item.id}`}
      style={{ '--announcement-background': item.background_color, '--announcement-text-color': item.text_color }}
    >
      <span className="announcement-item__message">{item.message}</span>
      <span className="announcement-item__separator" aria-hidden="true">✦</span>
    </span>
  ));

  return (
    <div className="announcement" role="region" aria-label="Lavéra announcements">
      <div className="announcement-track" style={{ '--announcement-duration': duration }}>
        {renderItems()}
        <div className="announcement-track__duplicate" aria-hidden="true">{renderItems(true)}</div>
      </div>
    </div>
  );
}
