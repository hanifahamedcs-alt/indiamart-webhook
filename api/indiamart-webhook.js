export default async function handler(req, res) {
  // IndiaMART Push API sends POST JSON; Pull API can be triggered via GET
  const payload = req.method === 'POST' ? req.body : req.query;
  const lead = payload?.RESPONSE || payload || {};

  const product = (lead.QUERY_PRODUCT_NAME || lead.SUBJECT || '').toLowerCase();
  const message = (lead.QUERY_MESSAGE || '').toLowerCase();
  const city = (lead.SENDER_CITY || '').toLowerCase();
  const state = (lead.SENDER_STATE || '').toLowerCase();
  const buyerName = lead.SENDER_NAME || 'Sir/Madam';
  const buyerPhone = (lead.SENDER_MOBILE || '').replace(/\D/g, '');

  const INCLUDE = [
    'roofing', 'durashine', 'shaktee', 'gc sheet', 'gi sheet', 'gp sheet',
    'puf panel', 'ppgl', 'ppgi', 'colour coated', 'color coated', 'kerala tile',
    'gutter', 'ms pipe', 'gi pipe', 'screw', 'ridge', 'flashing', 'agrico', 'crowbar'
  ];
  const EXCLUDE = ['scrap', 'second hand', 'job', 'resume', 'franchise', 'repair only'];
  const TN_CITIES = [
    'tiruchirappalli', 'trichy', 'virudhachalam', 'thanjavur', 'karur',
    'perambalur', 'ariyalur', 'pudukkottai', 'cuddalore', 'namakkal',
    'salem', 'dindigul', 'madurai', 'villupuram', 'kumbakonam'
  ];

  const text = `${product} ${message}`;
  const isExcluded = EXCLUDE.some(w => text.includes(w));
  const isProductMatch = INCLUDE.some(w => text.includes(w));
  const isLocal = state.includes('tamil nadu') || TN_CITIES.some(c => city.includes(c));

  const qualified = !isExcluded && isProductMatch && isLocal;

  // Optional: Forward qualified lead to Google Apps Script Sheet Webhook
  if (qualified && process.env.GSHEET_WEBHOOK_URL) {
    await fetch(process.env.GSHEET_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        timestamp: new Date().toISOString(),
        source: 'IndiaMART Direct',
        buyerName,
        buyerPhone,
        city: lead.SENDER_CITY || '',
        product: lead.QUERY_PRODUCT_NAME || '',
        message: lead.QUERY_MESSAGE || ''
      })
    }).catch(() => {});
  }

  return res.status(200).json({
    status: 'OK',
    qualified,
    whatsappLink: buyerPhone
      ? `https://wa.me/91${buyerPhone.slice(-10)}?text=${encodeURIComponent(
          `Vanakkam ${buyerName}! Thank you for contacting Ahamad & Company (Trichy & Virudhachalam) on IndiaMART regarding ${lead.QUERY_PRODUCT_NAME || 'roofing sheets & steel'}. Please share required thickness (0.45/0.50mm), sheet length & quantity for an immediate best quote.`
        )}`
      : null
  });
}
