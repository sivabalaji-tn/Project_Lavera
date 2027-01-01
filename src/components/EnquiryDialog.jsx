import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, MessageCircle, Sparkles, X } from 'lucide-react';

export default function EnquiryDialog({ product, onClose, onSubmit, sending, status }) {
  const ref = useRef(null);
  const [customerName, setCustomerName] = useState('');
  useEffect(() => {
    const dialog = ref.current;
    if (!product || !dialog) return undefined;
    dialog.showModal();
    return () => dialog.close();
  }, [product]);
  if (!product) return null;
  return <dialog ref={ref} className="enquiry-dialog" onCancel={onClose} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <button className="icon-button enquiry-dialog__close" type="button" onClick={onClose} aria-label="Close enquiry"><X size={20} /></button>
    {status === 'sent' ? <div className="enquiry-success" role="status"><span className="enquiry-success__icon"><Check size={29} /></span><p className="eyebrow">LAVÉRA · ENQUIRY RECEIVED</p><h2>Thank you{customerName ? `, ${customerName}` : ''}!</h2><p>Your enquiry about <strong>{product.name}</strong> is with our team. We’ll contact you soon using the phone number you shared.</p><div className="enquiry-success__reference">Reference · {product.id}</div><button className="enquiry-dialog__submit" onClick={onClose}>Back to product <ArrowRight size={16} /></button></div> : <>
      <div className="enquiry-dialog__header"><span className="enquiry-dialog__icon"><MessageCircle size={20} /></span><div><p className="eyebrow">LAVÉRA · CUSTOMER CARE</p><h2>Enquire about this piece</h2></div></div><p className="enquiry-dialog__intro">Share your details and we’ll get back to you.</p>
      <div className="enquiry-product-summary">{product.images?.[0] ? <img src={product.images[0]} alt="" /> : <span className="enquiry-product-summary__placeholder"><Sparkles size={20} /></span>}<div><strong>{product.name}</strong><span>{product.category} · {product.id}</span></div></div>
      <form className="enquiry-form" onSubmit={(event) => { setCustomerName(new FormData(event.currentTarget).get('name')?.trim() || ''); onSubmit(event); }}>
        <label className="form-field"><span>Your name *</span><input name="name" autoComplete="name" required maxLength={120} placeholder="Your name" /></label>
        <label className="form-field"><span>Phone number *</span><input type="tel" name="phone" autoComplete="tel" required minLength={7} maxLength={25} placeholder="Your phone number" /></label>
        <label className="form-field"><span>Your message</span><textarea name="message" rows="3" maxLength={2000} placeholder="What would you like to know?" /></label>
        <p className="enquiry-privacy">Your details are used to respond to this enquiry.</p>
        <button className="enquiry-dialog__submit" disabled={sending}>{sending ? 'Sending…' : 'Send enquiry'} <ArrowRight size={16} /></button>
        {status && <p className="enquiry-status" role="alert">{status}</p>}
      </form>
    </>}
  </dialog>;
}
