import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, X } from 'lucide-react';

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
    {status === 'sent' ? <div className="enquiry-success" role="status"><span className="enquiry-success__icon"><Check size={27} /></span><p className="eyebrow">MESSAGE RECEIVED</p><h2>Thank you{customerName ? `, ${customerName}` : ''}!</h2><p>Your enquiry has been sent to Lavéra. Our team will contact you soon.</p><button className="detail-enquire" onClick={onClose}>Continue exploring <ArrowRight size={16} /></button></div> : <>
      <p className="eyebrow">LAVÉRA · CUSTOMER CARE</p><h2>Enquire about this piece</h2><p className="enquiry-dialog__intro">Share your details and we’ll get back to you.</p>
      <div className="enquiry-product-summary">{product.images?.[0] && <img src={product.images[0]} alt="" />}<div><strong>{product.name}</strong><span>{product.category} · {product.id}</span></div></div>
      <form className="enquiry-form" onSubmit={(event) => { setCustomerName(new FormData(event.currentTarget).get('name')?.trim() || ''); onSubmit(event); }}>
        <label className="form-field"><span>Your name *</span><input name="name" autoComplete="name" required maxLength={120} placeholder="Your name" /></label>
        <label className="form-field"><span>Phone number *</span><input type="tel" name="phone" autoComplete="tel" required minLength={7} maxLength={25} placeholder="Your phone number" /></label>
        <label className="form-field"><span>Your message</span><textarea name="message" rows="3" maxLength={2000} placeholder="What would you like to know?" /></label>
        <p className="enquiry-privacy">Your details are used to respond to this enquiry.</p>
        <button className="enquiry-submit" disabled={sending}>{sending ? 'Sending…' : 'Send enquiry'} <ArrowRight size={16} /></button>
        {status && <p className="enquiry-status" role="alert">{status}</p>}
      </form>
    </>}
  </dialog>;
}
