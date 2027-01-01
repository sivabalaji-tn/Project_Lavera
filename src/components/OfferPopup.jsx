import { useEffect, useState } from 'react';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import { supabase } from '../lib/supabase.js';
import { offerStyle } from '../lib/offerPresets.js';

export default function OfferPopup() {
  const [offer, setOffer] = useState(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!supabase) return undefined;
    let timer;
    let active = true;
    supabase.from('homepage_offer').select('*').eq('id', 'main').eq('enabled', true).maybeSingle().then(({ data }) => {
      if (!active || !data?.title) return;
      const key = `lavera-offer:${data.updated_at}`;
      try { if (sessionStorage.getItem(key)) return; } catch { /* storage unavailable */ }
      setOffer(data);
      timer = window.setTimeout(() => {
        setOpen(true);
        try { sessionStorage.setItem(key, 'shown'); } catch { /* storage unavailable */ }
      }, 6500);
    });
    return () => { active = false; window.clearTimeout(timer); };
  }, []);
  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => { if (event.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);
  if (!open || !offer) return null;
  return <div className="offer-popup" style={offerStyle(offer.preset)} role="region" aria-label="Lavéra special offer">
    <button className="offer-popup__close" onClick={() => setOpen(false)} aria-label="Close offer"><X size={18} /></button>
    {offer.image_url && <img className="offer-campaign-image" src={offer.image_url} alt="" />}<Sparkles size={22} /><p className="offer-popup__eyebrow">LAVÉRA SPECIAL OFFER</p><h2>{offer.title}</h2><p>{offer.description}</p>
    <a href="#collection" onClick={() => { if (offer.destination !== 'collection') window.dispatchEvent(new CustomEvent('lavera-category', { detail: offer.destination })); setOpen(false); }}>{offer.button_text || 'Explore collection'} <ArrowRight size={16} /></a>
  </div>;
}
