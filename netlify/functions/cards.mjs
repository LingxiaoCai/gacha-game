import { getStore } from '@netlify/blobs';

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store'
    }
  });

export default async (req) => {
  try {
    if (req.method === 'GET') {
      const store = getStore({
        name: 'gacha',
        consistency: 'strong'
      });
      return json({
        cards: await store.get('cards', {
          type: 'json'
        })
      });
    }

    if (!['POST', 'PUT'].includes(req.method))
      return json({ error: 'Method not allowed' }, 405);

    if (req.method === 'POST')
      return json({ ok: true });

    const raw = await req.text();

    if (raw.length > 500000)
      return json({ error: 'Too large' }, 413);

    const { cards } = JSON.parse(raw);

    if (
      !Array.isArray(cards) ||
      cards.length > 500 ||
      !cards.every(c =>
        c &&
        typeof c.name === 'string' &&
        c.name.trim() &&
        c.name.length <= 300 &&
        typeof c.desc === 'string' &&
        c.desc.length <= 4000 &&
        ['1', '2', '3', '4', 'H'].includes(c.rarity)
      )
    )
      return json({ error: 'Invalid cards' }, 400);

    const clean = cards.map(c => ({
      name: c.name,
      desc: c.desc,
      rarity: c.rarity,
      trigger: c.rarity !== 'H' && c.trigger === true
    }));

    await getStore({
      name: 'gacha',
      consistency: 'strong'
    }).setJSON('cards', clean);

    return json({ ok: true });
  } catch (e) {
    return json({ error: 'Request failed' }, 500);
  }
};