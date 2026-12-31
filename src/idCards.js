/**
 * MPGS: Main Gate Duty — Defence Animal Training Regiment (DATR) Melton Mowbray
 * File: src/idCards.js
 *
 * Authentic UK credential renderers (MOD Form 90, Post-2015 UK DVLA Photocard
 * Driving Licence with numbered items 1-9 & tilting MLI lens, and DATR Remount
 * Barracks Contractor/Visitor Pass) with CSS 3D perspective tilt, holographic
 * sheen, UV watermark inspection mode, and Focus Boost anomaly highlighting.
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

function renderPortraitSVG(name, accentColor = '#334155', isBAndW = false) {
  const initials = escapeHtml(getInitials(name) || 'ID');
  const bg = isBAndW ? '#cbd5e1' : '#dbe3ec';
  const fill = isBAndW ? '#334155' : accentColor;
  return `
    <div class="uk-portrait-fallback" style="background:${bg};">
      <svg viewBox="0 0 64 78" width="100%" height="100%" aria-hidden="true">
        <defs>
          <linearGradient id="pbg-${initials}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${bg}"/>
            <stop offset="100%" stop-color="#94a3b8"/>
          </linearGradient>
        </defs>
        <rect width="64" height="78" fill="url(#pbg-${initials})"/>
        <circle cx="32" cy="28" r="13" fill="${fill}"/>
        <path d="M10 74 C10 54, 54 54, 54 74 Z" fill="${fill}"/>
        <text x="32" y="70" text-anchor="middle" font-family="monospace" font-size="9" font-weight="700" fill="#f8fafc">${initials}</text>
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
function htmlToElement(html, portraitUrl, fallbackName, isBAndW = false) {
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
        slot.innerHTML = renderPortraitSVG(fallbackName, '#334155', isBAndW);
      });
      slot.innerHTML = '';
      slot.appendChild(img);
    }
  }
  return el;
}

/**
 * 1. MOD Form 90 (Armed Forces Identity Card)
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
  const fullName = `${rank} ${surname}`;
  const base = import.meta.env.BASE_URL || './';
  const portraitUrl = driver.portrait ? `${base}textures/portraits/${driver.portrait}` : null;

  const html = `
    <div class="uk-id-card mod90-card ${uvClass} ${isTampered ? 'is-tampered' : ''}" data-card-type="MOD90">
      <!-- Guilloche wavy security lines -->
      <svg class="card-guilloche" viewBox="0 0 340 214" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <pattern id="mod90-wave" width="34" height="22" patternUnits="userSpaceOnUse">
            <path d="M0 11 Q8.5 1 17 11 T34 11" fill="none" stroke="#334155" stroke-width="0.7"/>
            <path d="M0 15 Q8.5 25 17 15 T34 15" fill="none" stroke="#475569" stroke-width="0.5"/>
          </pattern>
        </defs>
        <rect width="340" height="214" fill="url(#mod90-wave)"/>
      </svg>

      <!-- UV-Reactive Microprint Watermark (Missing/Corrupted on forged MOD90s!) -->
      <div class="uv-overlay-layer ${anomalyTamperClass}" aria-hidden="true">
        ${
          isTampered
            ? '<span class="uv-forged-alert">UV SEAL MISSING / TAMPERED</span>'
            : '<span class="uv-authentic-stamp">CROWN MOD90 • AUTHENTIC UV • UK ARMED FORCES</span>'
        }
      </div>

      <!-- Tri-Service Royal Crest & Header -->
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

      <!-- Card Body -->
      <div class="mod90-body">
        <div class="mod90-left">
          <div class="mod90-photo-wrap ${anomalyTamperClass}" data-portrait-slot>
            ${renderPortraitSVG(fullName, '#3b4a38', true)}
          </div>
          <div class="mod90-ghost-badge" aria-hidden="true">${escapeHtml(getInitials(fullName))}</div>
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
  `;

  return htmlToElement(html, portraitUrl, fullName, true);
}

/**
 * 2. Post-2015 UK DVLA Photocard Driving Licence (Numbered items 1–9 + MLI)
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
  const html = `
    <div class="uk-id-card dvla-card ${uvClass}" data-card-type="UK_LICENCE">
      <!-- Pink/Blue DVLA Guilloche -->
      <svg class="card-guilloche" viewBox="0 0 340 214" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <pattern id="dvla-guil" width="48" height="18" patternUnits="userSpaceOnUse">
            <path d="M0 9 C12 0, 36 18, 48 9" fill="none" stroke="#be185d" stroke-width="0.7"/>
            <path d="M0 14 C16 22, 32 4, 48 14" fill="none" stroke="#0284c7" stroke-width="0.65"/>
          </pattern>
        </defs>
        <rect width="340" height="214" fill="url(#dvla-guil)"/>
      </svg>

      <!-- UV-Reactive DVLA Crown Hologram -->
      <div class="uv-overlay-layer" aria-hidden="true">
        <span class="uv-authentic-stamp">UK DVLA • CROWN UV HOLOGRAM VERIFIED</span>
      </div>

      <!-- Header with Union Flag & UK Oval -->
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

      <!-- Body -->
      <div class="dvla-body">
        <div class="dvla-left-col">
          <div class="dvla-photo-wrap" data-portrait-slot>
            ${renderPortraitSVG(fullName, '#334155', true)}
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

        <!-- Circular Multiple Laser Image (MLI) shifts between ghost & expiry year on tilt -->
        <div class="dvla-mli-col">
          <div class="dvla-mli-lens" data-mli-lens title="Tilt card to inspect MLI">
            <span class="mli-face mli-ghost">${escapeHtml(getInitials(fullName))}</span>
            <span class="mli-face mli-year">${expiryYear}</span>
            <span class="mli-caption">MLI</span>
          </div>
        </div>
      </div>

      <div class="card-sheen"></div>
    </div>
  `;

  return htmlToElement(html, portraitUrl, fullName, true);
}

/**
 * 3. DATR Remount Barracks Temporary Contractor / Visitor Pass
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

  const html = `
    <div class="uk-id-card visitor-pass-card ${uvClass} ${isTampered ? 'is-tampered' : ''}" data-card-type="VISITOR_PASS">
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
  `;

  return htmlToElement(html, null, visitorName, false);
}

/**
 * Attaches touch & pointer 3D CSS perspective tilt, holographic specular sheen,
 * and DVLA MLI angle shifting to a credential card element.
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
    if (!bounds.width || !bounds.height) updateBounds();
    const xPct = Math.max(-0.5, Math.min(0.5, (clientX - bounds.left) / bounds.width - 0.5));
    const yPct = Math.max(-0.5, Math.min(0.5, (clientY - bounds.top) / bounds.height - 0.5));

    const rotX = (-yPct * 24).toFixed(2);
    const rotY = (xPct * 24).toFixed(2);

    el.style.transition = 'transform 0.06s ease-out';
    el.style.transform = `perspective(600px) rotateX(${rotX}deg) rotateY(${rotY}deg) scale3d(1.015, 1.015, 1.015)`;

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
    el.style.transform = 'perspective(600px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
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
