import { useEffect, useState } from 'react';
import { Clock, Gem, Inbox, Eye, Sparkles } from 'lucide-react';

function dayKey(date) { return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`; }

export default function OwnerWorkspace({ email, products, enquiries, totalViews, onNavigate }) {
  const [now, setNow] = useState(() => new Date());
  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState(false);
  const day = dayKey(now);
  useEffect(() => { const timer = window.setInterval(() => setNow(new Date()), 1000); return () => window.clearInterval(timer); }, []);
  useEffect(() => {
    let active = true;
    const key = `lavera-daily-quote:${day}`;
    try {
      const cached = JSON.parse(localStorage.getItem(key) || 'null');
      if (cached?.quote) { setQuote(cached); return undefined; }
    } catch { /* storage unavailable */ }
    fetch('https://dummyjson.com/quotes/random').then((response) => {
      if (!response.ok) throw new Error('Quote unavailable');
      return response.json();
    }).then((data) => {
      if (!active) return;
      if (!data.quote) throw new Error('Quote unavailable');
      setQuote(data); setQuoteError(false);
      try { localStorage.setItem(key, JSON.stringify(data)); } catch { /* storage unavailable */ }
    }).catch(() => { if (active) setQuoteError(true); });
    return () => { active = false; };
  }, [day]);
  const newCount = enquiries.filter((item) => item.status === 'new').length;
  return <section className="owner-workspace">
    <div className="workspace-hero"><div><p className="admin-eyebrow">LAVÉRA OWNER WORKSPACE</p><h1>Welcome, Lavanya Priya M <span>✦</span></h1><p>Your daily studio overview for Lavéra.</p></div><div className="workspace-clock"><Clock size={21} /><div><strong>{now.toLocaleTimeString('en-IN', { hour12: true })}</strong><span>{now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span></div></div></div>
    <div className="workspace-grid"><article className="admin-card workspace-profile"><span className="admin-eyebrow">BUSINESS PROFILE</span><h2>Lavéra Studio</h2><dl><div><dt>Business owner</dt><dd>Lavanya Priya M</dd></div><div><dt>Website</dt><dd><a href="/" target="_blank" rel="noreferrer">Lavéra Gallery ↗</a></dd></div><div><dt>Signed in as</dt><dd>{email}</dd></div><div><dt>Local time zone</dt><dd>{Intl.DateTimeFormat().resolvedOptions().timeZone}</dd></div></dl></article>
      <article className="admin-card workspace-quote"><Sparkles size={22} /><span className="admin-eyebrow">DAILY QUOTE</span>{quote ? <><blockquote>“{quote.quote}”</blockquote><p>— {quote.author || 'Unknown author'}</p></> : <p>{quoteError ? 'Daily quote is temporarily unavailable. Refresh to try again.' : 'Fetching today’s quote…'}</p>}</article></div>
    <div className="workspace-shortcuts"><button onClick={() => onNavigate('products')}><Gem size={19} /> {products.length} products <span>Manage →</span></button><button onClick={() => onNavigate('enquiries')}><Inbox size={19} /> {newCount} new enquiries <span>Open inbox →</span></button><button onClick={() => onNavigate('offers')}><Eye size={19} /> {totalViews.toLocaleString('en-IN')} views <span>Manage offers →</span></button></div>
  </section>;
}
