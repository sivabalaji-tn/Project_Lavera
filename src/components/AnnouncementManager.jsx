import { useCallback, useEffect, useState } from 'react';
import { Check, LoaderCircle, Megaphone, Plus, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase.js';

const newAnnouncement = (sortOrder = 10) => ({
  id: crypto.randomUUID(),
  message: '',
  background_color: '#07392c',
  text_color: '#f5e8cf',
  text_effect: 'solid',
  animation_style: 'scroll',
  scroll_speed: 'normal',
  sort_order: sortOrder,
  is_active: true,
});

export default function AnnouncementManager() {
  const [items, setItems] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    setError('');
    const { data, error: queryError } = await supabase
      .from('announcements')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });
    if (queryError) setError(`Could not load announcements. Run supabase/announcements.sql first. ${queryError.message}`);
    else setItems(data || []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const updateItem = (id, field, value, isDraft = false) => {
    const update = (list) => list.map((item) => item.id === id ? { ...item, [field]: value } : item);
    if (isDraft) setDrafts(update);
    else setItems(update);
  };

  const saveItem = async (item, isDraft) => {
    const message = item.message.trim();
    if (!message) { setError('Write announcement text before saving.'); return; }
    setSavingId(item.id);
    setError('');
    setSuccess('');
    const { error: saveError } = await supabase.from('announcements').upsert({ ...item, message });
    setSavingId('');
    if (saveError) { setError(saveError.message); return; }
    if (isDraft) setDrafts((current) => current.filter((draft) => draft.id !== item.id));
    setSuccess('Announcement saved.');
    await load();
  };

  const deleteItem = async (item) => {
    if (!window.confirm(`Delete this announcement?\n\n${item.message}`)) return;
    setError('');
    const { error: deleteError } = await supabase.from('announcements').delete().eq('id', item.id);
    if (deleteError) setError(deleteError.message);
    else {
      setItems((current) => current.filter((entry) => entry.id !== item.id));
      setSuccess('Announcement deleted.');
    }
  };

  const addAnnouncement = () => {
    const highestOrder = [...items, ...drafts].reduce((max, item) => Math.max(max, Number(item.sort_order) || 0), 0);
    setDrafts((current) => [...current, newAnnouncement(highestOrder + 10)]);
    setSuccess('');
  };

  const renderForm = (item, isDraft) => (
    <form className="announcement-editor" key={item.id} onSubmit={(event) => { event.preventDefault(); saveItem(item, isDraft); }}>
      <div className="announcement-editor__top">
        <div><span className="admin-eyebrow">{isDraft ? 'NEW MESSAGE' : `ANNOUNCEMENT · ORDER ${item.sort_order}`}</span><h2>{isDraft ? 'Add an announcement' : 'Edit announcement'}</h2></div>
        <button type="button" className="admin-icon-danger" aria-label="Delete announcement" onClick={() => isDraft ? setDrafts((current) => current.filter((entry) => entry.id !== item.id)) : deleteItem(item)}><Trash2 size={17} /></button>
      </div>
      <label className="announcement-editor__message">Marquee message<textarea required maxLength={180} rows="2" value={item.message} onChange={(event) => updateItem(item.id, 'message', event.target.value, isDraft)} placeholder="e.g. Festive offer — enjoy 15% off selected pieces" /><span>{item.message.length}/180 characters</span></label>
      <div className={`announcement-preview ${item.text_effect === 'rainbow' ? 'announcement-preview--rainbow' : ''}`} style={{ '--preview-background': item.background_color, '--preview-text-color': item.text_color }}><span className="announcement-preview__message">{item.message.trim() || 'Your announcement preview'}</span><span>✦</span></div>
      <div className="announcement-editor__options">
        <label>Background color<span className="announcement-color"><input type="color" value={item.background_color} onChange={(event) => updateItem(item.id, 'background_color', event.target.value, isDraft)} /><code>{item.background_color.toUpperCase()}</code></span></label>
        <label>Text style<select value={item.text_effect} onChange={(event) => updateItem(item.id, 'text_effect', event.target.value, isDraft)}><option value="solid">Single color</option><option value="rainbow">Rainbow</option></select></label>
        {item.text_effect === 'solid' && <label>Text color<span className="announcement-color"><input type="color" value={item.text_color} onChange={(event) => updateItem(item.id, 'text_color', event.target.value, isDraft)} /><code>{item.text_color.toUpperCase()}</code></span></label>}
        <label>Sequence number<input type="number" min="0" step="1" value={item.sort_order} onChange={(event) => updateItem(item.id, 'sort_order', Number(event.target.value), isDraft)} /></label>
      </div>
      <fieldset className="announcement-styles"><legend>Animation style</legend><div className="announcement-style-grid">{[['static','Static','Centered message'],['scroll','Smooth Scroll','Continuous movement'],['shimmer','Gold Shimmer','Sweeping highlight'],['glow','Luxury Glow','Gentle pulse']].map(([id, label, note]) => <button type="button" key={id} aria-pressed={(item.animation_style || 'scroll') === id} onClick={() => updateItem(item.id, 'animation_style', id, isDraft)}><strong>{label}</strong><span>{note}</span></button>)}</div></fieldset>
      <fieldset className="announcement-styles"><legend>Scroll speed</legend><div className="announcement-speed">{['slow','normal','fast'].map((speed) => <button type="button" key={speed} aria-pressed={(item.scroll_speed || 'normal') === speed} onClick={() => updateItem(item.id, 'scroll_speed', speed, isDraft)}>{speed}</button>)}</div></fieldset>
      <div className="announcement-editor__bottom"><label className="announcement-active"><input type="checkbox" checked={item.is_active} onChange={(event) => updateItem(item.id, 'is_active', event.target.checked, isDraft)} /> Show on website</label><button className="admin-primary" type="submit" disabled={savingId === item.id}>{savingId === item.id ? <LoaderCircle className="spin" size={16} /> : <Check size={16} />}{savingId === item.id ? 'Saving…' : 'Save announcement'}</button></div>
    </form>
  );

  return (
    <section className="admin-card admin-announcements">
      <div className="admin-card-heading"><div><span className="admin-eyebrow">PUBLIC WEBSITE</span><h1>Marquee announcements</h1><p>Add as many messages as you need. Active messages scroll in sequence, following their sequence number.</p></div><button className="admin-primary" onClick={addAnnouncement}><Plus size={17} /> Add announcement</button></div>
      <div className="announcement-help"><Megaphone size={17} /><span>Changes appear on the homepage after you save. Rainbow text and custom background/text colors are supported.</span></div>
      {error && <div className="admin-alert">{error}<button onClick={() => setError('')} aria-label="Dismiss error">×</button></div>}
      {success && <p className="announcement-success" role="status">{success}</p>}
      {loading ? <div className="admin-loader"><LoaderCircle className="spin" /> Loading announcements…</div> : <div className="announcement-editor-list">{items.map((item) => renderForm(item, false))}{drafts.map((item) => renderForm(item, true))}{!items.length && !drafts.length && <div className="admin-empty"><Megaphone size={28} /><h2>No announcements yet</h2><p>Add your first offer or message to the homepage marquee.</p></div>}</div>}
    </section>
  );
}
