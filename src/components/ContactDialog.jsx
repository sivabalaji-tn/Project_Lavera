import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, MessageCircle, X } from 'lucide-react';

export default function ContactDialog({ categories, onClose, onSubmit, sending, status }) {
  const ref = useRef(null);
  const [name, setName] = useState('');
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return <dialog ref={ref} className="enquiry-dialog" aria-labelledby="contact-dialog-title" onCancel={onClose} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <button className="icon-button enquiry-dialog__close" type="button" onClick={onClose} aria-label="Close contact form"><X size={20} /></button>
    {status === 'sent' ? <div className="enquiry-success" role="status">
      <span className="enquiry-success__icon"><Check size={29} /></span>
      <p className="eyebrow">LAVÉRA · MESSAGE RECEIVED</p>
      <h2 id="contact-dialog-title">Thank you{name ? `, ${name}` : ''}!</h2>
      <p>Your message has reached the Lavéra team. We’ll contact you using the phone number you shared.</p>
      <button className="enquiry-dialog__submit" type="button" onClick={onClose}>Done <ArrowRight size={16} /></button>
    </div> : <>
      <div className="enquiry-dialog__header"><span className="enquiry-dialog__icon"><MessageCircle size={20} /></span><div><p className="eyebrow">LAVÉRA · CUSTOMER CARE</p><h2 id="contact-dialog-title">Get in touch</h2></div></div>
      <p className="enquiry-dialog__intro">Tell us what you need and how quickly you’d like a reply.</p>
      <form className="enquiry-form" onSubmit={(event) => { setName(new FormData(event.currentTarget).get('name')?.trim() || ''); onSubmit(event); }}>
        <label className="form-field"><span>Your name *</span><input name="name" autoComplete="name" required maxLength={120} placeholder="Your name" /></label>
        <label className="form-field"><span>Phone number *</span><input type="tel" name="phone" autoComplete="tel" required minLength={7} maxLength={25} placeholder="Your phone number" /></label>
        <label className="form-field"><span>Product category *</span><select name="category" required defaultValue=""><option value="" disabled>Select a category</option>{categories.map((category) => <option key={category} value={category}>{category}</option>)}</select></label>
        <label className="form-field"><span>Reply priority *</span><select name="priority" required defaultValue="normal"><option value="normal">Normal reply</option><option value="immediate">Immediate reply requested</option></select></label>
        <label className="form-field"><span>Your message *</span><textarea name="message" required rows="3" maxLength={2000} placeholder="How can we help?" /></label>
        <p className="enquiry-privacy">Your details are used to respond to your message. Reply times may vary.</p>
        <button className="enquiry-dialog__submit" disabled={sending}>{sending ? 'Sending…' : 'Send message'} <ArrowRight size={16} /></button>
        {status && <p className="enquiry-status" role="alert">{status}</p>}
      </form>
    </>}
  </dialog>;
}
