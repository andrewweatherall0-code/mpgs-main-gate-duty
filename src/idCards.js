/**
 * MPGS: Main Gate Duty — Defence Animal Training Regiment (DATR) Melton Mowbray
 * File: src/idCards.js
 *
 * Authentic UK credential renderers (MOD Form 90, Post-2015 UK DVLA Photocard
 * Driving Licence with numbered items 1-9 & tilting MLI lens, and DATR Remount
 * Barracks Contractor/Visitor Pass) with stylized SVG character portraits,
 * 3D flip-card reverse faces, CSS 3D perspective tilt, holographic sheen,
 * UV watermark inspection across all 3 card types, and Focus Boost highlights.
 */

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .map((n) => n[0] || '')
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function hashStr(str = '') {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Stylized vector character portrait generator matching driver role, uniform,
 * headgear, facial features, and forgery tell marks.
 */
function renderPortraitSVG(name, accentColor = '#334155', isBAndW = false, scenario = null) {
  const seed = hashStr(`${scenario?.id || ''}:${name}`);
  const role = `${scenario?.driver?.role || ''} ${scenario?.driver?.serviceBranch || ''}`;
  const cardType = scenario?.idCard?.type || 'MOD90';
  const isTampered = Boolean(scenario?.idCard?.tampered && cardType === 'MOD90');
  const isFemale = /Helena|Chloe|Sarah|Emma|Laura|Hannah|Kate|Claire/i.test(name);
  const isContractor = /Contractor|Delivery|Drainage|Engineer|Subcontractor|Cleaning|Feed/i.test(role);
  const isMilitary = cardType === 'MOD90' && !isTampered;
  const isVip = /Al-Mansoor|Protocol|Liaison/i.test(`${name} ${role}`);
  const hasGlasses = /Pettigrew|Pendelton/i.test(name) || (!isMilitary && seed % 4 === 0);
  const hasBeard = /Al-Mansoor|MacRae|Higgins/i.test(name) || (!isFemale && !isMilitary && seed % 5 === 1);
  const hasHardHat = isContractor && !/Pettigrew|Vance/i.test(name) && seed % 2 === 0;
  const hasFlatCap = /Oldfield|Finch|Vance/i.test(name) && !hasHardHat;

  const skinPalette = isBAndW
    ? ['#d8d8d8', '#c6c6c6', '#b5b5b5']
    : ['#f1c9a5', '#e4b38b', '#c6906a', '#a56f4c'];
  const skin = isTampered ? '#9ca3af' : skinPalette[seed % skinPalette.length];

  const hairPalette = isBAndW
    ? ['#1f2937', '#374151', '#4b5563', '#6b7280']
    : ['#27211d', '#4a3525', '#6b4f35', '#52525b', '#1e1b18'];
  const hair = hairPalette[(seed >> 3) % hairPalette.length];

  const bgTop = isBAndW ? '#cbd5e1' : isVip ? '#d7e3ee' : '#e2e8f0';
  const bgBot = isBAndW ? '#94a3b8' : isContractor ? '#94a3b8' : '#b8c4d0';
  const uniformColor = isTampered
    ? '#1f2937'
    : isMilitary
      ? '#4b563c'
      : isContractor
        ? '#eab308'
        : isVip
          ? '#1e3a5f'
          : accentColor;
  const collarColor = isMilitary ? '#3b442e' : isContractor ? '#334155' : '#f8fafc';
  const uid = `${hashStr(name).toString(36)}_${seed % 97}`;

  const eyebrows = isTampered
    ? '<path d="M23 31l7 2M41 31l-7 2" stroke="#111827" stroke-width="1.8" stroke-linecap="round"/>'
    : seed % 3 === 0
      ? '<path d="M22 30q4-2 8 0M34 30q4-2 8 0" stroke="#1f2937" stroke-width="1.5" fill="none" stroke-linecap="round"/>'
      : '<path d="M23 31h6M35 31h6" stroke="#1f2937" stroke-width="1.4" stroke-linecap="round"/>';

  const eyes = isTampered
    ? '<circle cx="26.5" cy="35" r="1.4" fill="#111827"/><circle cx="37.5" cy="35" r="1.4" fill="#111827"/>'
    : '<circle cx="26.5" cy="34.5" r="1.7" fill="#111827"/><circle cx="37.5" cy="34.5" r="1.7" fill="#111827"/>';

  const mouth = isTampered
    ? '<path d="M27 46h10" stroke="#111827" stroke-width="1.5" stroke-linecap="round"/>'
    : seed % 2 === 0
      ? '<path d="M27 45q5 3 10 0" fill="none" stroke="#475569" stroke-width="1.4" stroke-linecap="round"/>'
      : '<path d="M27 46q5 1 10 0" fill="none" stroke="#475569" stroke-width="1.4" stroke-linecap="round"/>';

  const beardSvg = hasBeard
    ? `<path d="M21 39c0 8 4 12 11 12s11-4 11-12c-2 4-5 6-11 6s-9-2-11-6z" fill="${hair}" opacity="0.88"/>`
    : '';

  const glassesSvg = hasGlasses
    ? `<rect x="22" y="31.5" width="9" height="6" rx="1.5" fill="none" stroke="#111827" stroke-width="1.2"/>
       <rect x="33" y="31.5" width="9" height="6" rx="1.5" fill="none" stroke="#111827" stroke-width="1.2"/>
       <line x1="31" y1="34" x2="33" y2="34" stroke="#111827" stroke-width="1.2"/>`
    : '';

  let headgearSvg = '';
  if (isTampered) {
    // Dark hood + crooked forged photo overlay corner tape
    headgearSvg = `
      <path d="M13 38C13 18 21 10 32 10s19 8 19 28c-4-12-9-17-19-17s-15 5-19 17z" fill="#111827" opacity="0.92"/>
      <polygon points="0,0 16,0 0,16" fill="#facc15" opacity="0.38"/>
      <polygon points="64,78 48,78 64,62" fill="#facc15" opacity="0.38"/>
    `;
  } else if (isMilitary && !isFemale) {
    // RAVC green beret with gold cap badge
    headgearSvg = `
      <path d="M17 26c1-11 9-14 19-13 9 1 13 6 12 13-6-3-22-3-31 0z" fill="#2d4732"/>
      <path d="M18 25c9-2 21-2 29 0v2.5c-9-2-20-2-29 0z" fill="#1b2b1e"/>
      <circle cx="24" cy="20" r="2.6" fill="#eab308" stroke="#fef08a" stroke-width="0.6"/>
    `;
  } else if (isFemale) {
    // Smart pulled-back hair + subtle officer beret flash
    headgearSvg = `
      <circle cx="32" cy="14" r="7" fill="${hair}"/>
      <path d="M19 33c-1-12 5-18 13-18s14 6 13 18c-3-9-7-12-13-12s-10 3-13 12z" fill="${hair}"/>
    `;
  } else if (hasHardHat) {
    headgearSvg = `
      <path d="M16 25c0-10 7-15 16-15s16 5 16 15z" fill="#facc15" stroke="#a16207" stroke-width="0.9"/>
      <rect x="13" y="24" width="38" height="3.2" rx="1.5" fill="#eab308"/>
      <rect x="30" y="10" width="4" height="14" rx="1" fill="#fef08a" opacity="0.55"/>
    `;
  } else if (hasFlatCap) {
    headgearSvg = `
      <path d="M16 25c2-9 9-12 17-12 9 0 15 4 15 12z" fill="#334155"/>
      <path d="M15 24.5h34l-3 3H18z" fill="#1e293b"/>
    `;
  } else {
    headgearSvg = `
      <path d="M19 29c0-10 5-15 13-15s13 5 13 15c-2-7-7-9-13-9s-11 2-13 9z" fill="${hair}"/>
    `;
  }

  const uniformTrim = isMilitary
    ? `<rect x="15" y="60" width="5" height="9" rx="1" fill="#2d3822" stroke="#eab308" stroke-width="0.7"/>
       <rect x="44" y="60" width="5" height="9" rx="1" fill="#2d3822" stroke="#eab308" stroke-width="0.7"/>
       <path d="M25 56l7 10 7-10" fill="none" stroke="${collarColor}" stroke-width="2.4"/>`
    : isContractor
      ? `<rect x="19" y="56" width="4" height="22" fill="#e2e8f0" opacity="0.88"/>
         <rect x="41" y="56" width="4" height="22" fill="#e2e8f0" opacity="0.88"/>
         <rect x="12" y="67" width="40" height="3.5" fill="#e2e8f0" opacity="0.85"/>`
      : `<polygon points="26,56 32,70 38,56" fill="#f8fafc"/>
         <polygon points="30.5,58 33.5,58 34,74 32,77 30,74" fill="${isVip ? '#b91c1c' : '#334155'}"/>`;

  return `
    <div class="uk-portrait-fallback" style="background:${bgTop};">
      <svg viewBox="0 0 64 78" width="100%" height="100%" aria-hidden="true">
        <defs>
          <linearGradient id="pbg-${uid}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${bgTop}"/>
            <stop offset="100%" stop-color="${bgBot}"/>
          </linearGradient>
        </defs>
        <rect width="64" height="78" fill="url(#pbg-${uid})"/>
        <!-- Shoulders & Uniform -->
        <path d="M6 78 C7 58, 17 54, 32 54 C47 54, 57 58, 58 78 Z" fill="${uniformColor}"/>
        ${uniformTrim}
        <!-- Neck -->
        <rect x="26" y="45" width="12" height="12" rx="4" fill="${skin}"/>
        <path d="M26 49c3 2.5 9 2.5 12 0v3c-3 2-9 2-12 0z" fill="#000" opacity="0.1"/>
        <!-- Ears -->
        <circle cx="19.5" cy="36" r="3" fill="${skin}"/>
        <circle cx="44.5" cy="36" r="3" fill="${skin}"/>
        <!-- Head -->
        <ellipse cx="32" cy="34" rx="12.5" ry="15.5" fill="${skin}"/>
        ${beardSvg}
        ${eyebrows}
        ${eyes}
        ${glassesSvg}
        <!-- Nose -->
        <path d="M32 35l-1.5 6h3" fill="none" stroke="#000" stroke-opacity="0.22" stroke-width="1.2" stroke-linecap="round"/>
        ${mouth}
        ${headgearSvg}
      </svg>
    </div>
  `;
}

function renderBarcodeSVG(seedString) {
  const bars = [];
  const str = String(seedString || '25194821');
  const seed = str.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  for (let i = 0; i < 44; i++) {
    const r = Math.sin(seed + i * 9.73) * 10000;
    const frac = r - Math.floor(r);
    if (frac >= 0.2 || i === 0 || i === 43) {
      const w = frac > 0.66 ? 2.6 : 1.1;
      bars.push(`<rect x="${(i * 3.4).toFixed(1)}" y="0" width="${w}" height="18" fill="#0f172a"/>`);
    }
  }
  return `<svg viewBox="0 0 152 18" class="uk-barcode-svg" aria-hidden="true">${bars.join('')}</svg>`;
}

function renderSignatureSVG(name = 'Holder') {
  const clean = escapeHtml(name.split(/\s+/).slice(-1)[0] || 'Holder');
  return `
    <svg viewBox="0 0 110 22" class="dvla-sig-svg" aria-hidden="true">
      <path d="M6 16 Q 18 4, 28 14 T 52 12 T 78 14 T 102 9" fill="none" stroke="#1e293b" stroke-width="1.3" stroke-linecap="round"/>
      <text x="10" y="17" font-family="Georgia, serif" font-style="italic" font-size="11" fill="#0f172a" opacity="0.82">${clean}</text>
    </svg>
  `;
}

/**
 * Helper to create a DOM element from HTML string and wire safe portrait fallbacks.
 */
function htmlToElement(html, portraitUrl, fallbackName, isBAndW = false, scenario = null) {
  const template = document.createElement('template');
  template.innerHTML = html.trim();
  const el = template.content.firstElementChild;

  if (portraitUrl && window.__MPGS_CUSTOM_PORTRAITS__ === true) {
    const slot = el.querySelector('[data-portrait-slot]');
    if (slot) {
      const img = document.createElement('img');
      img.src = portraitUrl;
      img.alt = fallbackName;
      img.className = 'uk-portrait-img';
      img.addEventListener('error', () => {
        slot.innerHTML = renderPortraitSVG(fallbackName, '#334155', isBAndW, scenario);
      });
      slot.innerHTML = '';
      slot.appendChild(img);
    }
  }
  return el;
}

/**
 * 1. MOD Form 90 (Armed Forces Identity Card) — Front & Reverse
 */
export function renderMOD90(scenario, options = {}) {
  const { driver, idCard } = scenario;
  const rank = escapeHtml(idCard.rank || 'Pte');
  const surname = escapeHtml(driver.surname || idCard.nameOnCard || 'UNKNOWN');
  const forename = escapeHtml(driver.firstNames || '');
  const serviceNumber = escapeHtml(idCard.number || '25000000');
  const serviceBranch = escapeHtml(driver.serviceBranch || 'BRITISH ARMY');
  const bloodGroup = escapeHtml(driver.bloodGroup || 'O POS');
  const expiry = escapeHtml(idCard.expiryDate || '01/01/2027');
  const isTampered = Boolean(idCard.tampered);
  const isExpired = Boolean(idCard.expired);
  const focusBoost = Boolean(options.focusBoost);

  const anomalyExpiryClass = focusBoost && isExpired ? 'focus-anomaly' : '';
  const anomalyTamperClass = focusBoost && isTampered ? 'focus-anomaly' : '';
  const uvClass = options.uvActive ? 'uv-active' : '';
  const flipClass = options.flipped ? 'is-flipped' : '';
  const fullName = `${rank} ${surname}`;
  const base = import.meta.env.BASE_URL || './';
  const portraitUrl = driver.portrait ? `${base}textures/portraits/${driver.portrait}` : null;

  const mrzLine1 = isTampered
    ? 'ERR&lt;&lt;FORGED&lt;&lt;0000&lt;&lt;MOD90&lt;INVALID'
    : `IDGBR${serviceNumber}&lt;&lt;&lt;&lt;DATR&lt;&lt;UK`;
  const mrzLine2 = isTampered
    ? '0000000X0000000GBR&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;00'
    : `${serviceNumber.slice(0, 6)}M${expiry.slice(-2)}${expiry.slice(3, 5)}GBR&lt;&lt;&lt;&lt;&lt;90`;

  const html = `
    <div class="uk-id-card mod90-card ${uvClass} ${flipClass} ${isTampered ? 'is-tampered' : ''}" data-card-type="MOD90">
      <div class="uk-card-inner">
        <!-- FRONT FACE -->
        <div class="uk-card-face uk-card-front">
          <svg class="card-guilloche" viewBox="0 0 340 214" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <pattern id="mod90-wave" width="34" height="22" patternUnits="userSpaceOnUse">
                <path d="M0 11 Q8.5 1 17 11 T34 11" fill="none" stroke="#334155" stroke-width="0.7"/>
                <path d="M0 15 Q8.5 25 17 15 T34 15" fill="none" stroke="#475569" stroke-width="0.5"/>
              </pattern>
            </defs>
            <rect width="340" height="214" fill="url(#mod90-wave)"/>
          </svg>

          <div class="uv-overlay-layer ${anomalyTamperClass}" aria-hidden="true">
            ${
              isTampered
                ? '<span class="uv-forged-alert">UV SEAL MISSING / TAMPERED</span>'
                : '<span class="uv-authentic-stamp">CROWN MOD90 • AUTHENTIC UV • UK ARMED FORCES</span>'
            }
          </div>

          <div class="mod90-header">
            <div class="mod90-crest-group">
              <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2L4 6v6c0 5.4 3.7 10.4 8 11.7 4.3-1.3 8-6.3 8-11.7V6l-8-4z" fill="#0f172a" stroke="#eab308" stroke-width="1.3"/>
                <path d="M12 6v12M8 10l8 4M16 10l-8 4" stroke="#f8fafc" stroke-width="1.1"/>
                <circle cx="12" cy="7.5" r="1.7" fill="#facc15"/>
              </svg>
              <div>
                <div class="mod90-title">MINISTRY OF DEFENCE</div>
                <div class="mod90-subtitle">ARMED FORCES IDENTITY CARD</div>
              </div>
            </div>
            <div class="mod90-form-tag">MOD FORM 90</div>
          </div>

          <div class="mod90-body">
            <div class="mod90-left">
              <div class="mod90-photo-wrap ${anomalyTamperClass}" data-portrait-slot>
                ${renderPortraitSVG(driver.name || fullName, '#3b4a38', true, scenario)}
              </div>
              <div class="mod90-ghost-badge" aria-hidden="true">${escapeHtml(getInitials(driver.name || fullName))}</div>
            </div>

            <div class="mod90-fields">
              <div class="mod90-top-row">
                <div>
                  <div class="card-micro-label">SERVICE / CORPS</div>
                  <div class="mod90-branch">${serviceBranch}</div>
                </div>
                <div class="mod90-chip" title="Smart Foil Contact" aria-hidden="true">
                  <span></span><span></span>
                </div>
              </div>

              <div class="mod90-name-block">
                <div class="card-micro-label">RANK &amp; SURNAME / FORENAME</div>
                <div class="mod90-name">${rank} ${surname}${forename ? `, ${forename}` : ''}</div>
              </div>

              <div class="mod90-meta-grid">
                <div>
                  <div class="card-micro-label">SERVICE NO.</div>
                  <div class="mod90-mono">${serviceNumber}</div>
                </div>
                <div>
                  <div class="card-micro-label">BLOOD</div>
                  <div class="mod90-blood">${bloodGroup}</div>
                </div>
                <div class="${anomalyExpiryClass}">
                  <div class="card-micro-label">EXPIRY DATE</div>
                  <div class="mod90-mono ${isExpired ? 'date-expired-subtle' : ''}">${expiry}</div>
                </div>
              </div>

              <div class="mod90-barcode-row">
                ${renderBarcodeSVG(serviceNumber)}
              </div>
            </div>
          </div>
          <div class="card-sheen"></div>
        </div>

        <!-- REVERSE FACE -->
        <div class="uk-card-face uk-card-back mod90-back">
          <div class="card-back-header">
            <span>PROPERTY OF H.M. GOVERNMENT</span>
            <span>MOD WHITEHALL</span>
          </div>
          <div class="card-back-body">
            <p class="card-back-notice">
              This card remains the property of the Ministry of Defence. If found, return to the nearest Armed Forces unit or Police Station.
            </p>
            <div class="card-back-geneva">
              <strong>GENEVA CONVENTIONS:</strong> Protected Person ID — British Armed Forces (${serviceBranch}).
            </div>
            <div class="card-back-strip">
              <span>SERVICE: <strong>${serviceNumber}</strong></span>
              <span>BLOOD: <strong>${bloodGroup}</strong></span>
            </div>
            <div class="card-mrz font-mono ${isTampered ? 'mrz-error' : ''}">
              <div>${mrzLine1}</div>
              <div>${mrzLine2}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  return htmlToElement(html, portraitUrl, fullName, true, scenario);
}

/**
 * 2. Post-2015 UK DVLA Photocard Driving Licence — Front & Reverse Category Table
 */
export function renderDrivingLicence(scenario, options = {}) {
  const { driver, idCard } = scenario;
  const surname = escapeHtml(driver.surname || 'DRIVER');
  const firstNames = escapeHtml(driver.firstNames || driver.name || '');
  const dob = escapeHtml(driver.dob || '14.04.1982');
  const birthPlace = escapeHtml(driver.birthPlace || 'LEICESTER, UK');
  const issueDate = escapeHtml(driver.issueDate || '12.05.2019');
  const expiryDate = escapeHtml(idCard.expiryDate || '11/05/2029').replace(/\//g, '.');
  const expiryYear = escapeHtml(expiryDate.slice(-4) || '2029');
  const driverNumber = escapeHtml(idCard.number || 'DRIVR824142AB9KL');
  const address = escapeHtml(driver.address || '14 KENNEL LANE, MELTON MOWBRAY, LE13 0NP');
  const fullName = `${firstNames} ${surname}`;
  const isExpired = Boolean(idCard.expired);
  const focusBoost = Boolean(options.focusBoost);
  const anomalyExpiryClass = focusBoost && isExpired ? 'focus-anomaly' : '';
  const base = import.meta.env.BASE_URL || './';
  const portraitUrl = driver.portrait ? `${base}textures/portraits/${driver.portrait}` : null;
  const uvClass = options.uvActive ? 'uv-active' : '';
  const flipClass = options.flipped ? 'is-flipped' : '';

  const html = `
    <div class="uk-id-card dvla-card ${uvClass} ${flipClass}" data-card-type="UK_LICENCE">
      <div class="uk-card-inner">
        <!-- FRONT FACE -->
        <div class="uk-card-face uk-card-front">
          <svg class="card-guilloche" viewBox="0 0 340 214" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <pattern id="dvla-guil" width="48" height="18" patternUnits="userSpaceOnUse">
                <path d="M0 9 C12 0, 36 18, 48 9" fill="none" stroke="#be185d" stroke-width="0.7"/>
                <path d="M0 14 C16 22, 32 4, 48 14" fill="none" stroke="#0284c7" stroke-width="0.65"/>
              </pattern>
            </defs>
            <rect width="340" height="214" fill="url(#dvla-guil)"/>
          </svg>

          <div class="uv-overlay-layer" aria-hidden="true">
            <span class="uv-authentic-stamp">UK DVLA • CROWN UV HOLOGRAM VERIFIED</span>
          </div>

          <div class="dvla-header">
            <div class="dvla-header-left">
              <svg class="union-flag-svg" viewBox="0 0 30 18" width="24" height="14" aria-hidden="true">
                <rect width="30" height="18" fill="#012169"/>
                <path d="M0,0 L30,18 M30,0 L0,18" stroke="#fff" stroke-width="3.2"/>
                <path d="M0,0 L30,18 M30,0 L0,18" stroke="#C8102E" stroke-width="1.6"/>
                <path d="M15,0 V18 M0,9 H30" stroke="#fff" stroke-width="5"/>
                <path d="M15,0 V18 M0,9 H30" stroke="#C8102E" stroke-width="3"/>
              </svg>
              <span class="dvla-uk-oval">UK</span>
              <span class="dvla-title">DRIVING LICENCE</span>
            </div>
            <span class="dvla-gb-tag">GREAT BRITAIN</span>
          </div>

          <div class="dvla-body">
            <div class="dvla-left-col">
              <div class="dvla-photo-wrap" data-portrait-slot>
                ${renderPortraitSVG(driver.name || fullName, '#334155', true, scenario)}
              </div>
              <div class="dvla-cat-row"><span>9.</span> AM/B/B1/f/k/q</div>
            </div>

            <div class="dvla-fields">
              <div class="dvla-row"><span class="dvla-num">1.</span><span class="dvla-val dvla-bold">${surname}</span></div>
              <div class="dvla-row"><span class="dvla-num">2.</span><span class="dvla-val">${firstNames}</span></div>
              <div class="dvla-row"><span class="dvla-num">3.</span><span class="dvla-val">${dob} <em class="dvla-place">${birthPlace}</em></span></div>
              <div class="dvla-row ${anomalyExpiryClass}">
                <span class="dvla-num">4a.</span>
                <span class="dvla-val">${issueDate} <b class="dvla-num-inline">4b.</b> ${expiryDate}</span>
              </div>
              <div class="dvla-row"><span class="dvla-num">4c.</span><span class="dvla-val">DVLA</span></div>
              <div class="dvla-row"><span class="dvla-num">5.</span><span class="dvla-driver-num">${driverNumber}</span></div>
              <div class="dvla-row dvla-sig-row"><span class="dvla-num">7.</span>${renderSignatureSVG(surname)}</div>
              <div class="dvla-row"><span class="dvla-num">8.</span><span class="dvla-addr">${address}</span></div>
            </div>

            <div class="dvla-mli-col">
              <div class="dvla-mli-lens" data-mli-lens title="Tilt card to inspect MLI">
                <span class="mli-face mli-ghost">${escapeHtml(getInitials(driver.name || fullName))}</span>
                <span class="mli-face mli-year">${expiryYear}</span>
                <span class="mli-caption">MLI</span>
              </div>
            </div>
          </div>
          <div class="card-sheen"></div>
        </div>

        <!-- REVERSE FACE -->
        <div class="uk-card-face uk-card-back dvla-back">
          <div class="card-back-header dvla-back-hdr">
            <span>9. CATEGORIES &amp; ENTITLEMENTS</span>
            <span>DVLA SWANSEA</span>
          </div>
          <table class="dvla-cat-table font-mono">
            <thead>
              <tr><th>CAT</th><th>10. FROM</th><th>11. TO</th><th>12. CODE</th></tr>
            </thead>
            <tbody>
              <tr><td>AM</td><td>${issueDate}</td><td>${expiryDate}</td><td>122</td></tr>
              <tr><td>B / B1</td><td>${issueDate}</td><td>${expiryDate}</td><td>—</td></tr>
              <tr><td>BE (TRL)</td><td>${issueDate}</td><td>${expiryDate}</td><td>79(B)</td></tr>
              <tr><td>C1</td><td>—</td><td>—</td><td>—</td></tr>
              <tr><td>f / k / q</td><td>${issueDate}</td><td>${expiryDate}</td><td>—</td></tr>
            </tbody>
          </table>
          <div class="dvla-back-foot font-mono">13. <strong>DVLA SA99 1BN</strong> • DRIVER ${driverNumber}</div>
        </div>
      </div>
    </div>
  `;

  return htmlToElement(html, portraitUrl, fullName, true, scenario);
}

/**
 * 3. DATR Remount Barracks Temporary Contractor / Visitor Pass — Front & Reverse
 */
export function renderVisitorPass(scenario, options = {}) {
  const { driver, idCard } = scenario;
  const visitorName = escapeHtml(idCard.nameOnCard || driver.name || 'VISITOR');
  const company = escapeHtml(idCard.company || driver.serviceBranch || 'CONTRACTOR');
  const escortOfficer = escapeHtml(idCard.escortOfficer || 'CAPT E. STERLING (RAVC)');
  const zones = escapeHtml(idCard.zones || 'STABLES / VET CLINIC');
  const passNumber = escapeHtml(idCard.number || 'VP-2024-0001');
  const expiryDate = escapeHtml(idCard.expiryDate || 'TODAY ONLY');
  const isTampered = Boolean(idCard.tampered);
  const isExpired = Boolean(idCard.expired);
  const focusBoost = Boolean(options.focusBoost);

  const anomalyExpiryClass = focusBoost && isExpired ? 'focus-anomaly' : '';
  const anomalyTamperClass = focusBoost && isTampered ? 'focus-anomaly' : '';
  const uvClass = options.uvActive ? 'uv-active' : '';
  const flipClass = options.flipped ? 'is-flipped' : '';
  const issueStamp = isTampered ? '18/06/2023 (SMUDGED)' : '14/11/2024 06:00';

  const html = `
    <div class="uk-id-card visitor-pass-card ${uvClass} ${flipClass} ${isTampered ? 'is-tampered' : ''}" data-card-type="VISITOR_PASS">
      <div class="uk-card-inner">
        <!-- FRONT FACE -->
        <div class="uk-card-face uk-card-front">
          <div class="uv-overlay-layer ${anomalyTamperClass}" aria-hidden="true">
            ${
              isTampered
                ? '<span class="uv-forged-alert">⚠ UV FIBRES ABSENT — ALTERED LAMINATE &amp; FORGED INK!</span>'
                : '<span class="uv-authentic-stamp">DATR GUARDROOM UV STAMP • AUTHENTIC</span>'
            }
          </div>

          <div class="vp-hazard-band">
            <span>VISITOR — ESCORT REQUIRED</span>
          </div>

          <div class="vp-banner">
            <div class="vp-org">DATR REMOUNT BARRACKS • MELTON MOWBRAY</div>
            <div class="vp-pass-id">${passNumber}</div>
          </div>

          <div class="vp-body">
            <div class="vp-main-split">
              <div class="vp-photo-thumb ${anomalyTamperClass}">
                ${renderPortraitSVG(driver.name || visitorName, '#334155', false, scenario)}
              </div>
              <div class="vp-grid">
                <div>
                  <div class="card-micro-label">HOLDER NAME</div>
                  <div class="vp-val-main">${visitorName}</div>
                </div>
                <div>
                  <div class="card-micro-label">COMPANY / SPONSOR</div>
                  <div class="vp-val">${company}</div>
                </div>
                <div>
                  <div class="card-micro-label">ESCORT OFFICER</div>
                  <div class="vp-escort ${anomalyTamperClass}">${escortOfficer}</div>
                </div>
                <div>
                  <div class="card-micro-label">AUTHORISED ZONES</div>
                  <div class="vp-zones ${anomalyTamperClass}">${zones}</div>
                </div>
              </div>
            </div>

            <div class="vp-footer">
              <div class="vp-stamp ${anomalyExpiryClass}">
                <span>VALID UNTIL</span>
                <strong>${expiryDate}</strong>
              </div>
              <div class="vp-sig-box">
                <div class="card-micro-label">HOST SIGNATURE</div>
                ${renderSignatureSVG(isTampered ? 'Forged' : 'Sterling')}
              </div>
            </div>

            ${
              isTampered
                ? `<div class="vp-tamper-crease ${anomalyTamperClass}" title="Visible laminate tampering">LAMINATE PEEL / INK ALTERATION</div>`
                : ''
            }
          </div>
          <div class="card-sheen"></div>
        </div>

        <!-- REVERSE FACE -->
        <div class="uk-card-face uk-card-back vp-back">
          <div class="card-back-header vp-back-hdr">
            <span>STANDING GATE ORDERS</span>
            <span>DATR MELTON</span>
          </div>
          <div class="card-back-body">
            <ul class="vp-orders-list font-mono">
              <li>• 15 MPH MAX SPEED INSIDE PERIMETER</li>
              <li>• ESCORT MANDATORY AT ALL TIMES</li>
              <li>• NO UNAUTHORISED UAVs OR CAMERAS</li>
              <li>• EQUINE &amp; KENNEL BIOSECURITY ACTIVE</li>
            </ul>
            <div class="vp-issue-stamp ${isTampered ? 'mrz-error' : ''}">
              <span>GUARDROOM ISSUE:</span> <strong>${issueStamp}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  return htmlToElement(html, null, visitorName, false, scenario);
}

/**
 * Attaches touch & pointer 3D CSS perspective tilt, holographic specular sheen,
 * and DVLA MLI angle shifting to a credential card element (respects flip state).
 */
export function attachCardTilt(el) {
  if (!el || !(el instanceof HTMLElement)) return;

  const sheen = el.querySelector('.card-sheen');
  const mliLens = el.querySelector('[data-mli-lens]');
  let bounds = el.getBoundingClientRect();

  const updateBounds = () => {
    bounds = el.getBoundingClientRect();
  };

  const applyTilt = (clientX, clientY) => {
    if (el.classList.contains('is-flipped')) return;
    if (!bounds.width || !bounds.height) updateBounds();
    const xPct = Math.max(-0.5, Math.min(0.5, (clientX - bounds.left) / bounds.width - 0.5));
    const yPct = Math.max(-0.5, Math.min(0.5, (clientY - bounds.top) / bounds.height - 0.5));

    const rotX = (-yPct * 20).toFixed(2);
    const rotY = (xPct * 20).toFixed(2);

    el.style.transition = 'transform 0.06s ease-out';
    el.style.transform = `perspective(650px) rotateX(${rotX}deg) rotateY(${rotY}deg) scale3d(1.015, 1.015, 1.015)`;

    if (sheen) {
      const angle = (Math.atan2(yPct, xPct) * (180 / Math.PI) + 180).toFixed(1);
      sheen.style.opacity = '1';
      sheen.style.background = `linear-gradient(${angle}deg, rgba(255,255,255,0) 15%, rgba(255,255,255,0.42) 44%, rgba(110,220,255,0.28) 56%, rgba(255,215,120,0.22) 66%, rgba(255,255,255,0) 85%)`;
    }

    if (mliLens) {
      mliLens.classList.toggle('mli-shifted', xPct > 0.08);
    }
  };

  const resetTilt = () => {
    el.style.transition = 'transform 0.35s ease';
    el.style.transform = 'perspective(650px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
    if (sheen) sheen.style.opacity = '0';
    if (mliLens) mliLens.classList.remove('mli-shifted');
  };

  el.addEventListener('pointerenter', updateBounds);
  el.addEventListener('pointermove', (e) => applyTilt(e.clientX, e.clientY));
  el.addEventListener('pointerleave', resetTilt);
  el.addEventListener(
    'touchstart',
    (e) => {
      updateBounds();
      if (e.touches[0]) applyTilt(e.touches[0].clientX, e.touches[0].clientY);
    },
    { passive: true }
  );
  el.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches[0]) applyTilt(e.touches[0].clientX, e.touches[0].clientY);
    },
    { passive: true }
  );
  el.addEventListener('touchend', resetTilt);
  el.addEventListener('touchcancel', resetTilt);
}
