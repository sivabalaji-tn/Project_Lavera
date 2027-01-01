import { useEffect, useState } from 'react';
import { Check, Sparkles, Upload } from 'lucide-react';
import { supabase } from '../lib/supabase.js';
import { offerPresets, offerStyle } from '../lib/offerPresets.js';

const initial = { id: 'main', enabled: false, preset: 'emerald', title: '', description: '', image_url: '', button_text: 'Explore collection', destination: 'collection' };

export default function OfferManager() {
  const [offer, setOffer] = useState(initial);
  const [feedback, setFeedback] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.from('homepage_offer').select('*').eq('id', 'main').maybeSingle().then(({ data, error }) => {
      if (!active) return;
      if (error) setFeedback(`Run supabase/workspace_features.sql first. ${error.message}`);
      else if (data) setOffer(data);
      setLoading(false);
    });
    return () => { active = false; };
  }, []);
  const update = (key, value) => setOffer((current) => ({ ...current, [key]: value }));
  const uploadImage = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setFeedback('Choose a JPEG, PNG, WebP or AVIF image up to 5 MB.'); return;
    }
    setUploading(true);
    setFeedback('');
    const path = `campaigns/${crypto.randomUUID()}.${file.type.split('/')[1].replace('jpeg', 'jpg')}`;
    const { error } = await supabase.storage.from('product-images').upload(path, file, { contentType: file.type });
    setUploading(false);
    if (error) { setFeedback(error.message); return; }
    update('image_url', supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl);
    setFeedback('Image uploaded. Publish to show it on the website.');
  };
  const save = async (event) => {
    event.preventDefault();
    if (offer.enabled && !offer.title.trim()) { setFeedback('Add an offer title before publishing.'); return; }
    setSaving(true);
    setFeedback('');
    const { error } = await supabase.from('homepage_offer').upsert({ ...offer, updated_at: new Date().toISOString() });
    setSaving(false);
    setFeedback(error ? error.message : 'Offer settings saved.');
  };
  return <section className="admin-card offer-manager"><div className="admin-card-heading"><div><span className="admin-eyebrow">PUBLIC WEBSITE</span><h1>Homepage offer popup</h1><p>Choose a design, write your offer and publish it to the homepage.</p></div></div>
    {loading ? <p>Loading offer settings…</p> : <form onSubmit={save} className="offer-manager__form">
      <label className="announcement-active"><input type="checkbox" checked={offer.enabled} onChange={(event) => update('enabled', event.target.checked)} /> Enable offer popup</label>
      <h2>Choose a design</h2><div className="offer-presets">{offerPresets.map((preset) => <button type="button" key={preset.id} style={offerStyle(preset.id)} className={`offer-preset ${offer.preset === preset.id ? 'offer-preset--selected' : ''}`} aria-pressed={offer.preset === preset.id} onClick={() => update('preset', preset.id)}><Sparkles size={17} />{preset.name}</button>)}</div>
      <div className="admin-form-grid"><label>Offer title<input maxLength={90} value={offer.title} onChange={(event) => update('title', event.target.value)} placeholder="e.g. Festive favourites" /></label><label>Button text<input maxLength={45} required value={offer.button_text} onChange={(event) => update('button_text', event.target.value)} /></label><label className="admin-form-wide">Offer description<textarea rows="3" maxLength={400} value={offer.description} onChange={(event) => update('description', event.target.value)} /></label><label>Button destination<select value={offer.destination} onChange={(event) => update('destination', event.target.value)}><option value="collection">All collection</option>{['Earrings','Necklaces','Rings','Bracelets'].map((category) => <option key={category}>{category}</option>)}</select></label></div>
      <label className="form-field">Campaign image URL (optional)<input type="url" value={offer.image_url || ''} onChange={(event) => update('image_url', event.target.value)} placeholder="https://…" /></label>
      <label className="offer-upload"><Upload size={16} /> {uploading ? 'Uploading…' : 'Upload campaign image (max 5 MB)'}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploading} onChange={uploadImage} /></label>
      <h2>Live preview</h2><div className="offer-preview" style={offerStyle(offer.preset)}>{offer.image_url && <img className="offer-campaign-image" src={offer.image_url} alt="Campaign preview" />}<span>✦ LAVÉRA SPECIAL OFFER</span><h3>{offer.title || 'Your offer title'}</h3><p>{offer.description || 'Your offer description appears here.'}</p><b>{offer.button_text}</b></div>
      <button className="admin-primary" disabled={saving || uploading}><Check size={16} /> {saving ? 'Saving…' : 'Publish offer settings'}</button>
    </form>}{feedback && <p role="status" className="offer-feedback">{feedback}</p>}
  </section>;
}
