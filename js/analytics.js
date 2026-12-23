(function () {
  'use strict';

  var GA_ID = 'G-QNJCL221JH';
  // Google Ads: contul (AW-...) și etichetele conversiilor; o etichetă goală nu trimite conversie
  var ADS_ID = 'AW-18624968926';
  var ADS_LABELS = { trimitere_formular: '01xgCKfa-9IdEN7xibFF', click_telefon: '', click_whatsapp: 'tngLCK_59dIdEN7xibFF' };

  var STORAGE_KEY = 'cookie-consent-2';
  var banner = document.getElementById('cookieBanner');
  var loaded = false;

  function getConsent() { try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; } }
  function setConsent(v) { try { localStorage.setItem(STORAGE_KEY, v); } catch (e) {} }
  function showBanner() { if (banner) { banner.classList.add('is-visible'); document.documentElement.classList.add('has-cookie-banner'); } }
  function hideBanner() { if (banner) { banner.classList.remove('is-visible'); document.documentElement.classList.remove('has-cookie-banner'); } }

  function isLocal() {
    var h = location.hostname;
    return location.protocol === 'file:' || h === 'localhost' || h === '127.0.0.1' || h === '::1' ||
      h.slice(-6) === '.local' || /^192\.168\./.test(h) || /^10\./.test(h);
  }

  // Consent Mode v2: fără acord nu se setează cookie-uri; reclamele personalizate rămân oprite
  function consentState(granted) {
    var v = granted ? 'granted' : 'denied';
    return { analytics_storage: v, ad_storage: v, ad_user_data: v, ad_personalization: 'denied' };
  }

  function load(granted) {
    if (loaded || isLocal()) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', consentState(granted));
    window.gtag('set', 'ads_data_redaction', true);
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);
    if (ADS_ID) window.gtag('config', ADS_ID);
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
  }

  function track(name, params, id) {
    if (typeof window.gtag !== 'function') return;
    window.gtag('event', name, params || {});
    if (ADS_ID && ADS_LABELS[name]) {
      var c = { send_to: ADS_ID + '/' + ADS_LABELS[name] };
      if (id) c.transaction_id = id;
      window.gtag('event', 'conversion', c);
    }
  }
  window.bwTrack = track;

  function choose(granted) {
    var already = getConsent() === 'granted';
    setConsent(granted ? 'granted' : 'denied');
    hideBanner();
    if (typeof window.gtag === 'function') window.gtag('consent', 'update', consentState(granted));
    // the page was loaded without consent: count it now, otherwise a one-page visit is never recorded
    if (granted && !already) track('page_view', { page_location: location.href, page_title: document.title });
  }

  var consent = getConsent();
  load(consent === 'granted');
  if (consent !== 'granted' && consent !== 'denied') showBanner();

  function on(id, fn) { var el = document.getElementById(id); if (el) el.addEventListener('click', fn); }
  on('cookieAccept', function () { choose(true); });
  on('cookieReject', function () { choose(false); });
  on('cookieReopen', showBanner);

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var h = a.getAttribute('href');
    if (/wa\.me\/\d/.test(h)) track('click_whatsapp', { method: 'whatsapp' });
    else if (h.indexOf('tel:') === 0) track('click_telefon', { method: 'telefon' });
    else if (h.indexOf('mailto:') === 0) track('click_email', { method: 'email' });
  });
})();
