// Páginas públicas do guia (HTML pronto, sem login), sitemap.xml e llms.txt.
// Só lê o que já é público no banco (cadastros aprovados), com a chave pública.
const BASE = 'https://viva-chapada-khaki.vercel.app'
const SB = 'https://zbakjpoymqlmqjhidlqq.supabase.co'
const KEY = 'sb_publishable_nxvhJtjGc4BFPjV5NiZ0jw_ocMPMGsC'
const KINDS = ['Trilhas', 'Cachoeiras', 'Rios', 'Comércios', 'Turismo rural']

const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const slug = x => x.id + '-' + x.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const photo = p => SB + '/storage/v1/object/public/photos/' + p.split('/').map(encodeURIComponent).join('/')
const city = x => x.town.replace(/,\s*BA$/i, '') + ' (BA)'
const money = n => Number(n) ? 'R$ ' + Number(n).toLocaleString('pt-BR') : 'Gratuito'
const date = d => d.slice(0, 10).split('-').reverse().join('/')
const one = t => String(t ?? '').replace(/\s+/g, ' ').trim()

async function get(path) {
  const r = await fetch(SB + '/rest/v1/' + path, { headers: { apikey: KEY } })
  if (!r.ok) throw new Error('supabase ' + r.status)
  return r.json()
}
async function load() {
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Bahia' })
  const [places, events, ratings] = await Promise.all([
    get('places?select=id,kind,name,category,town,price,description,data,photos,created_at&status=eq.approved&order=name'),
    get('events?select=id,name,town,event_date,price,program,data,photos&status=eq.approved&event_date=gte.' + today + '&order=event_date'),
    get('ratings?select=place_id,stars').catch(() => [])])
  return { places, events, ratings }
}

const placePath = p => '/guia/' + slug(p)
const eventPath = e => '/guia/evento-' + slug(e)
const summary = p => `${p.name} é ${p.kind === 'business' ? 'um comércio' : 'um atrativo'} da categoria ${KINDS[p.category]} em ${city(p)}, na Chapada Diamantina. Entrada: ${money(p.price).toLowerCase()}${p.data?.hours ? '. Horário: ' + one(p.data.hours) : ''}.`
const eventSummary = e => `${e.name} é um evento em ${city(e)}, na Chapada Diamantina, no dia ${date(e.event_date)}. Entrada: ${money(e.price).toLowerCase()}.`

