// Receives the /garden-design photo form and emails it to the address in MAIL_TO.
// Settings (Cloudflare Pages > plant-blog > Settings > Variables and Secrets):
//   CF_ACCOUNT_ID    Cloudflare account ID
//   EMAIL_API_TOKEN  secret; API token that may only send email
//   MAIL_TO          where requests go; must be a verified destination address in Cloudflare
const FROM = { address: 'requests@yardwhim.com', name: 'Yardwhim' };
const MAX_PHOTOS = 6;
const MAX_BYTES = 17 * 1024 * 1024; // the email limit is 25 MiB and base64 adds a third

const SUN = {
  unsure: 'Not sure',
  full: 'Full sun, 6 hours or more',
  part: 'Part sun, 3 to 6 hours',
  shade: 'Mostly shade, under 3 hours',
};

const answer = (status, text) =>
  new Response(text, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });

// The file's first bytes decide its type; the name and type sent with it can say anything.
function photoType(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return ['image/jpeg', 'jpg'];
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return ['image/png', 'png'];
  const text = String.fromCharCode(...bytes.subarray(0, 12));
  if (text.startsWith('RIFF') && text.endsWith('WEBP')) return ['image/webp', 'webp'];
  return null;
}

export async function onRequestPost({ request, env }) {
  if (request.headers.get('Origin') !== new URL(request.url).origin) return answer(403, 'Please use the form on our site.');
  if (Number(request.headers.get('Content-Length')) > MAX_BYTES + 100_000) return answer(413, 'Those photos are too large to send together.');

  let form;
  try {
    form = await request.formData();
  } catch {
    return answer(400, 'We couldn’t read your request.');
  }
  if (form.has('confirm_request')) return answer(400, 'We couldn’t read your request.');

  const read = (name, max) => String(form.get(name) ?? '').trim().slice(0, max);
  const width = Number(read('width', 10));
  const length = Number(read('length', 10));
  const unit = read('unit', 2) === 'm' ? 'm' : 'ft';
  const sun = SUN[read('sun', 10)] ?? SUN.unsure;
  const location = read('location', 120).replace(/\s+/g, ' ');
  const wishes = read('wishes', 1500);
  const email = read('email', 254);
  if (!(width > 0) || !(length > 0) || !location || !wishes || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email)) {
    return answer(400, 'Some details are missing.');
  }

  const files = form.getAll('photos').filter((file) => typeof file !== 'string' && file.size > 0);
  if (files.length < 1 || files.length > MAX_PHOTOS) return answer(400, 'Send between 1 and 6 photos.');
  if (files.reduce((sum, file) => sum + file.size, 0) > MAX_BYTES) return answer(413, 'Those photos are too large to send together.');

  // Written by hand because JSON.stringify would scan megabytes of base64 for nothing,
  // and the free plan allows very little processing time per request.
  const attachments = [];
  for (const file of files) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = photoType(bytes);
    if (!type) return answer(400, 'Photos must be JPG, PNG or WebP.');
    attachments.push(
      `{"filename":"yard-${attachments.length + 1}.${type[1]}","type":"${type[0]}","disposition":"attachment","content":"${bytes.toBase64()}"}`,
    );
  }

  const size = `${width} × ${length} ${unit}`;
  const message = JSON.stringify({
    from: FROM,
    to: env.MAIL_TO,
    reply_to: email,
    subject: `Garden request: ${location}, ${size}`,
    text: [
      `Size: ${size}`,
      `Sun: ${sun}`,
      `Location: ${location}`,
      `Email: ${email}`,
      `Photos: ${files.length}`,
      '',
      'What they would like to do:',
      wishes,
      '',
      'Reply to this email to write to them.',
    ].join('\n'),
  });

  try {
    const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${env.CF_ACCOUNT_ID}/email/sending/send`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.EMAIL_API_TOKEN}`, 'Content-Type': 'application/json' },
      body: `${message.slice(0, -1)},"attachments":[${attachments.join(',')}]}`,
    });
    const { success, errors, result } = await response.json();
    if (!success || !(result.delivered?.length || result.queued?.length)) {
      throw new Error(`HTTP ${response.status} ${JSON.stringify(errors)} bounced: ${result?.permanent_bounces?.length ?? 0}`);
    }
  } catch (error) {
    console.error('Garden request was not emailed:', error.message);
    return answer(502, 'We couldn’t send your request. Please try again.');
  }
  return answer(200, 'We have your photos. We’ll send your plan by email.');
}
