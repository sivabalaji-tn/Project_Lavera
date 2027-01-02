import nodemailer from 'nodemailer';

const categories = new Set(['Earrings', 'Necklaces', 'Rings', 'Bracelets']);
const clean = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

export function renderEnquiryEmail({ name, phone, category, reference, productName, message, priority, price, material, finish }) {
  const e = escapeHtml;
  const row = (label, value) => `<tr><td style="padding:9px 0;color:#66766c;font-size:13px;width:120px;vertical-align:top">${label}</td><td style="padding:9px 0;color:#17392e;font-size:14px;font-weight:600;overflow-wrap:anywhere">${e(value)}</td></tr>`;
  return `<!doctype html><html><body style="margin:0;background:#f2eee3;font-family:Arial,Helvetica,sans-serif;color:#17392e">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f2eee3"><tr><td align="center" style="padding:28px 12px">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#fffdf7;border:1px solid #ded3bb;border-radius:16px;overflow:hidden">
      <tr><td style="background:#07392c;padding:27px 30px;border-bottom:3px solid #c89a4c">
        <div style="color:#e9d6ad;font-family:Georgia,serif;font-size:34px;letter-spacing:2px">Lavéra <span style="font-size:17px">✦</span></div>
        <div style="color:#d5c69e;font-size:10px;letter-spacing:3px;margin-top:5px">SHINE WITH ELEGANCE</div>
      </td></tr>
      <tr><td style="padding:28px 30px 12px">
        <div style="font-size:10px;font-weight:bold;letter-spacing:2px;color:#947037">CUSTOMER CARE · NEW ENQUIRY</div>
        <h1 style="font:normal 29px Georgia,serif;color:#07392c;margin:10px 0">A customer reached out</h1>
        <p style="font-size:14px;line-height:1.6;color:#596b60;margin:0">A new request has been submitted through the Lavéra gallery.</p>
      </td></tr>
      <tr><td style="padding:12px 30px">
        <h2 style="font:normal 21px Georgia,serif;color:#07392c;margin:0 0 5px">Customer details</h2>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0">${row('Name', name)}${row('Phone', phone)}${row('Reply priority', priority === 'immediate' ? 'Immediate reply requested' : 'Normal reply')}</table>
      </td></tr>
      <tr><td style="padding:12px 30px">
        <div style="background:#f2ecdc;border:1px solid #e3d7bd;border-radius:12px;padding:16px 18px">
          <h2 style="font:normal 21px Georgia,serif;color:#07392c;margin:0 0 5px">Product details</h2>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0">${row('Product', productName || 'General enquiry')}${row('Category', category)}${row('Reference', reference)}${price ? row('Listed price', '₹' + Number(price).toLocaleString('en-IN')) : ''}${material ? row('Material', material) : ''}${finish ? row('Finish', finish) : ''}</table>
        </div>
      </td></tr>
      <tr><td style="padding:14px 30px 28px">
        <h2 style="font:normal 21px Georgia,serif;color:#07392c;margin:0 0 10px">Customer message</h2>
        <div style="border-left:3px solid #c89a4c;background:#faf6eb;padding:14px 16px;font-size:14px;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere">${e(message || 'No additional message provided.')}</div>
      </td></tr>
      <tr><td style="background:#07392c;padding:16px 30px;color:#e9d6ad;font-size:11px;line-height:1.6">Lavéra Gallery · Customer enquiry notification<br>View and manage this request in your owner message center.</td></tr>
    </table></td></tr></table></body></html>`;
}

export const handler = async (event) => {
  const respond = (statusCode, body) => ({ statusCode, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, body: JSON.stringify(body) });
  if (event.httpMethod !== 'POST') return respond(405, { error: 'Method not allowed' });
  if ((event.body || '').length > 12000) return respond(413, { error: 'Request too large' });
  let input;
  try { input = JSON.parse(event.body || '{}'); } catch { return respond(400, { error: 'Invalid request' }); }
  if (!input || typeof input !== 'object') return respond(400, { error: 'Invalid request' });
  const details = {
    name: clean(input.name, 120), phone: clean(input.phone, 25),
    category: clean(input.category, 30), reference: clean(input.reference, 100),
    productName: clean(input.productName, 180), message: clean(input.message, 2000),
    price: clean(input.price, 20), material: clean(input.material, 180), finish: clean(input.finish, 180),
    priority: input.priority === 'immediate' ? 'immediate' : 'normal',
  };
  if (!details.name || !/^[+\d ()-]{7,25}$/.test(details.phone) || !categories.has(details.category) || !details.reference) {
    return respond(400, { error: 'Invalid enquiry details' });
  }
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, ENQUIRY_TO_EMAIL } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !ENQUIRY_TO_EMAIL) return respond(503, { error: 'Email is not configured' });
  try {
    const port = Number(SMTP_PORT || 587);
    const transport = nodemailer.createTransport({ host: SMTP_HOST, port, secure: port === 465, auth: { user: SMTP_USER, pass: SMTP_PASS } });
    const text = `Lavéra — New enquiry\nCustomer: ${details.name}\nPhone: ${details.phone}\nPriority: ${details.priority}\nProduct: ${details.productName || 'General enquiry'}\nCategory: ${details.category}\nReference: ${details.reference}\nMessage: ${details.message || 'No additional message'}`;
    await transport.sendMail({
      from: { name: 'Lavéra Gallery', address: SMTP_USER },
      to: ENQUIRY_TO_EMAIL,
      subject: `Lavéra enquiry · ${details.reference.replace(/[\r\n]/g, ' ')}`,
      text, html: renderEnquiryEmail(details),
    });
    return respond(200, { sent: true });
  } catch {
    console.error('Lavéra enquiry email delivery failed.');
    return respond(502, { error: 'Email delivery failed' });
  }
};
