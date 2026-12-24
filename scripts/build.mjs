import { readFile, writeFile, mkdir, access, rm, cp } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
export const escape = (value = '') => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
export const validPhone = value => /^[1-9]\d{7,14}$/.test(value || '');
export function contactUrl(content, message) {
  return validPhone(content.whatsapp) ? `https://wa.me/${content.whatsapp}?text=${encodeURIComponent(message || content.messages.general)}` : content.instagram;
}
function url(value) {
  if (!value || !/^https:\/\//.test(value)) throw new Error(`URL HTTPS inválida: ${value}`);
  return escape(new URL(value).href);
}
const icon = (name, className = '') => {
  const paths = {
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    diagonal: '<path d="M6 18 18 6M6 6h12v12"/>',
    down: '<path d="M12 4v16M5 13l7 7 7-7"/>',
    instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
    whatsapp: '<path d="M21 11.5a9 9 0 0 1-13.2 8L3 21l1.5-4.7A9 9 0 1 1 21 11.5Z"/><path d="M8.4 7.5c-.8 0-1.2.8-.9 2.1 1 3.2 3.8 5.9 6.6 6.5 1.1.2 1.9-.5 1.9-1.3l-2.3-1.4-.9.8c-1.4-.6-2.8-2-3.4-3.4l.7-.9Z"/>'
  };
  return `<svg class="icon ${className}" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
};
const lines = text => escape(text).replace(/\n/g, '<br>');
const equipmentSymbol = id => {
  const symbols = {
    'andaimes-tubulares': '<path d="M12 43V5m40 38V5M32 40V8M9 13h46M9 28h46M9 40h46M12 13l20 15 20-15M12 28l20 12 20-12M12 28l20-15 20 15"/><path d="M8 43h8m32 0h8M9 9l42-5m1 9 6-3v25l-6 5"/>',
    'guincho-de-coluna': '<path d="M43 43V5h5v38M36 43h20M12 12h31M19 12 43 5M48 16h5M48 33h5"/><rect x="9" y="12" width="23" height="12" rx="2"/><path d="M15 12v12m11-12v12M32 17h11M18 24v11m0 0v3a4 4 0 0 0 8 0v-2"/><circle cx="10" cy="18" r="3"/>',
    betoneira: '<path d="m19 10 16-4 12 17-13 10-19-10M25 9l14 18M26 32l-7 12m16-13 12 13M15 44h39M42 22l8-3"/><ellipse cx="18" cy="17" rx="6" ry="9" transform="rotate(-23 18 17)"/><circle cx="52" cy="17" r="6"/><path d="M52 11v12m-6-6h12"/><circle cx="47" cy="43" r="4"/>'
  };
  return symbols[id] ? `<svg class="equipment-illustration" width="64" height="48" viewBox="0 0 64 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${symbols[id]}</svg>` : '';
};
const responsiveText = (desktop, mobile) => mobile ? `<span class="desktop-copy">${escape(desktop)}</span><span class="mobile-copy">${escape(mobile)}</span>` : escape(desktop);
// A primeira quebra vale em todas as telas; as seguintes só no mobile.
const heroTitle = text => text.split('\n').map((line, index) => `${index === 0 ? '' : index === 1 ? '<br>' : ' <br class="hero-mobile-break">'}<span class="hero-title-line">${escape(line)}</span>`).join('');
const quoteRoutes = {
  'andaimes-tubulares': { path: 'equipamentos/cotacao-andaime/', template: 'cotacao.html', label: 'andaime tubular' },
  betoneira: { path: 'equipamentos/cotacao-betoneira/', template: 'cotacao-betoneira.html', label: 'betoneira' },
  'guincho-de-coluna': { path: 'equipamentos/cotacao-guincho/', template: 'cotacao-guincho.html', label: 'guincho de coluna', action: 'Solicitar orçamento' }
};
const external = 'target="_blank" rel="noopener noreferrer"';
const brand = c => `<span class="catalog-brand"><img src="assets/franzoi-logo-horizontal-aprovada.png" width="1938" height="811" alt="${escape(c.name)}"></span>`;
const illustration = (c, lazy = false) => `<div class="approved-brand-art"><img src="assets/franzoi-logo-horizontal-aprovada.png" width="1938" height="811" alt="${escape(c.name)}" ${lazy ? 'loading="lazy" decoding="async"' : 'fetchpriority="high"'}></div>`;


// Comunicado temporário apenas na página inicial; 03:00 UTC equivale a 00:00 em Brasília.
const holidayNotice = (contact, hasPhone) => `
    <section id="ferias-coletivas" aria-labelledby="ferias-coletivas-titulo" hidden>
      <div class="container">
        <h2 id="ferias-coletivas-titulo">Comunicado de férias coletivas</h2>
        <p>Informamos aos nossos clientes e parceiros nosso horário especial de final de ano.</p>
        <dl class="ferias-datas">
          <div><dt>14/12/2026</dt><dd>Último dia de atendimento normal.</dd></div>
          <div><dt>15 a 18/12/2026</dt><dd>Férias coletivas a partir de 15/12. Plantão com equipe reduzida e galpão fechado.</dd></div>
          <div><dt>19/12/2026 a 03/01/2027</dt><dd>Férias coletivas, sem plantão.</dd></div>
          <div><dt>04/01/2027</dt><dd>Retorno às atividades normais.</dd></div>
        </dl>
        <p>Antecipe suas locações e programe sua obra!</p>
        ${hasPhone ? `<a class="button button-orange" href="${contact}" ${external}>Fale conosco pelo WhatsApp ${icon('diagonal')}</a>` : ''}
        <p class="ferias-votos"><strong>Boas festas e um próspero 2027!</strong> Agradecemos a confiança e a parceria durante todo o ano.</p>
      </div>
    </section>
    <script>
      (() => {
        const notice = document.getElementById('ferias-coletivas');
        const expiresAt = Date.parse('2027-01-04T00:00:00-03:00');
        let timer;
        const sync = () => {
          clearTimeout(timer);
          const remaining = expiresAt - Date.now();
          notice.hidden = remaining <= 0;
          if (remaining > 0) timer = setTimeout(sync, Math.min(remaining, 86400000));
        };
        sync();
        window.addEventListener('pageshow', sync);
        document.addEventListener('visibilitychange', sync);
      })();
    </script>`;
const holidayStyles = `<style>
    #ferias-coletivas{background:var(--graphite);color:var(--white);border-block-end:3px solid var(--orange);padding-block:clamp(1.25rem,4vw,2.5rem)}
    #ferias-coletivas[hidden]{display:none}
    #ferias-coletivas h2{color:var(--orange);font-size:clamp(1.8rem,4vw,3rem);margin-block-end:.375rem}
    #ferias-coletivas .ferias-datas{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1rem;margin:1.25rem 0}
    #ferias-coletivas .ferias-datas div{border-inline-start:2px solid var(--orange);padding-inline-start:.7rem}
    #ferias-coletivas dt{color:var(--orange);font-weight:700}
    #ferias-coletivas dd{margin:0}
    #ferias-coletivas .button{margin-block:.6rem}
    #ferias-coletivas .ferias-votos{margin-block-start:.4rem}
    @media(max-width:900px){#ferias-coletivas .ferias-datas{grid-template-columns:repeat(2,minmax(0,1fr))}}
    @media(max-width:470px){#ferias-coletivas .ferias-datas{grid-template-columns:1fr;gap:.65rem}}
  </style>`;

export function render(c, { socialExists = false, year = new Date().getFullYear(), publicationAuthorized = false, page = 'home', category = 'andaimes-acessorios' } = {}) {
  const portfolio = page === 'equipment';
  const categoryPath = id => id === 'andaimes-acessorios' ? 'equipamentos/' : `equipamentos/${id}/`;
  const selectedGroup = c.equipmentGroups.find(group => group.id === category);
  if (portfolio && category !== 'todos' && !selectedGroup) throw new Error('Categoria desconhecida');
  const pagePath = portfolio ? categoryPath(category) : '';
  const pageTitle = portfolio ? `${selectedGroup?.name || 'Todos os equipamentos'} | ${c.name}` : c.seo.title;
  const pageDescription = portfolio ? c.equipmentPage.description : c.seo.description;
  const homeLink = target => portfolio ? '/#' + target : '#' + target;
  const hasPhone = validPhone(c.whatsapp);
  if (c.whatsapp && !hasPhone) throw new Error('WhatsApp deve conter de 8 a 15 dígitos em formato internacional, sem sinal de +.');
  if (!c.preview && (!c.domain || (!publicationAuthorized && Object.values(c.confirmed).some(value => value !== true)))) throw new Error('Publicação bloqueada: configure o domínio real e use o build de produção somente com autorização do proprietário.');
  const domain = c.domain ? new URL(c.domain).origin + '/' : '';
  if (domain && !domain.startsWith('https://')) throw new Error('O domínio deve usar https://.');
  const mainContact = url(contactUrl(c));
  const contactLabel = hasPhone ? c.labels.quote : c.labels.instagramContact;
  const phoneDisplay = hasPhone && c.whatsapp.length === 13 && c.whatsapp.startsWith('55') ? `(${c.whatsapp.slice(2,4)}) ${c.whatsapp.slice(4,9)}-${c.whatsapp.slice(9)}` : c.whatsapp;
  const inject = value => escape((c.region ? value : value.replace(', atendendo {region}', '').replace(' em {region}', '')).replaceAll('{region}', c.region));
  const navItems = [...c.navigation];
  if (c.gallery.length) navItems.splice(navItems.length - 1, 0, { label: 'Galeria', target: 'galeria' });
  const nav = navItems.map(item => `<a href="${item.target === 'equipamentos' ? '/equipamentos/' : homeLink(escape(item.target))}"${portfolio && item.target === 'equipamentos' ? ' aria-current="page"' : ''}>${escape(item.label)}</a>`).join('');
  const photoQuoteHint = 'Toque na foto para fazer um orçamento';
  const photoQuoteLink = (item, image) => {
    const photo = item.id === 'guincho-de-coluna' ? `<span class="guincho-photo-frame">${image}</span>` : image;
    const route = quoteRoutes[item.id];
    if (!hasPhone || !route) return photo;
    return `<a class="equipment-photo-quote" href="/${route.path}" aria-label="${photoQuoteHint} de ${route.label}">${photo}<span class="equipment-photo-quote-hint" aria-hidden="true">${photoQuoteHint}</span></a>`;
  };
  const equipmentCards = items => items.map((item, i) => `<article class="equipment-row" id="${escape(item.id)}" data-mobile-order="${escape(item.mobileOrder || i + 1)}"${item.textOnly ? ' data-text-only="true"' : ''}>
    ${items.find(candidate => candidate.category === item.category) === item ? `<span class="equipment-category-anchor" id="${escape(item.category)}" aria-hidden="true"></span>` : ''}
    ${item.textOnly ? '' : `<div class="equipment-media">${items.find(candidate => !candidate.textOnly && candidate.image?.sharpen && (!candidate.image.previewOnly || !publicationAuthorized)) === item ? '<svg class="equipment-image-filter" width="0" height="0" aria-hidden="true" focusable="false"><defs><filter id="equipment-photo-sharpen" color-interpolation-filters="sRGB"><feConvolveMatrix order="3" kernelMatrix="0 -.06 0 -.06 1.24 -.06 0 -.06 0" divisor="1" edgeMode="duplicate" preserveAlpha="true"/></filter></defs></svg>' : ''}${item.image && (!item.image.previewOnly || !publicationAuthorized) ? photoQuoteLink(item, `<img class="equipment-photo" src="${escape(item.image.src)}" alt="${escape(item.image.alt)}" width="${item.image.width}" height="${item.image.height}" loading="lazy" decoding="async">`) : `<div class="equipment-placeholder" aria-label="Foto de ${escape(item.name)} ainda não disponível"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M4 6h4l2-2h4l2 2h4v14H4Z"/><circle cx="12" cy="12" r="4"/></svg><span>Foto em breve</span></div>`}</div>`}
    <div class="equipment-copy">${item.category ? `<span class="equipment-category">${escape(c.equipmentGroups.find(group => group.id === item.category)?.name || item.category)}</span>` : ''}<h3>${responsiveText(item.name, item.mobileName)}</h3><p>${responsiveText(item.description, item.mobileDescription)}</p>${item.quoteOnly ? '<span class="equipment-quote-status">Sob consulta</span>' : ''}${hasPhone && quoteRoutes[item.id] ? `<a class="text-link equipment-quote-link" href="/${quoteRoutes[item.id].path}">${quoteRoutes[item.id].action || 'Solicitar cotação'} ${icon('diagonal')}</a>` : ''}</div>

  </article>`).join('');
  const catalogItems = c.equipmentGroups.flatMap(group => c.equipment.filter(item => item.enabled && item.category === group.id && (category === 'todos' || group.id === category)));
  const groups = `<div class="equipment-list equipment-catalog">${equipmentCards(catalogItems)}</div>`;
  const categoryMessage = selectedGroup ? `Olá! Acessei o site da Franzoi Andaimes e gostaria de consultar a disponibilidade de equipamentos da categoria ${selectedGroup.name}.` : 'Olá! Acessei o catálogo da Franzoi Andaimes e gostaria de consultar a disponibilidade dos equipamentos para locação.';
  const catalogContact = `<div class="catalog-contact-bar"><a href="${url(contactUrl(c, categoryMessage))}" ${external}>${icon(hasPhone ? 'whatsapp' : 'instagram')}<span>${escape(hasPhone ? c.labels.availability : c.labels.instagramContact)}</span>${icon('diagonal')}</a></div>`;
  const portfolioContent = `<section class="equipment portfolio section-pad" id="equipamentos"><div class="portfolio-banner"><div class="container"><a class="text-link portfolio-back" href="/">${escape(c.equipmentPage.back)} ${icon('arrow')}</a><p class="eyebrow">Franzoi Andaimes / Equipamentos</p><h1>${escape(selectedGroup?.name || c.equipmentPage.heading)}</h1><p class="portfolio-description">${escape(c.equipmentPage.description)}</p></div></div><div class="container"><nav class="equipment-group-nav" aria-label="Grupos de equipamentos"><a href="/equipamentos/todos/"${category === 'todos' ? ' aria-current="page"' : ''}>Todos os equipamentos</a>${c.equipmentGroups.map(group => `<a href="/${categoryPath(group.id)}"${category === group.id ? ' aria-current="page"' : ''}>${escape(group.name)}</a>`).join('')}</nav><div id="catalogo">${groups}</div>${catalogContact}</div></section>`;
  const photo = c.images.heroPhoto;
  const heroArt = photo ? `<figure class="hero-photo"><img src="${escape(photo.src)}" alt="${escape(photo.alt)}" width="${photo.width}" height="${photo.height}" fetchpriority="high" decoding="async"></figure>` : `<div class="hero-art" aria-label="Ilustração original da marca Franzoi Andaimes">
    <span class="art-kicker">${escape(c.hero.artLabel)}</span>
    <span class="structure-line structure-one" aria-hidden="true"></span><span class="structure-line structure-two" aria-hidden="true"></span>
    ${illustration(c, false, true)}
    <span class="art-caption">${escape(c.hero.artCaption)}<span aria-hidden="true">+</span></span>
  </div>`;
  const gallery = c.gallery.length ? `<section class="gallery section-pad" id="galeria"><div class="container"><h2>${escape(c.galleryTitle)}</h2><div class="gallery-grid">${c.gallery.map(photo => `<figure><img src="${escape(photo.src)}" alt="${escape(photo.alt)}" width="${photo.width}" height="${photo.height}" loading="lazy" decoding="async">${photo.caption ? `<figcaption>${escape(photo.caption)}</figcaption>` : ''}</figure>`).join('')}</div></div></section>` : '';
  const optionalDetails = `${c.email ? `<div><dt>E-mail</dt><dd><a href="mailto:${escape(c.email)}">${escape(c.email)}</a></dd></div>` : ''}${c.address ? `<div><dt>Endereço</dt><dd>${escape(c.address)}${c.directionsUrl ? `<a class="directions" href="${url(c.directionsUrl)}" ${external}>Como chegar ${icon('diagonal')}</a>` : ''}</dd></div>` : ''}${c.hours ? `<div><dt>Horário de atendimento</dt><dd>${escape(c.hours)}</dd></div>` : ''}`;
  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escape(pageTitle)}</title><meta name="description" content="${escape(pageDescription)}">
  <meta name="robots" content="${c.preview ? 'noindex, nofollow, noarchive' : 'index, follow'}"><meta name="theme-color" content="#F88C41">
  <meta property="og:type" content="website"><meta property="og:locale" content="pt_BR"><meta property="og:site_name" content="${escape(c.name)}">
  <meta property="og:title" content="${escape(pageTitle)}"><meta property="og:description" content="${escape(pageDescription)}">
  <meta name="twitter:card" content="summary"><meta name="twitter:title" content="${escape(pageTitle)}"><meta name="twitter:description" content="${escape(pageDescription)}">
  ${domain ? `<link rel="canonical" href="${escape(domain + pagePath)}"><meta property="og:url" content="${escape(domain + pagePath)}">` : ''}
  ${domain && socialExists ? `<meta property="og:image" content="${escape(new URL(c.images.social, domain).href)}"><meta property="og:image:type" content="image/png"><meta property="og:image:width" content="${escape(c.images.socialWidth)}"><meta property="og:image:height" content="${escape(c.images.socialHeight)}"><meta property="og:image:alt" content="${escape(c.images.socialAlt)}"><meta name="twitter:image" content="${escape(new URL(c.images.social, domain).href)}"><meta name="twitter:image:alt" content="${escape(c.images.socialAlt)}">` : ''}
  <link rel="icon" type="image/x-icon" href="favicon.ico" sizes="16x16 32x32 48x48">
  <link rel="icon" type="image/png" href="assets/favicon-trabalhador-96.png" sizes="96x96">
  <link rel="apple-touch-icon" href="assets/apple-touch-icon-trabalhador.png" sizes="180x180">
  <link rel="preload" href="assets/fonts/barlow-condensed-bold.ttf" as="font" type="font/ttf" crossorigin>
  <link rel="stylesheet" href="styles.css"><script src="app.js" defer></script>${portfolio ? '' : '\n  ' + holidayStyles}
</head>
<body${portfolio ? ' data-page="equipment"' : ' data-page="home"'}${hasPhone ? ' class="has-whatsapp"' : ''}>
  <a class="skip-link" href="#conteudo">${escape(c.labels.skip)}</a>
  <header class="site-header"><div class="container header-inner">
    <a class="brand" href="${homeLink('inicio')}" aria-label="${escape(c.name)} — início">${brand(c)}</a>
    <nav class="main-nav" id="menu-principal" aria-label="Navegação principal">${nav}<a class="mobile-instagram" href="${url(c.instagram)}" ${external}>Instagram ${icon('diagonal')}</a></nav>
    <div class="header-actions"><a class="instagram-icon" href="${url(c.instagram)}" ${external} aria-label="Visitar o Instagram da Franzoi Andaimes">${icon('instagram')}</a><a class="button button-dark header-quote" href="${mainContact}" ${external}>${escape(contactLabel)}${icon('diagonal')}</a></div>
    <button class="menu-toggle" aria-expanded="false" aria-controls="menu-principal" aria-label="${escape(c.labels.menuOpen)}" data-open-label="${escape(c.labels.menuOpen)}" data-close-label="${escape(c.labels.menuClose)}" hidden><span></span><span></span></button>
  </div></header>
  <main id="conteudo">
    ${portfolio ? portfolioContent : `${holidayNotice(mainContact, hasPhone)}
    <section class="hero" id="inicio"><div class="container">
      <div class="hero-grid"><div class="hero-copy"><p class="eyebrow"><span class="label-line" aria-hidden="true"></span>${escape(c.name)}</p><h1>${heroTitle(c.hero.title)}</h1><p class="hero-description">${inject(c.hero.description)}</p><div class="hero-buttons"><a class="button button-dark" href="${mainContact}" ${external}>${escape(contactLabel)}${icon('diagonal')}</a><a class="text-link" href="#equipamentos">${escape(c.labels.equipment)}${icon('down')}</a></div></div>${heroArt}</div>
      <div class="hero-bottom"><span>${escape(c.hero.eyebrow)}</span><a href="#equipamentos">${escape(c.hero.bottomLink)}${icon('down')}</a></div>
    </div></section>
    <section class="equipment-teaser section-pad" id="equipamentos"><div class="container"><div><p class="eyebrow">01 / Equipamentos</p><h2>${escape(c.equipmentTeaser.title)}</h2><p>${escape(c.equipmentTeaser.description)}</p></div><a class="button button-dark" href="/equipamentos/todos/">${escape(c.equipmentTeaser.button)}${icon('diagonal')}</a></div></section>
    <section class="about section-pad" id="sobre"><div class="container about-grid"><div class="about-brand">${illustration(c, true)}</div><div class="about-copy"><p class="eyebrow">${escape(c.about.eyebrow)}</p><h2>${lines(c.about.title)}</h2><p>${inject(c.about.description)}</p><div class="about-caption"><span class="label-line" aria-hidden="true"></span>${escape(c.about.caption)}</div></div></div></section>
    ${gallery}
    <section class="social-strip"><div class="container social-inner"><div class="social-heading">${icon('instagram')}<div><h2>${escape(c.social.title)}</h2><p>${escape(c.social.description)}</p></div></div><a class="button button-outline" href="${url(c.instagram)}" ${external}>${escape(c.labels.instagram)}${icon('diagonal')}</a></div></section>
    `}
    <section class="contact section-pad" id="contato"><div class="container"><p class="eyebrow">${escape(c.contact.eyebrow)}</p><div class="contact-grid"><div><h2>${lines(c.contact.title)}</h2><p class="contact-description">${escape(c.contact.description)}</p><a class="button button-orange" href="${mainContact}" ${external}>${icon(hasPhone ? 'whatsapp' : 'instagram')}${escape(hasPhone ? c.labels.whatsapp : c.labels.instagramContact)}${icon('diagonal')}</a></div><dl class="contact-details">${hasPhone ? `<div><dt>${escape(c.contact.phoneLabel)}</dt><dd><a href="${mainContact}" ${external}>${escape(phoneDisplay)}</a></dd></div>` : ''}${c.region ? `<div><dt>${escape(c.contact.regionLabel)}</dt><dd>${escape(c.region)}</dd></div>` : ''}${optionalDetails}<div><dt>Instagram</dt><dd><a href="${url(c.instagram)}" ${external}>${escape(c.instagramHandle)}${icon('diagonal')}</a></dd></div></dl></div></div></section>
  </main>
  <footer class="site-footer"><div class="container"><div class="footer-top"><a class="footer-brand" href="${homeLink('inicio')}">${escape(c.name)}</a><nav aria-label="Links do rodapé">${nav}<a href="${url(c.instagram)}" ${external}>Instagram</a></nav></div><div class="footer-bottom"><p>© <span data-year>${year}</span> ${escape(c.name)}. ${escape(c.footer.rights)}</p><a href="${homeLink('inicio')}">${escape(c.labels.backToTop)}${icon('diagonal')}</a></div></div></footer>
  ${hasPhone ? `<aside class="floating-contact" aria-label="Contato rápido"><a href="${mainContact}" ${external} aria-label="Falar com a Franzoi Andaimes no WhatsApp">${icon('whatsapp')}<span>WhatsApp</span></a></aside>` : ''}
</body></html>`.replace(/((?:src|srcset|href)=")((?:assets\/|styles\.css|app\.js|favicon\.ico)[^" ]*)(")/g, '$1/$2$3').replace(/[ \t]+$/gm, '');
}

async function build() {
  const c = JSON.parse(await readFile(path.join(root, 'src/content.json'), 'utf8'));
  const production = process.argv.includes('--production');
  const wixPreview = process.argv.includes('--wix-preview');
  if (production && wixPreview) throw new Error('Escolha produção ou prévia Wix, nunca ambos.');
  // O proprietário autorizou publicar o conteúdo atual em andaimesfranzoi.com.
  // A opção explícita gera outro diretório; a prévia local continua sem indexação.
  if (production) c.preview = false;
  if (wixPreview) c.preview = true;
  const outputName = production ? 'build' : wixPreview ? 'wix-preview' : 'dist';
  const out = path.join(root, outputName);
  await mkdir(out, { recursive: true });
  if (production || wixPreview) {
    for (const name of ['assets', 'styles.css', 'app.js', 'favicon.ico']) {
      await cp(path.join(root, 'dist', name), path.join(out, name), { recursive: true });
    }
  }
  const socialExists = await access(path.join(out, c.images.social)).then(() => true).catch(() => false);
  await writeFile(path.join(out, 'index.html'), render(c, { socialExists, publicationAuthorized: production }));
  await mkdir(path.join(out, 'equipamentos'), {recursive:true});
  await writeFile(path.join(out, 'equipamentos/index.html'), render(c, {socialExists, publicationAuthorized:production, page:'equipment'}));
  for (const category of [...c.equipmentGroups.slice(1).map(group => group.id), 'todos']) {
    await mkdir(path.join(out, 'equipamentos', category), {recursive:true});
    await writeFile(path.join(out, 'equipamentos', category, 'index.html'), render(c, {socialExists, publicationAuthorized:production, page:'equipment', category}));
  }
  if (validPhone(c.whatsapp)) for (const {path: quotePath, template} of Object.values(quoteRoutes)) {
    const quote = await readFile(path.join(root, 'src', template), 'utf8');
    await mkdir(path.join(out, quotePath), { recursive: true });
    await writeFile(path.join(out, quotePath, 'index.html'), quote
      .replace('__ROBOTS__', c.preview ? 'noindex, nofollow, noarchive' : 'index, follow')
      .replace('__CANONICAL__', escape(new URL(quotePath, c.domain).href))
      .replaceAll('__CONTACT__', url(contactUrl(c))));
  }
  const sitemapPath = path.join(out, 'sitemap.xml');
  await writeFile(path.join(out, 'robots.txt'), c.preview ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\nSitemap: ${new URL('sitemap.xml', c.domain).href}\n`);
  if (!production && !wixPreview) await writeFile(path.join(out, '_headers'), `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n${c.preview ? '  X-Robots-Tag: noindex, nofollow, noarchive\n' : ''}`);
  // Wix Headless Drop rejeita arquivos sem uma extensão suportada.
  // Redirecionamentos e cabeçalhos devem ser configurados/validados no Wix.
  else await rm(path.join(out, '_headers'), { force: true });
  if (c.domain) await writeFile(sitemapPath, `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${escape(new URL(c.domain).origin + '/')}</loc></url><url><loc>${escape(new URL('equipamentos/', c.domain).href)}</loc></url>${[...c.equipmentGroups.slice(1).map(group => group.id), 'todos'].map(id => `<url><loc>${escape(new URL('equipamentos/' + id + '/', c.domain).href)}</loc></url>`).join('')}</urlset>`);
  else await rm(sitemapPath, { force: true });
  console.log(`Site gerado em ${outputName}/. Modo: ${c.preview ? 'prévia sem indexação' : 'produção autorizada, aguardando publicação'}. WhatsApp: ${validPhone(c.whatsapp) ? 'configurado' : 'alternativa Instagram'}.`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await build();