function page({ path, title, description, image, ld, body }) {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${BASE + path}">
<meta property="og:type" content="website"><meta property="og:locale" content="pt_BR"><meta property="og:site_name" content="Viva Chapada"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${BASE + path}"><meta property="og:image" content="${esc(image || BASE + '/icon-512.png')}">
<link rel="icon" href="/icon-192.png">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': ld }).replace(/</g, '\\u003c')}</script>
<style>body{margin:0;background:#fffdf8;color:#173f34;font:17px/1.55 Arial,sans-serif}header,main,footer{max-width:720px;margin:auto;padding:16px}header a{font:700 22px Georgia,serif;text-decoration:none;color:#09634d}h1{line-height:1.2;font-size:28px}h2{font-size:20px;margin-top:28px}a{color:#09634d}table{border-collapse:collapse;width:100%}th,td{text-align:left;vertical-align:top;border-bottom:1px solid #e1e8df;padding:8px 6px}img{max-width:100%;border-radius:12px;margin:0 0 10px}.app{display:inline-block;background:#09634d;color:#fff;padding:12px 18px;border-radius:12px;text-decoration:none;font-weight:700}footer{color:#546c65;font-size:14px}</style></head>
<body><header><a href="/guia">Viva Chapada</a></header><main>${body}<p><a class="app" href="/">Abrir o aplicativo</a></p></main>
<footer>Viva Chapada, guia da Chapada Diamantina (Bahia). As informações são enviadas por moradores e empreendedores e passam por análise: confirme horários e preços antes de ir.</footer></body></html>`
}

const crumbs = (name, path) => ({ '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Guia', item: BASE + '/guia' }, { '@type': 'ListItem', position: 2, name, item: BASE + path }] })
const table = rows => '<table>' + rows.filter(r => r[1]).map(([k, v]) => `<tr><th scope="row">${k}</th><td>${v}</td></tr>`).join('') + '</table>'
const gallery = x => (x.photos || []).map((p, i) => `<img src="${esc(photo(p))}" alt="${esc(x.name)}, ${esc(city(x))}, foto ${i + 1}" loading="lazy">`).join('')
const address = x => ({ '@type': 'PostalAddress', streetAddress: x.data?.addr || undefined, addressLocality: x.town.replace(/,\s*BA$/i, ''), addressRegion: 'BA', addressCountry: 'BR' })
const zap = n => { const d = String(n || '').replace(/\D/g, ''); return d.length >= 10 ? `<a href="https://wa.me/${d.length > 11 ? d : '55' + d}" rel="nofollow">${esc(n)}</a>` : '' }

function index({ places, events }) {
  const towns = [...new Set(places.map(city))].sort()
  const description = 'Guia da Chapada Diamantina (BA) com atrativos, comércios e eventos: localização, preço, horário e fotos.'
  const faq = [
    ['O que é o Viva Chapada?', 'É um guia da Chapada Diamantina, na Bahia, com atrativos, comércios e eventos cadastrados por quem vive na região.'],
    ['O Viva Chapada é gratuito?', 'Sim. O guia público pode ser lido sem cadastro, e o aplicativo usa login com conta Google.'],
    ['Como cadastrar um negócio ou lugar?', 'Entre no aplicativo, abra Perfil, depois Colaborador comunitário, e peça a vinculação da conta. A equipe analisa o pedido e cada cadastro.']]
  return page({
    path: '/guia', title: 'Guia da Chapada Diamantina: atrativos e eventos | Viva Chapada', description,
    ld: [{ '@type': 'Organization', '@id': BASE + '/#org', name: 'Viva Chapada', url: BASE + '/', logo: BASE + '/icon-512.png' },
      { '@type': 'WebSite', name: 'Viva Chapada', url: BASE + '/', inLanguage: 'pt-BR', publisher: { '@id': BASE + '/#org' } },
      { '@type': 'ItemList', itemListElement: places.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: BASE + placePath(p) })) }],
    body: `<h1>Guia da Chapada Diamantina</h1><p>O Viva Chapada reúne atrativos, comércios e eventos da Chapada Diamantina, na Bahia, com localização, preço, horário e fotos enviados por moradores e empreendedores.</p>` +
      towns.map(t => `<h2>O que fazer em ${esc(t)}</h2><table><tr><th>Lugar</th><th>Categoria</th><th>Entrada</th></tr>${places.filter(p => city(p) === t).map(p => `<tr><td><a href="${placePath(p)}">${esc(p.name)}</a></td><td>${KINDS[p.category]}</td><td>${money(p.price)}</td></tr>`).join('')}</table>`).join('') +
      (events.length ? '<h2>Próximos eventos</h2><table><tr><th>Evento</th><th>Data</th><th>Cidade</th></tr>' + events.map(e => `<tr><td><a href="${eventPath(e)}">${esc(e.name)}</a></td><td>${date(e.event_date)}</td><td>${esc(city(e))}</td></tr>`).join('') + '</table>' : '') +
      '<h2>Perguntas frequentes</h2>' + faq.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join('')
  })
}

function place(p, ratings) {
  const d = p.data || {}, path = placePath(p), stars = ratings.filter(r => r.place_id === p.id).map(r => r.stars)
  const avg = stars.length ? (stars.reduce((a, b) => a + b, 0) / stars.length).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) : ''
  const geo = d.lat && d.lng ? { '@type': 'GeoCoordinates', latitude: Number(d.lat), longitude: Number(d.lng) } : undefined
  const text = one(d.desc || (p.description !== d.hours ? p.description : ''))
  // telefone só em comércios: em atrativos costuma ser o número pessoal de quem cadastrou
  const phone = p.kind === 'business' ? d.phone : ''
  return page({
    path, title: `${p.name}, ${city(p)}: como chegar, preço e horário | Viva Chapada`, description: summary(p), image: p.photos?.[0] && photo(p.photos[0]),
    ld: [{ '@type': p.kind === 'business' ? 'LocalBusiness' : 'TouristAttraction', name: p.name, url: BASE + path, description: text || summary(p), address: address(p), geo, image: (p.photos || []).map(photo), telephone: phone || undefined, isAccessibleForFree: p.kind === 'business' ? undefined : !Number(p.price) }, crumbs(p.name, path)],
    body: `<h1>${esc(p.name)}</h1><p>${esc(summary(p))}</p>${text ? `<p>${esc(text)}</p>` : ''}<h2>Informações para visitar</h2>` +
      table([['Cidade', esc(city(p))], ['Endereço', esc(d.addr)], ['Categoria', KINDS[p.category]], ['Entrada', money(p.price)], ['Horário', esc(d.hours)], ['Guia', esc(d.guide)], ['Local para banho', d.bath === 'A confirmar' ? '' : esc(d.bath)], ['Sinal de celular', esc(d.signal)], ['Internet', esc(d.web)], ['Cardápio e serviços', esc(d.menu)], ['Observações', esc(d.notes)], ['WhatsApp', zap(phone)],
        ['Coordenadas', geo && `${geo.latitude}, ${geo.longitude} · <a href="https://www.google.com/maps/dir/?api=1&destination=${geo.latitude},${geo.longitude}" rel="nofollow">como chegar</a>`],
        ['Avaliação', avg && `${avg} de 5 (${stars.length} no aplicativo)`], ['Publicado em', date(p.created_at)]]) +
      (p.photos?.length ? '<h2>Fotos</h2>' + gallery(p) : '')
  })
}

function event(e) {
  const d = e.data || {}, path = eventPath(e)
  return page({
    path, title: `${e.name} em ${city(e)}, ${date(e.event_date)} | Viva Chapada`, description: eventSummary(e), image: e.photos?.[0] && photo(e.photos[0]),
    ld: [{ '@type': 'Event', name: e.name, startDate: e.event_date, url: BASE + path, description: eventSummary(e), location: { '@type': 'Place', name: d.addr || city(e), address: address(e) }, image: (e.photos || []).map(photo) }, crumbs(e.name, path)],
    body: `<h1>${esc(e.name)}</h1><p>${esc(eventSummary(e))}</p>` + table([['Data', date(e.event_date)], ['Cidade', esc(city(e))], ['Local', esc(d.addr)], ['Entrada', money(e.price)], ['Programação', esc(e.program).replace(/\n/g, '<br>')], ['Organizador', esc(d.owner)]]) + gallery(e)
  })
}

const sitemap = ({ places, events }) => '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
  ['/guia', ...places.map(placePath), ...events.map(eventPath)].map(p => `<url><loc>${BASE + p}</loc></url>`).join('') + '</urlset>'

const llms = ({ places, events }) => `# Viva Chapada

> Guia da Chapada Diamantina (Bahia, Brasil) com atrativos, comércios e eventos cadastrados por moradores e empreendedores.

## Guia
- [Índice do guia](${BASE}/guia): lista por cidade, eventos e perguntas frequentes

## Lugares
${places.map(p => `- [${one(p.name)}](${BASE + placePath(p)}): ${one(summary(p))}`).join('\n')}
${events.length ? '\n## Próximos eventos\n' + events.map(e => `- [${one(e.name)}](${BASE + eventPath(e)}): ${one(eventSummary(e))}`).join('\n') + '\n' : ''}`

module.exports = async (req, res) => {
  const { searchParams } = new URL(req.url, BASE)
  const f = searchParams.get('f'), s = searchParams.get('s')
  const send = (status, type, body) => {
    res.statusCode = status
    res.setHeader('Content-Type', type + '; charset=utf-8')
    res.setHeader('Cache-Control', status === 200 ? 'public, max-age=0, s-maxage=600, stale-while-revalidate=86400' : 'no-store')
    res.end(body)
  }
  try {
    const data = await load()
    if (f === 'sitemap') return send(200, 'application/xml', sitemap(data))
    if (f === 'llms') return send(200, 'text/plain', llms(data))
    if (!s) return send(200, 'text/html', index(data))
    const p = data.places.find(x => slug(x) === s), e = data.events.find(x => 'evento-' + slug(x) === s)
    if (p) return send(200, 'text/html', place(p, data.ratings))
    if (e) return send(200, 'text/html', event(e))
    send(404, 'text/html', page({ path: '/guia', title: 'Página não encontrada | Viva Chapada', description: 'Página não encontrada.', ld: [], body: '<h1>Página não encontrada</h1><p><a href="/guia">Voltar ao guia</a></p>' }))
  } catch (err) {
    console.error(err)
    send(503, 'text/plain', 'Guia indisponível no momento.')
  }
}
