/*
 * Přehraj.to TV - neoficiální ovládání webu Přehraj.to dálkovým ovladačem.
 * Do stránek webu ho vkládá zavaděč main.js. Televize z roku 2019 má starý
 * prohlížeč, proto je kód záměrně psaný v ES5 a CSS bez novějších vlastností.
 */
(function () {
  'use strict';

  if (window.top !== window) return;
  if (!/(^|\.)(prehrajto\.cz|prehraj\.to)$/.test(location.hostname)) return;
  if (window.__ptv) return;
  window.__ptv = true;

  /* ---------- zakrytí webu při načítání ---------- */

  // Než se aplikace postaví, je místo stránky webu vidět jen logo.
  var LOGO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M30 8L50 27L70 8" fill="none" stroke="#ffb52e" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><rect x="9.5" y="33.5" width="81" height="57" rx="15" fill="none" stroke="#fff" stroke-width="9"/><path d="M43 51.5V72.5L61 62Z" fill="#fff" stroke="#fff" stroke-width="5" stroke-linejoin="round"/></svg>';
  var cover = document.createElement('style'), coverTimer = 0;
  cover.textContent = 'html{background:#0b0d12 url("data:image/svg+xml,' + encodeURIComponent(LOGO) + '") center/9vw no-repeat fixed!important}body{opacity:0!important}';

  function showCover() {
    clearTimeout(coverTimer);
    // Pojistka, kdyby se stránka nenačetla celá.
    coverTimer = setTimeout(hideCover, 12000);
    if (document.documentElement) { document.documentElement.appendChild(cover); return; }
    new MutationObserver(function (changes, observer) {
      if (!document.documentElement) return;
      observer.disconnect();
      if (coverTimer) document.documentElement.appendChild(cover);
    }).observe(document, { childList: true });
  }
  function hideCover() {
    clearTimeout(coverTimer);
    coverTimer = 0;
    if (cover.parentNode) cover.parentNode.removeChild(cover);
  }
  // Přechod na jinou stránku webu, která se musí načíst celá.
  var LINK_KEY = 'ptv-odkaz'; // [odkaz z výpisu, adresa, pod kterou ho web otevřel]
  function keepLink(url) { session(LINK_KEY, JSON.stringify([url, ''])); }
  function go(url) {
    showCover();
    location.href = url;
  }
  if (document.readyState === 'loading') showCover();

  var KEY = {
    LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, OK: 13, ESC: 27, BACK: 10009,
    PLAY: 415, PAUSE: 19, PLAYPAUSE: 10252, STOP: 413, REW: 412, FF: 417,
    IME_DONE: 65376, IME_CANCEL: 65385
  };
  var HISTORY_KEY = 'ptv-history';
  var SEARCH_KEY = 'ptv-searches';
  var SEEN_KEY = 'ptv-videno'; // co profil pustil, i když to už dokoukal
  var PERSONAL = [HISTORY_KEY, SEARCH_KEY, SEEN_KEY, 'ptv-tipy', 'ptv-tajne', 'ptv-vkus', 'ptv-zobrazeni', 'ptv-kde']; // každý profil má svoje
  var TIPS_KEY = 'ptv-tipy'; // doporučené filmy: [podle čeho, kdy, filmy]
  var TASTE_KEY = 'ptv-vkus'; // oblíbené žánry profilu: [podle čeho, kdy, { žánr: váha }]
  var VIEW_KEY = 'ptv-zobrazeni'; // jak profil chce filmy: rada, mrizka nebo seznam
  var FAKE_KEY = 'ptv-fejky'; // skryté falešné soubory: { h: otisk adresy, k: otisk velikosti a délky, n: název, m: kdy, d: 1 = vráceno }
  var BROWSE_KEY = 'ptv-listovani'; // kde listování skončilo i s načtenými filmy
  var LUCKY_KEY = 'ptv-nahoda'; // totéž pro Překvap mě
  var STATS_KEY = 'ptv-zdroje'; // přehrané filmy: [soubor, w = Webshare nebo p = Přehraj.to, kdy, důvod, název chybějícího]
  var OFF_KEY = 'ptv-jen-webshare';
  var WHY_KEY = 'ptv-duvod';
  var MANAGER = 'https://prehrajto-sprava.martin-biolek-cz.workers.dev'; // správa v mobilu (složka prehrajto-sprava)
  var PAIR_KEY = 'ptv-sprava'; // [klíč zařízení, název rodiny, poslední spojení, 1 = pozastaveno]
  var REMOVED_KEY = 'ptv-smazane'; // smazané profily, o kterých správa ještě neví: [id, kdy]
  var PHOTOS_KEY = 'ptv-fotky'; // fotky profilů ze správy: [označení, obrázek]
  var FAMILY_KEY = 'ptv-rodina'; // rodina, které patří uložené profily
  var BOSS_KEY = 'ptv-spravce'; // [profil správce rodiny, co smí měnit]
  var MUST_KEY = 'ptv-prihlaseni'; // 1 = bez přihlášení rodiny se aplikace neotevře
  var BOX_KEY = 'ptv-klic'; // [veřejný, soukromý] klíč pro zprávy z mobilu
  var WRONG_KEY = 'ptv-ucty-chyba'; // účty z mobilu, které se nepodařilo připojit
  var OFF_TIME = 'ptv-vypnuto-kdy';
  var LOG_COPY = 'ptv-zaznam'; // posledních 150 řádků pro správu, jen když je připojená
  var SECRET_SEEN = 'ptv-tajne'; // naposledy zhlédnuté v sekci 18+, ukazuje se jen v ní
  var SECRET_KEY = 'ptv-bez-stop'; // film ze sekce 18+, který se nezapisuje
  var PROFILES_KEY = 'ptv-profily';
  var PROFILE_KEY = 'ptv-profil'; // vybraný profil, platí do zavření aplikace
  var PIN_KEY = 'ptv-pin';
  var PIN_WRONG = 'ptv-pin-chyby';
  var AGE_KEY = 'ptv-vek2'; // zjištěné věkové hodnocení: [titul, věk, kdy]
  var WEB_KEY = 'ptv-web';
  var WANT_KEY = 'ptv-want';   // film, na který se kliklo na úvodní stránce
  var SERIES_KEY = 'ptv-series'; // dohledané díly otevřeného seriálu
  var GROUP_KEY = 'ptv-group'; // naposledy zobrazený film ve výsledcích
  var RESCUE_KEY = 'ptv-podobne'; // nálezy pod jiným názvem, když celý název nic nenašel
  var FILTER_KEY = 'ptv-filtr'; // otevřený výběr podle žánru nebo herce
  var INFO_KEY = 'ptv-info4';
  var FIT_KEY = 'ptv-fit';
  var PLAYS_KEY = 'ptv-hraje'; // ověřené soubory: [soubor, řádků obrazu, nepřehrajitelný, jazyky zvuku, délka, pozdější český zvuk]
  var TMDB_KEY = 'ptv-tmdb';
  var POSTERS = 'https://prehrajto-plakaty.martin-biolek-cz.workers.dev'; // adresa prostředníka, který má klíč k databázi TMDB (složka prehrajto-plakaty)
  var WS_KEY = 'ptv-webshare'; // [přihlašovací značka, předplatné, kdy ověřeno]
  var WS_FOUND = 'ptv-ws-nalezeno'; // poslední nálezy z Webshare podle hledaného názvu
  var LOG_KEY = 'ptv-log';
  var VERSION = '0.14.0'; // stejná jako v package.json
  var VOICE_URL = 'http://127.0.0.1:8199/tv';
  var LOG_URL = 'http://127.0.0.1:8199/log';
  var EXIT_URL = 'http://127.0.0.1:8199/exit';
  // Stránky webu, které umíme ukázat jako TV mřížku.
  var LISTS = {
    '/nejsledovanejsi-online-videa': 'Právě sledované uživateli',
    '/profil/prehrana-videa': 'Historie přehrávání',
    '/oblibena-videa': 'Oblíbená videa'
  };

  var CSS = [
    '.ptv-focus{outline:.3vw solid #ffb52e!important;outline-offset:.15vw!important}',
    'html.ptv-lock,html.ptv-lock body{overflow:hidden!important}',
    '#ptv-app{position:fixed;top:0;left:0;right:0;bottom:0;z-index:100000;background:#0b0d12;color:#fff;overflow:hidden;font-family:"Open Sans",Arial,sans-serif;font-size:1.4vw;line-height:1.42}',
    '#ptv-app *{box-sizing:border-box}',
    '#ptv-bg{position:absolute;top:0;left:0;right:0;bottom:0;background:#0b0d12 center top/cover no-repeat}',
    '#ptv-bg:after{content:"";position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(90deg,#0b0d12 8%,rgba(11,13,18,.82) 45%,rgba(11,13,18,.25)),linear-gradient(0deg,#0b0d12 18%,rgba(11,13,18,0) 65%)}',
    '#ptv-bg.plain{background-image:radial-gradient(circle at 80% 18%,#4a3a78 0,#231d3d 30%,#0b0d12 62%)}#ptv-bg.plain:after{display:none}',
    '#ptv-head{position:relative;display:flex;align-items:center;padding:0 4.7vw;height:7vw}',
    '#ptv-logo{display:flex;align-items:center;font-size:2.1vw;font-weight:700;letter-spacing:-.02em;margin-right:2.6vw;white-space:nowrap}#ptv-logo svg{width:2.8vw;height:2.8vw;margin-right:.8vw}#ptv-logo b{color:#ffb52e}',
    '#ptv-body{position:absolute;top:7vw;left:0;right:0;bottom:0;overflow-y:auto;overflow-x:hidden;padding:.8vw 4.7vw 4vw}',
    '#ptv-body::-webkit-scrollbar,.ptv-line::-webkit-scrollbar{display:none}',
    '.ptv-btn{display:inline-block;background:rgba(255,255,255,.14);color:#fff;border:0;border-radius:.6vw;padding:.75vw 1.5vw;margin:0 1vw 0 0;font-size:1.4vw;font-weight:600;line-height:1.35;font-family:inherit;text-decoration:none;cursor:pointer;white-space:nowrap}',
    '.ptv-btn.ptv-focus{background:#fff;color:#111;outline:0!important}',
    '#ptv-q{flex:1;min-width:0;height:3.4vw;margin:0 1vw 0 0;padding:0 1.6vw;border:0;border-radius:1.7vw;background:rgba(255,255,255,.14);color:#fff;font-size:1.5vw}',
    '#ptv-q::-webkit-input-placeholder{color:#c9ced8}',
    '#ptv-q.ptv-focus,#ptv-q:focus{background:#fff;color:#111}#ptv-q.ptv-focus::-webkit-input-placeholder{color:#555}',
    '.ptv-key{display:block;width:60vw;height:3.6vw;margin:0 0 1vw;padding:0 1.6vw;border:0;border-radius:.6vw;background:#fff;color:#111;font-size:1.5vw}.ptv-key.ptv-focus{outline:.4vw solid #ffb52e!important}',
    '.ptv-h{font-size:1.65vw;font-weight:600;margin:1.6vw 0 .9vw;color:#fff}',
    '.ptv-grid{display:grid;grid-template-columns:repeat(4,1fr);grid-gap:1.6vw}',
    // Řada, která se posouvá do stran. Okraje nechávají místo zvětšené kartě.
    '.ptv-line{display:flex;overflow-x:auto;margin:0 -4.7vw;padding:.9vw 4.7vw}',
    '.ptv-line .ptv-card{flex:none;width:17.5vw;margin-right:1.3vw}.ptv-line .ptv-poster{width:11.2vw}',
    '.ptv-card{display:block;color:#fff;text-decoration:none;background:#1a1e27;border:0;border-radius:.8vw;overflow:hidden;cursor:pointer;font-family:inherit;transition:transform .12s}',
    '.ptv-card.ptv-focus{outline:0!important;box-shadow:0 0 0 .3vw #fff;transform:scale(1.05)}',
    '.ptv-poster .ptv-img{padding-top:150%}',
    '.ptv-poster .ptv-t{height:auto;max-height:4.4vw}',
    '.ptv-hero{min-height:21vw;max-width:52vw;padding-top:2.2vw}',
    '.ptv-hero h1,.ptv-film h1{font-size:4.2vw;line-height:1.08;margin:0 0 .9vw;font-weight:700;color:#fff;letter-spacing:-.02em;font-family:inherit}',
    '.ptv-meta{color:#c9ced8;font-size:1.4vw;margin-bottom:.9vw}.ptv-meta b{color:#ffb52e;margin-right:1vw}',
    '.ptv-about{max-width:52vw;margin:0 0 1.5vw;font-size:1.4vw;color:#e8ebf0}',
    // Film zabere první obrazovku, zbytek se ukáže šipkou dolů.
    '.ptv-film{display:flex;align-items:flex-start;padding-top:1.6vw;min-height:calc(100vh - 11vw)}.ptv-info{flex:1;min-width:0;max-width:66vw}',
    '.ptv-film h1{font-size:4.6vw;line-height:1.2;margin:0 0 1vw}.ptv-film h1.ptv-long{font-size:3.3vw}.ptv-film .ptv-meta{font-size:1.6vw;margin-bottom:1.1vw}.ptv-film .ptv-about{max-width:none;font-size:1.6vw;line-height:1.5;margin:0 0 2.4vw}',
    '.ptv-film .ptv-opts{margin-bottom:2.6vw}.ptv-film .ptv-h{margin:0 0 1.3vw}.ptv-foot{margin-top:2.6vw}',
    '#ptv-wait{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:100005;background:rgba(11,13,18,.92);color:#fff;border-radius:.9vw;padding:1.3vw 2.8vw;font:600 2vw "Open Sans",Arial,sans-serif}',
    '#ptv-family{position:absolute;top:0;left:0;right:0;bottom:0;overflow-y:auto;overflow-x:hidden;padding:3vw 4.7vw 4vw;background:#0b0d12}#ptv-family::-webkit-scrollbar{display:none}#ptv-family h1{font-size:3.4vw;line-height:1.15;margin:0;color:#fff;font-family:inherit}',
    '#ptv-filter{position:absolute;top:0;left:0;right:0;bottom:0;overflow-y:auto;overflow-x:hidden;padding:3vw 4.7vw 4vw;background:#0b0d12}#ptv-filter::-webkit-scrollbar{display:none}#ptv-filter h1{font-size:3.4vw;line-height:1.15;margin:0 0 1.2vw;color:#fff;font-family:inherit;font-weight:700}#ptv-filter .ptv-grid{grid-template-columns:repeat(7,1fr)}#ptv-filter .ptv-foot{margin-top:2vw}',
    '#ptv-filter.ptv-browse{display:flex;flex-direction:column;overflow:hidden;padding:2vw 4.7vw 1.4vw}.ptv-browse>*{position:relative}.ptv-browse>.ptv-browseback{position:absolute;top:0;left:0;right:0;bottom:0;background:#0b0d12 center top/cover no-repeat}.ptv-browseback:after{content:"";position:absolute;top:0;left:0;right:0;bottom:0;background:linear-gradient(90deg,#0b0d12 8%,rgba(11,13,18,.82) 45%,rgba(11,13,18,.3)),linear-gradient(0deg,#0b0d12 30%,rgba(11,13,18,0) 75%)}',
    '.ptv-browsetools{flex:none}.ptv-browsefilm{flex:1;min-height:0;overflow:hidden;padding-top:2vw;max-width:62vw}.ptv-browsefilm .ptv-about{max-width:none;font-size:1.5vw;margin:0}#ptv-filter .ptv-browsefilm h1{font-size:3.8vw;margin-bottom:.7vw}#ptv-filter .ptv-browsefilm h1.ptv-long{font-size:2.7vw}.ptv-browse .ptv-line{flex:none}.ptv-browse .ptv-line .ptv-t{height:3vw;max-height:3vw;white-space:nowrap;text-overflow:ellipsis}.ptv-pickmenu .ptv-btn{margin-bottom:.8vw}',
    '.ptv-find{display:flex;align-items:center}#ptv-actor{width:40vw;height:3.4vw;margin:0 1vw 0 0;padding:0 1.6vw;border:0;border-radius:1.7vw;background:rgba(255,255,255,.14);color:#fff;font-size:1.5vw}#ptv-actor::-webkit-input-placeholder{color:#c9ced8}#ptv-actor.ptv-focus,#ptv-actor:focus{background:#fff;color:#111}#ptv-actor.ptv-focus::-webkit-input-placeholder{color:#555}',
    '.ptv-actorhead{display:flex;align-items:center;margin-bottom:2vw}.ptv-actor{flex:none;width:10vw;height:15vw;margin-right:2.4vw;border-radius:.9vw;background:#1a1e27 center/cover no-repeat}.ptv-noface{position:absolute;top:0;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;background:#2b2f39;font-size:5vw}',
    '.ptv-cover{flex:none;width:27vw;height:40.5vw;border-radius:.9vw;margin-right:3.4vw;background:#1a1e27 center/cover no-repeat;display:flex;align-items:flex-end;padding:1.6vw;font-size:2.2vw;font-weight:700;line-height:1.15;overflow:hidden}',
    '.ptv-opts{display:flex}',
    '.ptv-opt{position:relative;flex:1;min-width:0;max-width:17vw;text-align:left;border:0;border-radius:.9vw;background:rgba(255,255,255,.12);color:#fff;padding:1vw 1.3vw;margin-right:1.1vw;font-family:inherit;cursor:pointer;line-height:1.35}',
    '.ptv-opt b{display:block;font-size:1.75vw}.ptv-opt span{display:block;font-size:1.15vw;color:#c9ced8;white-space:nowrap}',
    '.ptv-opt em{position:absolute;right:.8vw;top:-.8vw;font-style:normal;font-size:.95vw;font-weight:700;background:#ffb52e;color:#111;border-radius:.35vw;padding:.1vw .55vw}',
    '.ptv-opt.ptv-focus{outline:0!important;background:#fff;color:#111}.ptv-opt.ptv-focus span{color:#444}',
    '.ptv-opt .ptv-from{font-weight:700}.ptv-from:before{content:"";display:inline-block;width:.8vw;height:.8vw;border-radius:50%;margin-right:.5vw;background:#c98500}.ptv-from.w:before{background:#3987e5}',
    '.ptv-credit{color:#8b93a1;font-size:1.05vw;margin-top:2.4vw}',
    '.ptv-img{position:relative;padding-top:56.25%;background:#000 center/cover no-repeat}',
    '.ptv-tag{position:absolute;bottom:.4vw;background:rgba(0,0,0,.8);border-radius:.3vw;padding:.1vw .5vw;font-size:1.15vw}',
    '.ptv-year{right:.4vw}',
    '.ptv-bar{position:absolute;left:0;bottom:0;height:.45vw;background:#ffb52e}',
    '.ptv-t{height:4.6vw;padding:.5vw .7vw;overflow:hidden;font-size:1.25vw;word-wrap:break-word}',
    '.ptv-more{display:flex;align-items:center;justify-content:center;min-height:10vw;font-size:1.7vw}',
    '.ptv-line .ptv-btn{flex:none}',
    '.ptv-chips .ptv-btn{margin-bottom:1vw}',
    '.ptv-hint{color:#a9afb9;font-size:1.3vw;margin:1.5vw 0}',
    '#ptv-exitweb{position:fixed;left:1vw;bottom:1vw;z-index:99990;margin:0;box-shadow:0 0 1vw rgba(0,0,0,.6)}',
    /* Dialogy webu (přihlášení, limit přehrávání...) musí být nad naší vrstvou. */
    '.reveal-overlay,.dialog-overlay{z-index:100010!important}',
    '.dialog:not(.hidden){z-index:100011!important;zoom:1.5}',
    /* Přehrávač přes celou obrazovku. */
    'html.ptv-player #video-wrap{position:fixed!important;top:0!important;left:0!important;width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;margin:0!important;z-index:99999!important;background:#000!important}',
    'html.ptv-player #video-wrap .video-js,html.ptv-player #video-wrap .jwplayer{width:100%!important;height:100%!important;max-width:none!important;padding:0!important;margin:0!important}',
    'html.ptv-player #video-wrap,html.ptv-player #video-wrap .video-js{overflow:hidden!important}',
    'html.ptv-player #video-wrap .vjs-control-bar,html.ptv-player #video-wrap .vjs-big-play-button{display:none!important}',
    '#ptv-own{position:fixed;top:0;left:0;right:0;bottom:0;z-index:100001;overflow:hidden;background:#000}',
    // Film z Webshare na boxu leží pod stránkou: ta zprůhlední a zůstane z ní jen ovládání.
    'html.ptv-native,html.ptv-native body{background:transparent!important}html.ptv-native #ptv-own{background:transparent}',
    'html.ptv-native body>*{visibility:hidden!important}html.ptv-native body>#ptv-own,html.ptv-native body>#ptv-osd,html.ptv-native body>#ptv-center,html.ptv-native body>#ptv-menu,html.ptv-native body>#ptv-sub{visibility:visible!important}',
    '#ptv-sub{position:fixed;left:8vw;right:8vw;bottom:5vw;z-index:100000;text-align:center;white-space:pre-line;color:#fff;font:600 2.7vw/1.35 "Open Sans",Arial,sans-serif;text-shadow:0 0 .4vw #000,.1vw .1vw .2vw #000,-.1vw -.1vw .2vw #000}',
    '#ptv-osd{position:fixed;left:0;right:0;bottom:0;z-index:100001;padding:5vw 4vw 2.2vw;color:#fff;font-family:"Open Sans",Arial,sans-serif;font-size:1.6vw;background:linear-gradient(rgba(0,0,0,0),rgba(0,0,0,.88));opacity:0;transition:opacity .2s}',
    '#ptv-osd.on{opacity:1}',
    '#ptv-title{font-size:2vw;margin-bottom:1vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#ptv-track{position:relative;height:.8vw;background:rgba(255,255,255,.28);border-radius:.4vw}',
    '#ptv-buf,#ptv-fill{position:absolute;left:0;top:0;bottom:0;width:0;border-radius:.4vw}',
    '#ptv-buf{background:rgba(255,255,255,.3)}#ptv-fill{background:#ffb52e}',
    '#ptv-times{display:flex;justify-content:space-between;margin-top:.7vw}',
    '#ptv-help{color:#c4c8cf;font-size:1.2vw;margin-top:.5vw}',
    '#ptv-center{position:fixed;top:42%;left:50%;transform:translate(-50%,-50%);z-index:100001;background:rgba(0,0,0,.78);color:#fff;border-radius:.8vw;padding:1.2vw 2.4vw;font:600 2.8vw "Open Sans",Arial,sans-serif;text-align:center;display:none}',
    '#ptv-center.on{display:block}',
    '#ptv-menu{position:fixed;left:0;right:0;bottom:0;z-index:100003;background:rgba(18,20,24,.96);color:#fff;padding:1.8vw 4vw 2.4vw;font-family:"Open Sans",Arial,sans-serif;font-size:1.5vw}',
    '.ptv-say{font-size:1.8vw;line-height:1.6;margin-bottom:1.2vw}.ptv-say b{color:#ffb52e;font-size:2.4vw}',
    '.ptv-row{margin-top:.9vw}.ptv-row>span{display:inline-block;width:9vw;color:#c4c8cf}',
    '#ptv-who{position:fixed;top:0;left:0;right:0;bottom:0;z-index:100002;overflow-y:auto;background:#0b0d12;color:#fff;font-family:"Open Sans",Arial,sans-serif;font-size:1.5vw;line-height:1.42;padding:4vw 4.7vw;display:flex;flex-direction:column;align-items:center}#ptv-who *{box-sizing:border-box}',
    '#ptv-who h1{font-size:3.4vw;line-height:1.2;margin:3vw 0 2.4vw;color:#fff;font-family:inherit;text-align:center}#ptv-who .ptv-hint{text-align:center;max-width:60vw;min-height:1.9vw;margin:0 0 1.6vw}#ptv-who .ptv-yes{color:#7ddc8f;font-size:1.9vw;font-weight:700}',
    '.ptv-field{display:block;width:34vw;height:4vw;margin:1.2vw 0 0;padding:0 1.4vw;border:0;border-radius:.6vw;background:rgba(255,255,255,.14);color:#fff;font-size:1.7vw}.ptv-field.ptv-focus,.ptv-field:focus{background:#fff;color:#111}.ptv-field::-webkit-input-placeholder{color:#c9ced8}.ptv-field.ptv-focus::-webkit-input-placeholder{color:#555}',
    '.ptv-mic{padding:.75vw 1vw;margin-right:.6vw}.ptv-mic svg{display:block;width:1.9vw;height:1.9vw}.ptv-mini{display:inline-block;width:1.9vw;height:1.9vw;margin:-.2vw .6vw -.2vw 0;border-radius:.4vw;vertical-align:middle;overflow:hidden}.ptv-mini svg,.ptv-face svg,.ptv-pick svg{display:block}',
    '.ptv-face{overflow:hidden}#ptv-who .ptv-form .ptv-pick{width:4vw;height:3.8vw;padding:0;margin-right:.55vw;color:#111;overflow:hidden;vertical-align:middle}#ptv-who .ptv-pick.ptv-on:not(.ptv-focus){box-shadow:0 0 0 .15vw #0b0d12,0 0 0 .4vw #ffb52e}',
    '.ptv-accounts{display:flex;justify-content:center;margin:1vw 0 1.6vw}.ptv-account{width:33vw;margin:0 1vw;padding:1.8vw 2vw;border-radius:1vw;background:#171a22;font-size:1.4vw}.ptv-account>b{font-size:2vw}.ptv-account>b:before{content:"";display:inline-block;width:1vw;height:1vw;margin-right:.8vw;border-radius:50%;background:#c98500}.ptv-account>b.w:before{background:#3987e5}.ptv-account>span{float:right;margin-top:.5vw;color:#ffc460}.ptv-account>.ptv-good{color:#7fdc9a}.ptv-account p{min-height:4.2vw;margin:.9vw 0 1.2vw;color:#c9ced8;line-height:1.45}',
    '#ptv-who .ptv-tabs{margin-top:0}#ptv-who .ptv-mic{vertical-align:middle}',
    '.ptv-people{display:flex;flex-wrap:wrap;justify-content:center}.ptv-person{width:12vw;margin:0 1.2vw 1.6vw;padding:0;border:0;background:none;color:#fff;font-family:inherit;font-size:1.5vw;cursor:pointer;text-align:center}.ptv-person b,.ptv-person>span{display:block}.ptv-person b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ptv-person>span:last-child{color:#c9ced8;font-size:1.2vw;min-height:1.7vw}',
    '.ptv-person .ptv-face{width:12vw;height:12vw;line-height:12vw;margin-bottom:.9vw;border-radius:1.4vw;background:#2b2f39;font-size:5vw;font-weight:700}.ptv-person.ptv-focus{outline:0!important}.ptv-person.ptv-focus .ptv-face{box-shadow:0 0 0 .3vw #0b0d12,0 0 0 .7vw #fff}',
    '.ptv-tools{margin-top:1.4vw;text-align:center}.ptv-tools .ptv-btn{margin:0 .5vw 1vw}.ptv-form{width:74vw;margin-bottom:1.8vw}.ptv-form .ptv-row{margin-top:1.5vw}#ptv-name{display:inline-block;margin:0;vertical-align:middle;width:32vw;height:3.6vw;padding:0 1.4vw;border:0;border-radius:.6vw;background:rgba(255,255,255,.14);color:#fff;font-size:1.5vw}#ptv-name.ptv-focus,#ptv-name:focus{background:#fff;color:#111}',
    '.ptv-btn.ptv-color{width:4.4vw;height:3.4vw;padding:0;color:#111;vertical-align:top}.ptv-btn.ptv-color.ptv-focus{outline:.35vw solid #fff!important;outline-offset:.2vw!important}',
    '.ptv-dots{display:flex;margin-bottom:2vw}.ptv-dots span{width:4vw;height:5vw;line-height:5vw;margin:0 .5vw;border-radius:.6vw;background:rgba(255,255,255,.14);text-align:center;font-size:2vw}.ptv-pad{width:30vw;display:grid;grid-template-columns:repeat(3,1fr);grid-gap:.9vw}.ptv-pad .ptv-btn{margin:0;padding:.9vw 0;text-align:center}',
    '.ptv-src{position:absolute;left:.4vw;top:.4vw;background:rgba(0,0,0,.8);border-radius:.3vw;padding:.1vw .5vw;font-size:1.05vw;font-weight:600}.ptv-src:before{content:"";display:inline-block;width:.7vw;height:.7vw;border-radius:50%;margin-right:.4vw;background:#c98500}.ptv-src.w:before{background:#3987e5}',
    '.ptv-share{text-align:center;margin-bottom:.8vw}.ptv-share b{font-size:4vw;line-height:1.1;margin-right:1vw}.ptv-share span{color:#c9ced8}.ptv-stats{display:flex;flex-wrap:wrap;justify-content:center;width:100%}.ptv-chart{width:46vw;font-size:1.3vw}.ptv-missing{width:28vw;margin-left:4vw;font-size:1.3vw;color:#c9ced8}.ptv-missing b{display:block;color:#fff;margin-bottom:.5vw}.ptv-missing div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.ptv-legend{display:flex;align-items:center;margin-bottom:1vw;color:#c9ced8}.ptv-legend i{width:1vw;height:1vw;border-radius:.25vw;margin-right:.6vw}.ptv-legend span{margin-right:2vw}.ptv-legend .w,.ptv-seg.w{background:#3987e5}.ptv-legend .p,.ptv-seg.p{background:#c98500}',
    '.ptv-month{display:flex;align-items:center;margin-bottom:.7vw}.ptv-month>span{width:8vw;color:#c9ced8}.ptv-month>span:last-child{width:6vw;padding-left:1vw;color:#fff}.ptv-month>div{flex:1;display:flex}.ptv-seg{height:1.5vw}.ptv-seg:last-child{border-radius:0 .3vw .3vw 0}.ptv-seg+.ptv-seg{border-left:.15vw solid #0b0d12}',
    '#ptv-who .ptv-wide{width:100%;padding-bottom:3vw}#ptv-who .ptv-tools input{margin:0 .5vw 1vw}',
    '.ptv-x{display:none}#ptv-app.ptv-v-seznam .ptv-grid{display:block}.ptv-v-seznam .ptv-grid .ptv-card,.ptv-b-seznam .ptv-line .ptv-card{display:flex;align-items:center;width:auto;margin:0 0 .9vw;text-align:left}.ptv-v-seznam .ptv-grid .ptv-card.ptv-focus,.ptv-b-seznam .ptv-line .ptv-card.ptv-focus{transform:none}',
    '.ptv-v-seznam .ptv-grid .ptv-img{flex:none;width:13vw;padding-top:7.3vw}.ptv-v-seznam .ptv-grid .ptv-poster .ptv-img,.ptv-b-seznam .ptv-line .ptv-img{flex:none;width:6.4vw;padding-top:9.6vw}#ptv-app.ptv-v-seznam .ptv-grid .ptv-t,#ptv-filter.ptv-b-seznam .ptv-line .ptv-t{flex:1;height:auto;max-height:none;padding:.5vw 1.6vw;font-size:1.6vw;font-weight:600;white-space:normal}.ptv-v-seznam .ptv-grid .ptv-more{min-height:5vw}',
    '.ptv-v-seznam .ptv-grid .ptv-x,.ptv-b-seznam .ptv-line .ptv-x{display:block;flex:none;width:52vw;padding:.5vw 1.6vw .5vw 0;font-size:1.25vw;line-height:1.45;color:#c9ced8}.ptv-x b{display:block;color:#ffb52e}.ptv-b-seznam .ptv-tag{display:none}',
    '#ptv-filter.ptv-b-mrizka .ptv-browsefilm{flex:none;height:14.5vw;padding-top:1vw}#ptv-filter.ptv-b-mrizka .ptv-browsefilm h1{font-size:2.5vw;margin-bottom:.4vw}.ptv-b-mrizka .ptv-browsefilm .ptv-meta{font-size:1.25vw;margin-bottom:.4vw}.ptv-b-mrizka .ptv-browsefilm .ptv-about{font-size:1.25vw}#ptv-filter.ptv-b-mrizka .ptv-line{flex:1;min-height:0;display:grid;grid-template-columns:repeat(7,1fr);grid-gap:1.3vw;align-content:start;grid-auto-rows:max-content;overflow-x:hidden;overflow-y:auto}.ptv-b-mrizka .ptv-line .ptv-card{width:auto;margin:0}',
    '#ptv-filter.ptv-b-seznam .ptv-line{flex:1;min-height:0;display:block;overflow-x:hidden;overflow-y:auto}.ptv-b-seznam.ptv-shown .ptv-browsefilm{display:none}.ptv-b-seznam .ptv-browsefilm{flex:none}.ptv-browsetools .ptv-btn{margin-bottom:.6vw}',
    '#ptv-me{padding:0;border-radius:50%;flex:none}#ptv-me .ptv-mini{display:block;width:3.6vw;height:3.6vw;margin:0;border-radius:50%;line-height:3.6vw;text-align:center;color:#111;font-size:1.9vw}#ptv-me.ptv-focus{box-shadow:0 0 0 .25vw #0b0d12,0 0 0 .6vw #fff}',
    '.ptv-now .ptv-face{box-shadow:0 0 0 .3vw #0b0d12,0 0 0 .6vw #3ccf74}.ptv-links{display:flex;justify-content:center;margin:.4vw 0 1vw}.ptv-link{display:flex;align-items:center;width:25vw;margin:0 1vw;padding:1.1vw 1.4vw;border-radius:1.2vw;background:#171a22;border:.25vw solid #6b7280}.ptv-link svg{flex:none;width:5.4vw;height:5.4vw;margin-right:1.3vw;border-radius:1.2vw}.ptv-link b,.ptv-link span{display:block}.ptv-link b{font-size:1.7vw}.ptv-link span{font-size:1.3vw;font-weight:600;color:#c9ced8}',
    '.ptv-link.yes{border-color:#3ccf74;box-shadow:0 0 1.6vw rgba(60,207,116,.55)}.ptv-link.yes span{color:#7ddc8f}.ptv-link.no{border-color:#f0524f;box-shadow:0 0 1.6vw rgba(240,82,79,.5)}.ptv-link.no span{color:#ff9a97}',
    '.ptv-fakes{width:74vw}.ptv-fakes>div{display:flex;align-items:center;margin-bottom:.9vw}.ptv-fakes span{flex:1;min-width:0;margin-right:1.6vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.ptv-on{box-shadow:inset 0 -.3vw 0 #ffb52e}'
  ].join('\n');

  /* ---------- pomocné funkce ---------- */

  var WATCHING = '/nejsledovanejsi-online-videa';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function el(tag, props, children) {
    var node = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k === 'text') node.textContent = props[k];
      else if (k === 'onclick') node.onclick = props[k];
      else node.setAttribute(k, props[k]);
    });
    (children || []).forEach(function (c) { if (c) node.appendChild(c); });
    return node;
  }

  function load(key) {
    try {
      var value = JSON.parse(localStorage.getItem(PERSONAL.indexOf(key) < 0 ? key : own(key)));
      return Array.isArray(value) ? value : [];
    } catch (e) { return []; }
  }
  function store(key, value) {
    try { localStorage.setItem(PERSONAL.indexOf(key) < 0 ? key : own(key), JSON.stringify(value)); } catch (e) { /* plné úložiště */ }
  }
  function session(key, value) {
    try {
      if (value === undefined) return sessionStorage.getItem(key);
      if (value === null) sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, value);
    } catch (e) { /* nedostupné úložiště */ }
    return null;
  }

  /* ---------- záznam činnosti ---------- */

  // Záznam vidí každý v domácí síti: nepatří do něj názvy filmů, hledaná slova ani údaje o účtu.
  var logTimer = 0;

  function two(n) { return (n < 10 ? '0' : '') + n; }

  function note(text) {
    var d = new Date();
    var stamp = d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()) + ' ' +
      two(d.getHours()) + ':' + two(d.getMinutes()) + ':' + two(d.getSeconds());
    var list = load(LOG_KEY);
    list.push(stamp + '  ' + text);
    store(LOG_KEY, list.slice(-100));
    if (load(PAIR_KEY)[0]) store(LOG_COPY, load(LOG_COPY).concat(stamp + '  ' + text).slice(-150));
    if (!logTimer) logTimer = setTimeout(sendLog, 1000);
  }

  // Co se nepodaří odeslat, zůstane v úložišti a odešle se příště.
  function sendLog() {
    var list = load(LOG_KEY);
    logTimer = 0;
    if (!list.length) return;
    logTimer = -1;
    fetch(LOG_URL, { method: 'POST', body: list.join('\n') }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      var sent = list[list.length - 1], now = load(LOG_KEY);
      store(LOG_KEY, now.slice(now.lastIndexOf(sent) + 1));
      logTimer = load(LOG_KEY).length ? setTimeout(sendLog, 1000) : 0;
    }).catch(function () { logTimer = setTimeout(sendLog, 30000); });
  }

  function pageName() {
    var path = location.pathname;
    if (path === '/') return 'úvod';
    if (LISTS[path]) return LISTS[path];
    if (/^\/hledej\//.test(path)) return 'výsledky hledání';
    return $('#video-wrap') ? 'film' : 'jiná stránka webu';
  }

  function watchErrors() {
    var count = 0;
    function report(kind, error) {
      if (++count > 5) return;
      var text = String(error && error.message || error).replace(/https?:\/\/\S+|\/\S*\/\S*/g, '(adresa)').slice(0, 200);
      note('CHYBA ' + kind + ': ' + text);
    }
    window.addEventListener('error', function (e) {
      if (e.message) report(e.filename && e.filename !== location.href ? 've skriptu webu' : 've stránce', e.message + ' (řádek ' + e.lineno + ')');
    });
    window.addEventListener('unhandledrejection', function (e) { report('na pozadí', e.reason); });
  }

  function watchVideo() {
    var waiting = 0, seeking = 0;
    function on(name, fn) {
      // Události videa nebublají, ale na dokumentu je jde zachytit cestou dolů.
      document.addEventListener(name, function (e) { if (e.target === video()) fn(e.target); }, true);
    }
    function at(v) { return time(v.currentTime) + (duration() ? ' / ' + time(duration()) : ''); }
    on('playing', function (v) {
      // Film hraje, ale stránka ho může zakrývat. Ze zvuku se to nepozná, proto to patří do záznamu.
      var top = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 5), box = $('#ptv-own') || $('#video-wrap');
      if (top && box && !box.contains(top)) note('CHYBA: obraz filmu je zakrytý');
      note('video hraje, ' + at(v) + (waiting ? ', načítalo se ' + ((Date.now() - waiting) / 1000).toFixed(1) + ' s' : ''));
      waiting = 0;
    });
    on('waiting', function (v) { if (!waiting) { waiting = Date.now(); note('video čeká na data, ' + at(v)); } });
    on('pause', function (v) { note('video stojí, ' + at(v)); });
    on('ended', function () { note('video skončilo'); });
    on('seeking', function (v) { seeking = Date.now(); note('skok na ' + at(v)); });
    on('seeked', function (v) { note('skok hotov za ' + ((Date.now() - seeking) / 1000).toFixed(1) + ' s, ' + at(v)); });
    on('loadedmetadata', function (v) {
      note('rozlišení videa ' + v.videoWidth + 'x' + v.videoHeight);
      applyFit();
      if (player.osd) $('#ptv-title').textContent = player.title + (v.videoWidth ? '   ' + v.videoWidth + ' × ' + v.videoHeight : '');
    });
    on('resize', applyFit);
    on('error', function (v) { waiting = 0; note('CHYBA videa, kód ' + (v.error ? v.error.code : '?') + ', ' + at(v)); });
  }

  function time(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    var h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60;
    return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function visible(node) {
    var r = node.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    var s = getComputedStyle(node);
    return s.visibility !== 'hidden' && s.display !== 'none' && !node.disabled;
  }

  function isTextInput(node) {
    if (!node) return false;
    if (node.tagName === 'TEXTAREA') return true;
    return node.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|hidden|file|image|reset)$/.test(node.type);
  }

  /* ---------- pohyb zvýraznění šipkami ---------- */

  var FOCUSABLE = 'a[href],button,input:not([type=hidden]),select,textarea,[role=button]';
  var current = null;
  var leftAt = null; // film, od kterého se odskočilo k hledání
  var mode = null; // 'app' | 'player' | 'web'

  function openDialog() {
    return $all('.dialog').filter(function (d) {
      return !d.classList.contains('hidden') && visible(d);
    })[0] || null;
  }

  function scope() {
    return openDialog() || $('#ptv-menu') || $('#ptv-who') || (mode === 'app' ? $('#ptv-family') || $('#ptv-filter') || $('#ptv-app') : document.body);
  }

  function candidates() {
    return $all(FOCUSABLE, scope()).filter(visible);
  }

  function setFocus(node) {
    if (current && current !== node) current.classList.remove('ptv-focus');
    current = node || null;
    if (!node) return;
    node.classList.add('ptv-focus');
    if (node.__show) node.__show();
    if (node.scrollIntoView && !(node.closest && node.closest('#ptv-head,#ptv-menu,#ptv-exitweb,.ptv-pad'))) {
      node.scrollIntoView({ block: 'center', inline: 'center' });
      // U výběru kvality je vidět film celý od začátku.
      if (node.closest && node.closest('.ptv-opts')) $('#ptv-body').scrollTop = 0;
    }
  }

  function ensureFocus() {
    if (current && document.contains(current) && scope().contains(current) && visible(current)) return true;
    var list = candidates();
    var preferred = list.filter(isTextInput)[0];
    setFocus(openDialog() && preferred ? preferred : list[0]);
    return false;
  }

  function move(key) {
    if (!ensureFocus()) return;
    // Šipka dolů z horní lišty vrací k filmu, od kterého jsme odskočili tlačítkem Zpět.
    if (key === KEY.DOWN && leftAt && current.closest('#ptv-head')) {
      var target = leftAt;
      leftAt = null;
      if (document.contains(target)) { setFocus(target); return; }
    }
    if (key === KEY.DOWN && current.__down) { setFocus(current.__down); return; }
    var a = current.getBoundingClientRect();
    var horizontal = key === KEY.LEFT || key === KEY.RIGHT;
    var sign = key === KEY.RIGHT || key === KEY.DOWN ? 1 : -1;
    var best = null, bestScore = Infinity;
    candidates().forEach(function (node) {
      if (node === current) return;
      var b = node.getBoundingClientRect();
      var along = horizontal
        ? (b.left + b.width / 2 - a.left - a.width / 2) * sign
        : (b.top + b.height / 2 - a.top - a.height / 2) * sign;
      if (along <= 4) return;
      var gap = horizontal
        ? Math.max(0, b.top - a.bottom, a.top - b.bottom)
        : Math.max(0, b.left - a.right, a.left - b.right);
      // Vlevo a vpravo zůstáváme ve stejném řádku.
      if (horizontal && gap > 0) return;
      // Pod horní lištou mohou být odrolované filmy, do stran na ně nepřeskakujeme.
      if (horizontal && !node.closest('#ptv-head') !== !current.closest('#ptv-head')) return;
      var side = horizontal
        ? Math.abs(b.top + b.height / 2 - a.top - a.height / 2)
        : Math.abs(b.left + b.width / 2 - a.left - a.width / 2);
      var score = along + gap * 0.8 + side * 0.1;
      if (score < bestScore) { bestScore = score; best = node; }
    });
    if (best) setFocus(best);
  }

  function activate() {
    if (!ensureFocus()) return;
    if (isTextInput(current)) current.focus(); // otevře klávesnici televize
    else current.click();
  }

  /* ---------- profily ---------- */

  // Profily jsou zatím uložené v tomto zařízení. První profil používá původní historii bez přípony.
  var COLORS = ['#ffb52e', '#7cb7ff', '#8fe0a8', '#f39ab5', '#c3a6ff', '#ff9a76'];
  var AGES = [7, 12, 15, 17];
  // 17 = vše kromě 18+. Jediná volba, která ukáže i tituly bez hodnocení.
  function ageName(a) { return a === 17 ? 'vše kromě 18+' : 'do ' + a + ' let'; }
  var UNSURE = 99; // hodnocení se nepodařilo ověřit, titul zůstane skrytý

  function profiles() {
    var list = load(PROFILES_KEY).filter(function (p) { return p && p.id && p.name; });
    return list.length ? list : [{ id: 'p1', name: 'Já', kid: 0, color: COLORS[0] }];
  }
  function profile() {
    var list = profiles(), id = session(PROFILE_KEY);
    return list.filter(function (p) { return p.id === id; })[0] || list[0];
  }
  // Věková hranice dětského profilu, u dospělého 0.
  function kid() { return profile().kid || 0; }
  // Kdo smí skrývat falešné soubory, určuje správce v mobilu. Bez jeho volby dospělí ano, děti ne.
  function mayFake() { var p = profile(); return p.fejk === 0 || p.fejk === 1 ? p.fejk === 1 : !p.kid; }
  // Nastavení patří správci rodiny. Co v něm smí měnit, zaškrtává správce v mobilu a hlídá i server. Bez rodiny spravuje zařízení dospělý.
  function bossId() { return load(BOSS_KEY)[0] || 'p1'; }
  function isBoss() { return !kid() && (!paired() || bossId() === profile().id); }
  function may(what) { return isBoss() && (paired() ? (load(BOSS_KEY)[1] || []).indexOf(what) >= 0 : what !== 'webshare' && what !== 'prehrajto'); }
  function enterSettings() {
    if (!paired()) { withPin(openSettings, openMe); return; }
    var pin = profile().pin;
    if (pin) { checkPin('PIN správce rodiny', 'Zapomenutý PIN změní správce v mobilu.', pin.split(':'), openSettings, openMe); return; }
    whoScreen('Nastavení je zamčené', [
      el('div', { 'class': 'ptv-hint', text: 'Otevře se, až správce v mobilu nastaví PIN správce rodiny.' }),
      el('div', { 'class': 'ptv-tools' }, [el('button', { 'class': 'ptv-btn', text: 'Zpět', onclick: openMe })])
    ], openMe);
  }
  function mustChoose() {
    var list = profiles(), id = session(PROFILE_KEY);
    return (list.length > 1 || !!list[0].pin) && !list.some(function (p) { return p.id === id; });
  }

  // Osobní údaje má každý profil zvlášť.
  function own(key, id) {
    id = id || (PERSONAL.indexOf(key) >= 0 ? profile().id : 'p1');
    return id === 'p1' ? key : key + '@' + id;
  }

  function enter(p) {
    var first = mode !== 'app' || !$('#ptv-app');
    session(PROFILE_KEY, p.id);
    [WANT_KEY, GROUP_KEY, SERIES_KEY, WS_FOUND, WEB_KEY, FILTER_KEY, BROWSE_KEY, LUCKY_KEY, RESCUE_KEY, 'ptv-last'].forEach(function (k) { session(k, null); });
    note('profil: ' + (p.kid ? 'dětský' : 'dospělý'));
    closeWho();
    if (first) route(); else visit('/');
  }

  function closeWho() {
    var who = $('#ptv-who');
    if (who) who.parentNode.removeChild(who);
    setFocus(null);
  }

  // Vymění obrazovku profilů. back = kam vede tlačítko Zpět.
  function whoScreen(title, nodes, back) {
    closeWho();
    mode = 'app';
    document.documentElement.classList.add('ptv-lock');
    var view = el('div', { id: 'ptv-who' }, [el('h1', { text: title })].concat(nodes));
    view.__back = back;
    document.body.appendChild(view);
    ensureFocus();
    return view;
  }

  // Obrázky kreslí aplikace sama, aby vypadaly všude stejně.
  var FACES = (function () {
    var D = '#14161d', M = '#2c3142', W = '#eef0f5', SKIN = '#e3ad86', RED = '#d8343f', GOLD = '#e8b04a';
    function round(x, y, r, c) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>'; }
    function shape(d, c) { return '<path d="' + d + '" fill="' + c + '"/>'; }
    function line(d, c, w) { return '<path d="' + d + '" fill="none" stroke="' + (c || D) + '" stroke-width="' + (w || 3) + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
    function body(c) { return shape('M6 100q3-22 27-27h34q24 5 27 27z', c); }
    var face = shape('M30 38h40v20q-2 20-20 24-18-4-20-24z', SKIN), neck = shape('M41 70h18v14H41z', '#c98f69');
    var shades = shape('M28 44h44l-3 10q-2 5-8 5-6 0-9-9h-4q-3 9-9 9-6 0-8-5z', D) + line('M34 48l5 5M57 48l5 5', '#6b7389', 2);
    return {
      ninja: ['Ninja', shape('M72 34l22-8-8 11 10 7-24-2z', RED) + body(D) + shape('M50 12c21 0 29 15 29 33S68 82 50 82 21 63 21 45s8-33 29-33z', M) + shape('M24 41q26-7 52 0 1 9-3 15-23-5-46 0-4-6-3-15z', SKIN) + shape('M31 45l14 5q-8 6-14-5zM69 45l-14 5q8 6 14-5z', D) + shape('M22 30q28-9 56 0l1 9q-29-8-58 0z', RED)],
      vlk: ['Vlk', shape('M17 8l25 23-22 22zM83 8L58 31l22 22z', '#4d566b') + shape('M23 20l12 13-11 10zM77 20L65 33l11 10z', D) + shape('M50 24l26 12 10 24-16 8-20 26-20-26-16-8 10-24z', '#6f7a92') + shape('M14 60l24-4 12 18 12-18 24 4-16 8-20 26-20-26z', '#dfe3ec') + shape('M50 24l9 24-9 26-9-26z', '#8e99b0') + shape('M27 46l16 7-4 4q-8 0-12-11zM73 46l-16 7 4 4q8 0 12-11z', '#ffc93c') + shape('M43 76h14l-7 9z', D)],
      panter: ['Panter', shape('M18 14l24 12-22 24zM82 14L58 26l22 24z', D) + shape('M50 20c24 0 34 16 34 34 0 16-14 32-34 36C30 86 16 70 16 54c0-18 10-34 34-34z', '#1d202b') + shape('M50 60l15 8q-3 14-15 18-12-4-15-18z', '#343a4d') + shape('M24 46q12-3 20 9-15 4-20-9zM76 46q-12-3-20 9 15 4 20-9z', '#9be15d') + shape('M36 47l2 9-4-3zM64 47l-2 9 4-3z', D) + shape('M43 62h14l-7 8z', '#0a0b10') + line('M50 70v5M50 75q-5 5-10 2M50 75q5 5 10 2', '#8993ab', 2) + line('M32 68L12 64M32 73l-18 4M68 68l20-4M68 73l18 4', '#8993ab', 1.5)],
      lebka: ['Lebka', shape('M50 10c-24 0-36 15-36 34 0 13 6 20 14 24v14q0 7 7 7h30q7 0 7-7V68c8-4 14-11 14-24 0-19-12-34-36-34z', W) + shape('M24 46q2-10 13-9 9 1 9 9-1 11-11 12-11 0-11-12zM76 46q-2-10-13-9-9 1-9 9 1 11 11 12 11 0 11-12z', D) + round(35, 48, 3, RED) + round(65, 48, 3, RED) + shape('M50 56l6 12h-12z', D) + line('M37 75v13M46 75v13M54 75v13M63 75v13M32 75h36', D, 2.5)],
      astronaut: ['Astronaut', body(W) + shape('M30 76h40v8H30z', '#f07a2b') + round(50, 46, 35, W) + round(50, 46, 35, 'none') + shape('M50 20c20 0 28 11 28 26S68 71 50 71 22 61 22 46s8-26 28-26z', '#1b2440') + shape('M22 46c0 15 10 25 28 25s28-10 28-25q-12 12-28 10T22 46z', '#3e63c9') + line('M32 38q4-9 14-10', '#fff', 4) + round(63, 36, 1.6, '#fff') + round(56, 43, 1.1, '#fff') + round(68, 45, 1.1, '#fff')],
      samuraj: ['Samuraj', body('#3a1519') + shape('M20 46L8 74l20 6 4-26zM80 46l12 28-20 6-4-26z', '#8f1f29') + face + shape('M28 56q22 8 44 0l-4 20q-18 18-36 0z', '#6d1720') + line('M38 68q12-6 24 0M40 75h20', W, 2.5) + shape('M33 48l13 4q-8 5-13-4zM67 48l-13 4q8 5 13-4z', D) + shape('M50 16q32 2 34 30-34-12-68 0 2-28 34-30z', D) + shape('M16 46q34-12 68 0l2 5q-36-11-72 0z', RED) + shape('M50 32C34 30 24 20 24 4q10 18 26 18T76 4q0 16-10 23-7 5-16 5z', GOLD) + round(50, 29, 5, RED)],
      rytir: ['Rytíř', shape('M50 20Q52 0 78 4q16 4 16 22-10-12-22-8-12 4-16 12z', RED) + body('#59627a') + shape('M50 14c20 0 29 12 29 30v22q-8 16-29 24-21-8-29-24V44c0-18 9-30 29-30z', '#a9b3c8') + shape('M50 14c20 0 29 12 29 30v22q-8 16-29 24z', '#8591ab') + shape('M24 42h22v8H25zM54 42h22l-1 8H54z', D) + shape('M47 30h6v56l-3 2-3-2z', GOLD) + line('M32 62v8M39 64v9M61 64v9M68 62v8', D, 3)],
      detektiv: ['Detektiv', body('#7a6147') + shape('M28 72l22 28L26 84zM72 72L50 100l24-16z', '#a08463') + neck + face + shape('M30 38h40v14q-20 6-40 0z', '#8c5f44') + round(41, 48, 2.6, W) + round(59, 48, 2.6, W) + line('M43 68q8 4 15-1') + shape('M30 32q2-22 12-22 5 0 8 4 3-4 8-4 10 0 12 22z', M) + shape('M29 27h42l2 9H27z', RED) + shape('M8 40q16-9 42-9t42 9q-16 7-42 7T8 40z', D)],
      upir: ['Upír', shape('M8 100L14 56l20 20h32l20-20 6 44z', D) + shape('M17 66l19 14 14 20H20zM83 66L64 80 50 100h30z', '#a3182a') + shape('M28 34h44v26q-4 20-22 27-18-7-22-27z', '#dfe3ea') + shape('M24 52q-4-40 26-40t26 40l-6-14q-10 0-20 12-10-12-20-12z', D) + shape('M33 51l13 4q-9 6-13-4zM67 51l-13 4q9 6 13-4z', RED) + line('M31 46l14 5M69 46l-14 5', D, 2.5) + shape('M39 70h22q-3 6-11 6t-11-6z', '#7d1020') + shape('M42 70h5l-2.5 7zM53 70h5l-2.5 7z', '#fff')],
      kyborg: ['Kyborg', body(M) + shape('M40 72h20v14H40z', '#59627a') + shape('M50 10c19 0 27 12 27 28v22L64 80H36L23 60V38c0-16 8-28 27-28z', '#c5ccda') + shape('M50 10c19 0 27 12 27 28v22L64 80H50z', '#9aa4b9') + shape('M20 38h60l-4 15H24z', D) + line('M30 45.5h40', '#2fe3ff', 5) + line('M40 64h20M43 71h14', '#59627a', 3) + line('M50 10v16M23 60l12 4M77 60l-12 4', '#6f7a92', 2) + shape('M14 40h6v16h-6zM80 40h6v16h-6z', '#59627a')],
      dj: ['DJ', body(D) + line('M36 78l14 14 14-14', '#2fe3ff', 3) + neck + face + shape('M30 56q5 6 12 5 8-4 16 0 7 1 12-5v4q-2 22-20 26-18-4-20-26z', '#3b2519') + line('M43 69h14', SKIN, 3) + shape('M30 30h40v12H30z', SKIN) + shape('M28 40q-2-26 22-26t22 26q-8-10-22-10t-22 10z', '#3b2519') + shades + line('M22 48q-2-40 28-40t28 40', RED, 5) + '<rect x="14" y="42" width="13" height="24" rx="6" fill="' + RED + '"/><rect x="73" y="42" width="13" height="24" rx="6" fill="' + RED + '"/>'],
      rockerka: ['Rockerka', shape('M50 8C22 8 16 30 18 52q1 20-8 32 20 8 40 4t40-4q-9-12-8-32C84 30 78 8 50 8z', '#b0247a') + body(D) + shape('M32 74l18 24-26-10zM68 74L50 98l26-10z', M) + neck + face + shape('M26 46Q24 20 50 20q26 0 24 26-4-12-12-16-14 10-36 16z', '#d63a9a') + shades + shape('M42 68q4-3 8-1 4-2 8 1-3 6-8 6t-8-6z', RED) + line('M30 62v6M70 62v6', GOLD, 2.5)]
    };
  })();
  // Dřívější zvířátka. Profilu, který je měl, zůstane obrázek.
  var OLD_FACES = { kocka: 'panter', pes: 'vlk', medved: 'samuraj', liska: 'rockerka', kralik: 'dj', panda: 'ninja', sova: 'detektiv', tucnak: 'astronaut', robot: 'kyborg', duch: 'lebka' };
  function drawFace(node, p) {
    var key = OLD_FACES[p.face] || p.face;
    if (key && FACES.hasOwnProperty(key)) node.innerHTML = '<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">' + FACES[key][1] + '</svg>';
    if (p.photo) { node.setAttribute('data-photo', p.photo); showPhoto(node); }
  }

  // Fotku vybírá správce v mobilu. Než se stáhne, je vidět obrázek nebo písmeno.
  function photoOf(id) {
    return (load(PHOTOS_KEY).filter(function (x) { return x[0] === id; })[0] || [])[1] || '';
  }
  function showPhoto(node) {
    var data = photoOf(node.getAttribute('data-photo'));
    if (!data) return;
    node.textContent = '';
    node.style.background = 'url("' + data + '") center/cover no-repeat';
  }
  // Stáhne fotky, které tu chybí, a smaže ty, které už nikdo nemá.
  function fetchPhotos() {
    var wanted = profiles().map(function (p) { return p.photo; }).filter(Boolean), kept = load(PHOTOS_KEY), token = load(PAIR_KEY)[0];
    var used = kept.filter(function (x) { return wanted.indexOf(x[0]) >= 0; });
    if (used.length !== kept.length) store(PHOTOS_KEY, used);
    wanted.filter(function (id, i) { return wanted.indexOf(id) === i && !photoOf(id); }).reduce(function (before, id) {
      return before.then(function () { return askServer('fotka', { id: id }); }).then(function (answer) {
        if (load(PAIR_KEY)[0] !== token || !/^data:image\/jpeg;base64,[A-Za-z0-9+\/]+=*$/.test(answer.data)) return;
        store(PHOTOS_KEY, load(PHOTOS_KEY).filter(function (x) { return x[0] !== id; }).concat([[id, answer.data]]));
        $all('[data-photo="' + id + '"]').forEach(showPhoto);
        note('fotka profilu stažena');
      });
    }, Promise.resolve()).catch(function (e) { note('fotka profilu se nestáhla: ' + (e.code || 'bez spojení')); });
  }

  function badge(p, click) {
    var face = el('span', { 'class': 'ptv-face', text: p.id ? p.name.charAt(0).toUpperCase() : '+' });
    if (p.color) { face.style.background = p.color; face.style.color = '#111'; }
    drawFace(face, p);
    return el('button', { 'class': 'ptv-person', onclick: click }, [
      face, el('b', { text: p.name }), el('span', { text: p.kid && p.kid !== 17 ? ageName(p.kid) : '' })
    ]);
  }

  function leaveWho() {
    if (mustChoose()) { askExit(); return; }
    closeWho();
    if ($('#ptv-app')) ensureFocus(); else route();
  }

  // PIN nastavený v mobilu musí platit hned, proto se před vstupem zeptá správy. Bez spojení čeká nejvýš 4 vteřiny.
  var entering = false;
  function freshProfile(p, go) {
    if (!paired() || Math.abs(Date.now() - (load(PAIR_KEY)[2] || 0)) < 15000) { go(p); return; }
    if (entering) return;
    entering = true;
    var view = $('#ptv-who'), done = false;
    function next() {
      if (done) return;
      done = true;
      entering = false;
      if (!view || $('#ptv-who') !== view) return; // mezitím odešel jinam
      var now = profiles().filter(function (x) { return x.id === p.id; })[0];
      if (now) go(now); else openWho();
    }
    setTimeout(next, 4000);
    sync().then(next, next);
  }

  // Z dětského profilu se k dospělým dostane jen ten, kdo zná PIN.
  function people(now, back) {
    return profiles().map(function (p) {
      var mine = now && p.id === now.id;
      var b = badge(p, function () {
        if (mine) { leaveWho(); return; }
        freshProfile(p, function (p) {
          if (p.pin) ownPin(p, back);
          else if (p.kid) enter(p);
          else withPin(function () { enter(p); }, back);
        });
      });
      if (mine) b.classList.add('ptv-now');
      return b;
    });
  }

  function openWho() {
    var now = mustChoose() ? null : profile(), list = people(now, openWho);
    // Nová rodina si tu založí první další profil, později se přidávají v Nastavení.
    if (list.length < 2 && !paired()) list.push(badge({ name: 'Přidat' }, function () { withPin(function () { editProfile(null, openWho); }, openWho); }));
    whoScreen('Kdo se dívá?', [el('div', { 'class': 'ptv-people' }, list)], leaveWho);
    if (now) setFocus($('.ptv-now') || list[0]);
  }

  // Obrazovka pod avatarem: přepnutí profilu, stav propojení a pro dospělé nastavení.
  function openMe() {
    var me = profile(), list = people(me, openMe), ws = wsState(), site = noSite() ? 'off' : signedIn() ? 'yes' : 'no';
    function button(text, click) { return el('button', { 'class': 'ptv-btn', text: text, onclick: click }); }
    var ready = ws === 'vip' && site !== 'no';
    var view = whoScreen(me.name, [
      el('div', { 'class': 'ptv-people' }, list),
      me.kid ? null : el('div', { 'class': 'ptv-links' }, [
        linkBox('webshare', 'Webshare', ws === 'vip' ? 'yes' : 'no', ws === 'vip' ? 'Připojeno' : ws ? 'Bez předplatného' : 'Nepřipojeno'),
        linkBox('prehrajto', 'Přehraj.to', site, { yes: 'Připojeno', no: 'Nepřipojeno', off: 'Vypnuto v nastavení' }[site])
      ]),
      me.kid || ready && paired() ? null : el('div', { 'class': 'ptv-hint', text: may('webshare') || may('prehrajto') ? 'Účty připojíte v Nastavení, nebo je připojí správce v mobilu.' : paired() ? 'Účty připojí správce v mobilu.' : 'Toto zařízení ještě není přihlášené do rodiny. Po přihlášení půjdou účty připojit z mobilu.' }),
      el('div', { 'class': 'ptv-tools' }, [
        me.kid || paired() ? null : button('Přihlásit rodinu', function () { withPin(function () { openLogin(openMe); }, openMe); }),
        button('Zobrazení: ' + viewName(), function () { pickView(openMe); }),
        me.kid || ws !== 'vip' ? null : button('18+', openAdult),
        isBoss() ? button('Nastavení', enterSettings) : null,
        list.length > 1 ? button('Odhlásit', signOut) : null,
        button('Zpět', leaveWho)
      ])
    ], leaveWho);
    view.__accounts = true;
    setFocus($('.ptv-now', view));
  }

  function signOut() {
    var app = $('#ptv-app');
    session(PROFILE_KEY, null);
    session(FILTER_KEY, null);
    kept = null;
    if (app) app.parentNode.removeChild(app);
    note('profil odhlášen');
    openWho();
  }

  // Vlastní značky, ne loga těch služeb.
  var MARKS = {
    webshare: '<rect width="100" height="100" fill="#2563c9"/><path d="M29 66a16 16 0 0 1 1-32 22 22 0 0 1 42 5 14 14 0 0 1 0 27Z" fill="#fff"/><path d="M50 42v26M39 58l11 12 11-12" fill="none" stroke="#2563c9" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>',
    prehrajto: '<rect width="100" height="100" fill="#f39a1d"/><circle cx="50" cy="50" r="31" fill="#fff"/><path d="M42 35v30l25-15Z" fill="#f39a1d" stroke="#f39a1d" stroke-width="5" stroke-linejoin="round"/>'
  };
  function linkBox(kind, name, state, text) {
    var box = el('div', { 'class': 'ptv-link ' + state });
    box.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true">' + MARKS[kind] + '</svg>';
    box.appendChild(el('div', {}, [el('b', { text: name }), el('span', { text: ({ yes: '✓ ', no: '✕ ' }[state] || '') + text })]));
    return box;
  }

  // Jen pro správce rodiny. PIN se zadává při vstupu, uvnitř už ne.
  function openSettings() {
    function button(text, click) { return el('button', { 'class': 'ptv-btn', text: text, onclick: click }); }
    // Svoje jméno a obrázek si správce rodiny změní vždy, ostatní profily jen s povolením.
    var list = profiles().filter(function (p) { return p.id === profile().id || may('profily') || may('piny') || may('vek') && p.id !== 'p1'; })
      .map(function (p) { return badge(p, function () { editProfile(p, openSettings); }); });
    if (may('profily')) list.push(badge({ name: 'Přidat' }, function () { editProfile(null, openSettings); }));
    whoScreen('Nastavení', [
      el('div', { 'class': 'ptv-hint', text: 'Vyberte profil, který chcete upravit.' }),
      el('div', { 'class': 'ptv-people' }, list),
      el('div', { 'class': 'ptv-tools' }, [
        may('piny') ? button(hasPin() ? 'Rodičovský PIN' : 'Nastavit rodičovský PIN', pinSettings) : null,
        may('fejky') ? button('Skryté soubory (' + hiddenFakes().length + ')', openFakes) : null,
        wsState() === 'vip' ? button('Odkud se přehrává', openStats) : null
      ]),
      el('div', { 'class': 'ptv-tools', style: 'margin-top:0' }, [
        button(paired() ? 'Rodina: ' + load(PAIR_KEY)[1] : 'Přihlásit rodinu', openManager),
        may('webshare') || may('prehrajto') ? null : button('Zpět', openMe)
      ]),
      !may('webshare') && !may('prehrajto') ? null : el('div', { 'class': 'ptv-tools', style: 'margin-top:0' }, [
        !may('webshare') ? null : wsState() ? button('Odpojit Webshare', askWsLogout) : button('Připojit Webshare', function () { openAccount('webshare'); }),
        !may('prehrajto') || noSite() || !signedIn() ? null : button('Odpojit Přehraj.to', askSiteLogout),
        !may('prehrajto') || noSite() ? null : signedIn() ? button('Můj účet na Přehraj.to', openWeb) : button('Připojit Přehraj.to', function () { openAccount('prehrajto'); }),
        button('Zpět', openMe)
      ])
    ], openMe).__accounts = 'n';
  }

  function askWsLogout() {
    openMenu([['', [['Nechat připojený', function () {}], ['Odpojit', wsLogout]]]]);
    var menu = $('#ptv-menu');
    menu.insertBefore(el('div', { 'class': 'ptv-say', text: 'Odpojit Webshare na tomto zařízení? Filmy z něj se přestanou nabízet, dokud ho znovu nepřipojíte.' }), menu.firstChild);
  }

  function askSiteLogout() {
    openMenu([['', [['Nechat připojený', function () {}], ['Odpojit', function () {
      siteLogout().then(function () { note('Přehraj.to: odpojeno'); showCover(); location.reload(); })
        .catch(function (e) { note('CHYBA odpojení Přehraj.to: ' + e.message); });
    }]]]]);
    var menu = $('#ptv-menu');
    menu.insertBefore(el('div', { 'class': 'ptv-say', text: 'Odpojit Přehraj.to na tomto zařízení? Filmy z něj nepůjdou přehrát, dokud ho znovu nepřipojíte.' }), menu.firstChild);
  }

  // Údaje jdou rovnou na Webshare nebo Přehraj.to, správa je nevidí a do záznamu se nepíšou.
  var accountAnswer = null;
  function openAccount(service) {
    var title = service === 'webshare' ? 'Webshare' : 'Přehraj.to', busy = false;
    function field(hint, type) { return el('input', { 'class': 'ptv-field', type: type, maxlength: '100', placeholder: hint, autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false' }); }
    var name = field(service === 'webshare' ? 'Jméno nebo e-mail' : 'E-mail', 'text'), secret = field('Heslo k účtu', 'password');
    var say = el('div', { 'class': 'ptv-hint', text: 'Přihlaste se svým účtem na ' + title + '. Zařízení si ho zapamatuje.' });
    var send = el('button', { 'class': 'ptv-btn', text: 'Připojit', onclick: submit });
    function leave() { accountAnswer = null; openSettings(); }
    whoScreen('Připojit ' + title, [say, name, secret, el('div', { 'class': 'ptv-tools' }, [send, el('button', { 'class': 'ptv-btn', text: 'Zpět', onclick: leave })])], leave);
    name.__down = secret; secret.__down = send;
    name.__submit = function () { setFocus(secret); secret.focus(); };
    secret.__submit = submit;
    setFocus(name);

    function submit() {
      if (busy) return;
      if (!name.value.trim() || !secret.value) { say.textContent = 'Vyplňte jméno i heslo.'; setFocus(name.value.trim() ? secret : name); return; }
      busy = true;
      say.textContent = 'Přihlašuji…';
      accountAnswer = function (ok) {
        accountAnswer = null;
        if (!document.contains(secret)) return;
        busy = false;
        if (!ok) { say.textContent = 'Přihlášení se nepovedlo. Zkontrolujte jméno, heslo a internet.'; setFocus(secret); return; }
        secret.value = '';
        // Web ukáže účet až po novém načtení stránky.
        if (service === 'prehrajto') { showCover(); location.reload(); } else openSettings();
      };
      (service === 'webshare' ? wsRemote : siteRemote)(name.value.trim(), secret.value);
    }
  }

  /* ---------- zobrazení filmů ---------- */

  var VIEWS = [['rada', 'Řada'], ['mrizka', 'Mřížka'], ['seznam', 'Seznam']];
  function viewMode() { var v = load(VIEW_KEY)[0]; return VIEWS.some(function (x) { return x[0] === v; }) ? v : 'rada'; }
  function viewName() { return VIEWS.filter(function (x) { return x[0] === viewMode(); })[0][1]; }
  function applyView() {
    var app = $('#ptv-app');
    if (app) app.className = 'ptv-v-' + viewMode();
  }
  function pickView(after) {
    openMenu([['Zobrazení', VIEWS.map(function (v) {
      return [v[1], function () { store(VIEW_KEY, [v[0]]); applyView(); after(); }, v[0] === viewMode()];
    })]]);
    $('#ptv-menu').insertBefore(el('div', { 'class': 'ptv-hint', text: 'Platí jen pro tento profil. Řada ukazuje při listování velký popis, seznam má popis u každého filmu.' }), $('#ptv-menu').firstChild);
    setFocus($('#ptv-menu .ptv-on'));
  }

  // home = obrazovka, ze které se sem přišlo
  // kept = rozepsané údaje po návratu z nastavení PINu
  // welcome = první profil nové rodiny hned po přihlášení
  function editProfile(p, home, kept, welcome) {
    var list = profiles(), first = p && p.id === list[0].id;
    var draft = kept || (p ? { id: p.id, name: p.name, kid: p.kid, color: p.color, face: OLD_FACES[p.face] || p.face || '', photo: p.photo || '', pin: p.pin || '', fejk: p.fejk, m: p.m || 0 }
      : { id: 'p' + Date.now().toString(36), name: '', kid: 0, color: COLORS.filter(function (c) { return !list.some(function (x) { return x.color === c; }); })[0] || COLORS[0] });
    // Svůj vzhled změní správce rodiny vždy, u ostatních podle toho, co má povolené.
    var self = !!p && p.id === profile().id, look = self || may('profily') || !!welcome, boss = paired() && !!p && p.id === bossId();
    if (!p && !kept && !may('vek')) draft.kid = AGES[0];
    var back = home, photo = p && p.photo || '';
    var input = el('input', { id: 'ptv-name', type: 'text', maxlength: '20', placeholder: 'Jméno nebo přezdívka', autocomplete: 'off' });
    input.value = draft.name;
    var form = el('div', { 'class': 'ptv-form' }), say = el('div', { 'class': 'ptv-hint' });
    var view = whoScreen(welcome ? 'Kdo bude správcem rodiny?' : !p ? 'Nový profil' : look ? 'Upravit profil' : 'Profil ' + p.name, [form, say], back);
    draw();
    setFocus(look ? input : $('.ptv-on', form) || $('button', form));

    function line(label, nodes) { form.appendChild(el('div', { 'class': 'ptv-row' }, [el('span', { text: label })].concat(nodes))); }
    function choice(text, on, set) {
      var b = el('button', { 'class': 'ptv-btn' + (on ? ' ptv-on' : ''), text: text, 'data-keep': text, onclick: function () { set(); draw(text); } });
      return b;
    }
    function draw(keep) {
      form.textContent = '';
      if (look) line('Jméno', [input]);
      // První profil zůstává dospělý, jinak by neměl kdo profily spravovat.
      if (!first && !boss && may('vek')) line('Pro koho', [
        choice('Dospělý', !draft.kid, function () { draft.kid = 0; }),
        choice('Dítě', !!draft.kid, function () { draft.kid = draft.kid || AGES[0]; })
      ]);
      if (draft.kid && may('vek')) line('Filmy', AGES.map(function (a) { return choice(a === 17 ? 'Vše kromě 18+' : ageName(a), draft.kid === a, function () { draft.kid = a; }); }));
      if (look) line('Obrázek', (photo ? ['*'] : []).concat('', Object.keys(FACES)).map(function (id) {
        var mine = id === '*', name = mine ? 'Fotka' : id ? FACES[id][0] : 'Písmeno';
        var b = choice(name, mine ? !!draft.photo : !draft.photo && draft.face === id, function () { draft.photo = mine ? photo : ''; if (!mine) draft.face = id; });
        b.className += ' ptv-color ptv-pick';
        b.textContent = id ? '' : 'A';
        b.setAttribute('aria-label', name);
        b.style.background = draft.color;
        drawFace(b, mine ? { photo: photo } : { face: id });
        return b;
      }));
      if (look) line('Barva', COLORS.map(function (c, i) {
        var b = choice('Barva ' + (i + 1), draft.color === c, function () { draft.color = c; });
        b.className += ' ptv-color';
        b.textContent = draft.color === c ? '✓' : '';
        b.setAttribute('aria-label', 'Barva ' + (i + 1));
        b.style.background = c;
        return b;
      }));
      if (may('piny') && !welcome) line('PIN', draft.pin ? [
        el('button', { 'class': 'ptv-btn', text: 'Změnit PIN', 'data-keep': boss ? 'PIN' : 'PIN2', onclick: pickPin }),
        boss ? null : el('button', { 'class': 'ptv-btn', text: 'Zrušit PIN', 'data-keep': 'PIN', onclick: function () { draft.pin = ''; draw('PIN'); } })
      ].filter(Boolean) : [el('button', { 'class': 'ptv-btn', text: 'Nastavit PIN', 'data-keep': 'PIN', onclick: pickPin })]);
      line('', [
        el('button', { 'class': 'ptv-btn', text: p ? 'Uložit' : 'Vytvořit', onclick: save }),
        welcome ? null : el('button', { 'class': 'ptv-btn', text: 'Zpět', onclick: back }),
        p && !first && !boss && may('profily') ? el('button', { 'class': 'ptv-btn', text: 'Smazat profil', onclick: remove }) : null
      ].filter(Boolean));
      // Šipka dolů vede na vybranou hodnotu dalšího řádku, nakonec na uložení.
      $all('.ptv-row', form).forEach(function (row, i, rows) {
        if (rows[i + 1]) $all('input,button', row).forEach(function (n) { n.__down = $('.ptv-on', rows[i + 1]) || $('button', rows[i + 1]); });
      });
      say.textContent = welcome ? 'Napište jméno a vyberte obrázek. PIN a další profily přidá správce v mobilu.' : !p && !may('vek') ? 'Nový profil bude dětský, do 7 let. Věk změní správce v mobilu.' : !look && !may('vek') ? '' : draft.kid === 17 ? 'Dítě najde i horory a drsné filmy. Skryté zůstanou filmy s hodnocením 18+, videa poznaná podle názvu a sekce 18+.' : draft.kid ? 'Dítě uvidí jen filmy a seriály, u kterých aplikace zná věkové hodnocení. Ostatní zůstanou skryté.' : photo ? '' : 'Vlastní fotku přidá správce v mobilu.';
      if (keep) setFocus($('[data-keep="' + keep + '"]', view));
    }
    function pickPin() {
      draft.name = input.value;
      function again() {
        editProfile(p, home, draft);
        setFocus($('#ptv-who [data-keep="PIN"]'));
      }
      choosePin('PIN profilu', function (salt, hash) { draft.pin = salt + ':' + hash; again(); }, again);
    }
    function save() {
      draft.name = input.value.replace(/\s+/g, ' ').trim();
      if (!draft.name) { say.textContent = 'Napište prosím jméno.'; setFocus(input); return; }
      draft.m = Math.max(Date.now(), draft.m + 1 || 0);
      store(PROFILES_KEY, p ? list.map(function (x) { return x.id === p.id ? draft : x; }) : list.concat(draft));
      // Hned po založení zůstává vybraný ten, kdo profil založil.
      if (list.length === 1 && !session(PROFILE_KEY)) session(PROFILE_KEY, list[0].id);
      note(p ? 'profil upraven' : 'profil založen');
      syncSoon();
      if (draft.kid && !hasPin() && may('piny') && !boss) offerPin(home); else home();
    }
    function remove() {
      openMenu([['', [['Nechat', function () {}], ['Smazat', function () {
        store(PROFILES_KEY, list.filter(function (x) { return x.id !== p.id; }));
        PERSONAL.forEach(function (k) { try { localStorage.removeItem(own(k, p.id)); } catch (e) { /* nedostupné úložiště */ } });
        store(REMOVED_KEY, paired() ? load(REMOVED_KEY).concat([[p.id, Math.max(Date.now(), (p.m || 0) + 1)]]) : []);
        note('profil smazán');
        syncSoon();
        // Kdo smazal profil, ve kterém byl, si vybere jiný.
        if (session(PROFILE_KEY) === p.id) {
          session(PROFILE_KEY, null);
          var app = $('#ptv-app');
          if (app) app.parentNode.removeChild(app);
          kept = null;
          openWho();
        } else home();
      }]]]]);
      var menu = $('#ptv-menu');
      menu.insertBefore(el('div', { 'class': 'ptv-say', text: 'Smazat profil ' + p.name + ' i s jeho historií? Nejde to vrátit.' }), menu.firstChild);
    }
  }

  /* ---------- rodičovský PIN ---------- */

  function hasPin() { return !!load(PIN_KEY)[1]; }

  function pinHash(salt, pin) {
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pin)).then(function (bytes) {
      return Array.prototype.map.call(new Uint8Array(bytes), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    });
  }

  function withPin(done, back) {
    if (!hasPin()) { done(); return; }
    checkPin('Zadejte rodičovský PIN', '', load(PIN_KEY), done, back);
  }

  // Vlastní PIN profilu platí místo rodičovského. Nastavit a zrušit ho jde i ve správě v mobilu.
  function ownPin(p, back) {
    checkPin('PIN profilu ' + p.name, paired() ? 'Zapomenutý PIN změní správce v mobilu.' : '', p.pin.split(':'), function () { enter(p); }, back);
  }

  function checkPin(title, hint, saved, done, back) {
    askPin(title, hint, function (pin, retry) {
      var wrong = load(PIN_WRONG);
      var wait = Math.ceil(((wrong[1] || 0) - Date.now()) / 1000);
      if (wait > 0) { retry('Moc pokusů. Zkuste to znovu za ' + Math.min(wait, 60) + ' s.'); return; }
      pinHash(saved[0], pin).then(function (hash) {
        if (hash === saved[1]) { store(PIN_WRONG, []); done(); return; }
        var count = (wrong[0] || 0) + 1;
        store(PIN_WRONG, count >= 5 ? [0, Date.now() + 60000] : [count, 0]);
        retry(count >= 5 ? 'Moc pokusů. Zkuste to znovu za minutu.' : 'PIN nesouhlasí, zkuste to znovu.');
      });
    }, back);
  }

  // Nechá PIN zadat dvakrát a vrátí jen jeho otisk.
  function choosePin(title, done, back) {
    askPin(title, 'Čtyři číslice. Nepoužívejte PIN ke kartě.', function (pin) {
      askPin('Zadejte PIN ještě jednou', '', function (again) {
        if (again !== pin) { choosePin(title, done, back); $('#ptv-who .ptv-hint').textContent = 'PINy se lišily, zvolte ho prosím znovu.'; return; }
        var salt = Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
        pinHash(salt, pin).then(function (hash) { done(salt, hash); });
      }, back);
    }, back);
  }

  // after = kam po nastavení i po návratu, jinak do nastavení
  function newPin(after) {
    after = typeof after === 'function' ? after : openSettings;
    choosePin('Zvolte rodičovský PIN', function (salt, hash) {
      store(PIN_KEY, [salt, hash]);
      store(PIN_WRONG, []);
      note('rodičovský PIN nastaven');
      after();
    }, after);
  }

  function pinSettings() {
    if (!hasPin()) { newPin(); return; }
    whoScreen('Rodičovský PIN', [el('div', { 'class': 'ptv-tools' }, [
      el('button', { 'class': 'ptv-btn', text: 'Změnit PIN', onclick: newPin }),
      el('button', { 'class': 'ptv-btn', text: 'Zrušit PIN', onclick: function () { store(PIN_KEY, []); note('rodičovský PIN zrušen'); openSettings(); } }),
      el('button', { 'class': 'ptv-btn', text: 'Zpět', onclick: openSettings })
    ])], openSettings);
  }

  function offerPin(home) {
    whoScreen('Chcete nastavit rodičovský PIN?', [
      el('div', { 'class': 'ptv-hint', text: 'Bez PINu může dítě kdykoli přejít do dospělého profilu.' }),
      el('div', { 'class': 'ptv-tools' }, [
        el('button', { 'class': 'ptv-btn', text: 'Nastavit PIN', onclick: function () { newPin(home); } }),
        el('button', { 'class': 'ptv-btn', text: 'Teď ne', onclick: home })
      ])
    ], home);
  }

  // Číslice jdou zadat tlačítky na obrazovce i číslicemi na ovladači.
  function askPin(title, hint, done, back) {
    back = back || openWho;
    var typed = '', dots = el('div', { 'class': 'ptv-dots' }), say = el('div', { 'class': 'ptv-hint', text: hint });
    var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Smazat', '0', 'Zpět'].map(function (k) {
      return el('button', { 'class': 'ptv-btn', text: k, onclick: function () {
        if (k === 'Zpět') back();
        else if (k === 'Smazat') { typed = typed.slice(0, -1); draw(); }
        else digit(k);
      } });
    });
    var view = whoScreen(title, [say, dots, el('div', { 'class': 'ptv-pad' }, keys)], back);
    view.__digit = digit;
    draw();
    function draw() {
      dots.textContent = '';
      for (var i = 0; i < 4; i++) dots.appendChild(el('span', { text: i < typed.length ? '●' : '' }));
    }
    function digit(d) {
      if (typed.length >= 4) return;
      typed += d;
      draw();
      if (typed.length === 4) done(typed, function (text) { typed = ''; say.textContent = text; draw(); });
    }
  }

  /* ---------- dětský režim ---------- */

  // Věk podle hodnocení jednotlivých zemí. Co se nedá přečíst, se bere jako neznámé.
  var RATING = { U: 0, G: 0, PG: 8, 'PG-13': 13, R: 17, 'NC-17': 18, 'TV-Y': 0, 'TV-Y7': 7, 'TV-G': 0, 'TV-PG': 10, 'TV-14': 14, 'TV-MA': 18 };
  var ages = {}; // titul -> věk, -1 = neznámý

  function ratingAge(text) {
    text = String(text || '').trim().toUpperCase();
    if (RATING.hasOwnProperty(text)) return RATING[text];
    var n = /^(\d{1,2})(?:\D|$)/.exec(text);
    return n ? +n[1] : -1;
  }

  // Platí nejpřísnější z českého, slovenského a německého hodnocení, teprve pak britské nebo americké.
  function readAge(m) {
    var by = {};
    ((m.release_dates || m.content_ratings || {}).results || []).forEach(function (c) {
      (c.release_dates || [{ certification: c.rating }]).forEach(function (r) {
        by[c.iso_3166_1] = Math.max(by[c.iso_3166_1] === undefined ? -1 : by[c.iso_3166_1], ratingAge(r.certification));
      });
    });
    function top(list) { return Math.max.apply(null, list.map(function (c) { return by[c] === undefined ? -1 : by[c]; })); }
    if (m.adult) return 18;
    var near = top(['CZ', 'SK', 'DE']);
    if (near >= 0) return near;
    return by.GB >= 0 ? by.GB : top(['US']);
  }

  function ageById(type, id) {
    return remembered(type + ':' + id, function () {
      return tmdb(type + '/' + id, { append_to_response: type === 'tv' ? 'content_ratings' : 'release_dates' }).then(readAge);
    });
  }

  function ageKey(info) { return (info.season ? 's' : 'f') + '|' + info.key + '|' + (info.season ? '' : info.year); }

  function remembered(key, ask) {
    var known = load(AGE_KEY).filter(function (x) { return x[0] === key && (x[1] >= 0 || Date.now() - x[2] < 6048e5); })[0];
    if (known) { ages[key] = known[1]; return Promise.resolve(known[1]); }
    return ask().then(function (age) {
      ages[key] = age;
      store(AGE_KEY, [[key, age, Date.now()]].concat(load(AGE_KEY).filter(function (x) { return x[0] !== key; })).slice(0, 400));
      return age;
    }).catch(function (e) {
      if (e.message !== '404') note('CHYBA věkového hodnocení: ' + e.message);
      return UNSURE; // příště se zkusí znovu
    });
  }

  // Titul musí sedět přesně. Když se stejně jmenuje víc známých filmů, rozhoduje ten nejpřísnější.
  function ageOf(info) {
    var type = info.season ? 'tv' : 'movie';
    return remembered(ageKey(info), function () {
      return tmdb('search/' + type, info.season ? { query: info.title } : { query: info.title, year: info.year }).then(function (found) {
        var same = (found.results || []).filter(function (m) {
          var year = +(m.release_date || m.first_air_date || '').slice(0, 4) || 0;
          return (info.season || !info.year || !year || Math.abs(year - info.year) <= 1) && [m.title, m.name, m.original_title, m.original_name].some(function (n) { return n && parseName(n).key === info.key; });
        });
        same = same.filter(function (m, i) { return !i || m.vote_count >= 20; }).slice(0, 3);
        if (!same.length) return -1;
        return Promise.all(same.map(function (m) { return ageById(type, m.id); })).then(function (list) {
          var top = Math.max.apply(null, list);
          if (top === UNSURE) throw new Error('neověřeno');
          return top < 18 && list.some(function (a) { return a < 0; }) ? -1 : top;
        });
      });
    });
  }

  function suits(age) { return kid() === 17 ? age < 18 : age >= 0 && age <= kid(); }

  function kidPass(item) {
    if (!kid()) return true;
    var info = parseName(item.t || '');
    return !!info.key && suits(ages.hasOwnProperty(ageKey(info)) ? ages[ageKey(info)] : UNSURE);
  }

  // Zjistí věk u všech titulů v seznamu. U dospělého profilu se na nic neptá.
  function kidCheck(items) {
    if (!kid()) return Promise.resolve(items);
    var seen = {}, titles = items.map(function (f) { return parseName(f.t || ''); }).filter(function (i) {
      var k = ageKey(i);
      if (!i.key || seen[k]) return false;
      return seen[k] = true;
    }).slice(0, 24);
    return Promise.all(titles.map(ageOf)).then(function () { return items; });
  }

  function watchedLine(lines, watched, title) {
    addLine(lines, title, oncePerShow(watched, function (h) { return parseName(h.title); }).slice(0, 12).map(function (h) {
      var info = parseName(h.title);
      var c = card({ url: h.url, file: h.title, title: info.season ? info.title + ' S' + two(info.season) + 'E' + two(info.episode) : info.title || h.title, img: h.img, left: h.pos ? time(h.pos) + ' / ' + time(h.dur) : '', src: sourceName(h.url), progress: h.pos ? Math.round(h.pos / h.dur * 100) : 0 });
      // Rozkoukaný film z vypnutého Přehraj.to se vyhledá na Webshare.
      if (noSite() && !isWs(h.url)) {
        c.setAttribute('data-film', h.url);
        c.onclick = function (e) { e.preventDefault(); openFilm({ title: info.season ? info.title + ' S' + two(info.season) + 'E' + two(info.episode) : info.title || h.title, year: info.season ? 0 : info.year }); };
      }
      if (hasTmdb()) findInfo(info).then(function (i) { if (i && i.back) $('.ptv-img', c).style.backgroundImage = 'url("' + i.back + '")'; });
      return c;
    }));
  }

  // Co profil viděl a už to nemá mezi rozkoukanými.
  function seenBefore() {
    var going = load(HISTORY_KEY).map(function (h) { return h.url; });
    return load(SEEN_KEY).filter(function (h) { return going.indexOf(h.url) < 0; });
  }

  function buildKidHome(body) {
    var limit = kid(), mine = el('div', {}), rest = el('div', {}), wait = el('div', { 'class': 'ptv-hint', text: 'Vybírám filmy a seriály…' });
    var tips = el('div', {});
    [mine, tips, rest, wait].forEach(function (n) { body.appendChild(n); });
    function named(list) { return list.map(function (h) { return { t: h.title }; }); }
    function passed(list) { return list.filter(function (h) { return kidPass({ t: h.title }); }); }
    function focusFirst() {
      if (!document.contains(body) || current !== body.__firstFocus || !isTextInput(current)) return;
      var c = $('.ptv-card', body);
      if (c) { setFocus(c); body.scrollTop = 0; }
    }
    var watched = load(HISTORY_KEY), seen = seenBefore().slice(0, 12);
    kidCheck(named(watched.concat(seen))).then(function () {
      if (!alive(body)) return;
      if (passed(watched).length) watchedLine(mine, passed(watched), 'Pokračovat ve sledování');
      if (passed(seen).length) watchedLine(mine, passed(seen), 'Podívat se znovu');
      tipsLine(tips);
      focusFirst();
    });
    var small = limit <= 7 ? '6' : '12';
    var plans = [[limit === 17 ? 'Rodinné filmy' : 'Filmy do ' + limit + ' let', 'discover/movie', { certification_country: 'DE', 'certification.lte': small, with_genres: limit <= 7 ? '16' : '10751' }]];
    if (limit <= 7) plans.push(['Rodinné filmy', 'discover/movie', { certification_country: 'DE', 'certification.lte': small, with_genres: '10751' }]);
    else plans.push(['Dobrodružné filmy', 'discover/movie', { certification_country: 'DE', 'certification.lte': small, with_genres: '12' }]);
    plans.push(['Seriály pro děti', 'discover/tv', { with_genres: '10762' }]);
    if (limit === 17) plans.unshift(['Oblíbené filmy tento týden', 'trending/movie/week', {}]);
    var shown = {};
    Promise.all(plans.map(function (plan) {
      return tmdb(plan[1], plan[2]).then(function (data) {
        var list = (data.results || []).filter(function (m) { return m.poster_path && /[a-z]/i.test(m.title || m.name || ''); }).slice(0, 18);
        return Promise.all(list.map(function (m) { return ageById(plan[1] === 'discover/tv' ? 'tv' : 'movie', m.id); })).then(function (found) {
          return list.filter(function (m, i) { return suits(found[i]); }).map(tmdbItem);
        });
      }).catch(function (e) { note('CHYBA dětského výběru: ' + e.message); return []; });
    })).then(function (rows) {
      if (!alive(body)) return;
      rows.forEach(function (films, i) {
        films = films.filter(function (f) { var k = (f.tv ? 's' : 'f') + f.id, old = shown[k]; shown[k] = 1; return !old; });
        if (films.length) addLine(rest, plans[i][0], films.map(filmCard));
      });
      if (rest.firstChild) body.removeChild(wait); else wait.textContent = 'Výběr pro děti se teď nepodařilo načíst. Zkuste to prosím za chvíli.';
      focusFirst();
      restoreFocus($all('.ptv-card', rest));
    });
  }

  /* ---------- odkud se přehrává ---------- */

  // Správce může Přehraj.to vypnout. Bez platného předplatného Webshare vypnutí neplatí, jinak by nebylo co hledat.
  function noSite() { return !!load(OFF_KEY)[0] && wsState() === 'vip'; }

  // Kde tento profil hledá (oba, ws, pt) a co má být první (auto, ws, pt).
  var WHERE_KEY = 'ptv-kde';
  var PLACES = [['oba', 'Oba zdroje'], ['ws', 'Jen Webshare'], ['pt', 'Jen Přehraj.to']];
  var ORDERS = [['auto', 'Nejlepší první'], ['ws', 'Webshare první'], ['pt', 'Přehraj.to první']];
  function place() {
    if (wsState() !== 'vip') return 'pt';
    return noSite() ? 'ws' : load(WHERE_KEY)[0] || 'oba';
  }
  function orderBy() { return load(WHERE_KEY)[1] || 'auto'; }
  function inPlace(f) { var p = place(); return p === 'oba' || (p === 'ws') === isWs(f.u); }
  function skipSite() { return noSite() || place() === 'ws'; }
  // Nálezy ze zvoleného zdroje dá dopředu, jinak pořadí nechá.
  function bySource(list, urlOf) {
    var first = orderBy();
    if (first === 'auto') return list;
    function mine(x) { return (first === 'ws') === isWs(urlOf(x)); }
    return list.filter(mine).concat(list.filter(function (x) { return !mine(x); }));
  }
  function placeName() { return PLACES.filter(function (x) { return x[0] === place(); })[0][1].replace('Jen ', '').replace('Oba zdroje', 'oba'); }

  function openPlaces() {
    var vip = wsState() === 'vip', both = vip && !noSite();
    function row(list, now, save) { return list.map(function (x) { return [x[1], function () { save(x[0]); }, x[0] === now]; }); }
    openMenu(both ? [
      ['Hledat v', row(PLACES, place(), function (v) {
        if (v === place()) return;
        store(WHERE_KEY, [v, orderBy()]);
        note('hledat v: ' + v);
        [SERIES_KEY, GROUP_KEY, RESCUE_KEY].forEach(function (k) { session(k, null); });
        visit(location.pathname);
      })],
      ['Řadit', row(ORDERS, orderBy(), function (v) {
        store(WHERE_KEY, [place(), v]);
        note('řadit: ' + v);
        if (dropFakes) dropFakes();
      })]
    ] : [['', [['Zavřít', function () {}]]]]);
    var menu = $('#ptv-menu');
    if (!both) menu.insertBefore(el('div', { 'class': 'ptv-say', text: vip ? 'Přehraj.to je vypnuté. Zapne ho správce.' : 'Webshare není připojený, hledá se jen na Přehraj.to.' }), menu.firstChild);
    else setFocus($('.ptv-on', menu));
  }

  function sourceName(url) { return isWs(url) ? 'Webshare' : 'Přehraj.to'; }
  function sourceOf(files) { var best = pickOptions(files, 0)[0]; return best ? sourceName(best.file.u) : ''; }

  // Proč se bere soubor z Přehraj.to: na Webshare chybí, není tam česky, nebo si ho divák sám vybral.
  function rememberWhy(o, i, options, title) {
    var why = o.ws ? '' : !options.some(function (x) { return x.ws; }) ? 'chybi' : i === 0 ? 'jazyk' : 'volba';
    session(WHY_KEY, JSON.stringify([o.file.u, why, title, copyMark(o.file)]));
  }

  // Zapisuje se zdroj a u chybějících filmů název. Kdo se díval, se nezapisuje.
  function countPlay() {
    if (wsState() !== 'vip') return;
    var why = [];
    try { why = JSON.parse(session(WHY_KEY)) || []; } catch (e) { /* neznámý důvod */ }
    if (why[0] !== player.url) why = [];
    var ws = isWs(player.url), reason = ws ? '' : why[1] || 'volba';
    store(STATS_KEY, [[player.url, ws ? 'w' : 'p', Date.now(), reason, /chybi|jazyk/.test(reason) ? why[2] : '']]
      .concat(load(STATS_KEY).filter(function (x) { return x[0] !== player.url; })).slice(0, 500));
  }

  var MONTHS = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];

  function openStats() {
    var now = new Date(), months = [], from = new Date(now.getFullYear(), now.getMonth() - 5, 1).getTime();
    for (var i = 5; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ id: d.getFullYear() + '-' + d.getMonth(), name: MONTHS[d.getMonth()], w: 0, p: 0 });
    }
    var list = load(STATS_KEY).filter(function (x) { return x[2] >= from; });
    list.forEach(function (x) {
      var d = new Date(x[2]), m = months.filter(function (m) { return m.id === d.getFullYear() + '-' + d.getMonth(); })[0];
      if (m) m[x[1]]++;
    });
    while (months.length > 1 && !months[0].w && !months[0].p) months.shift();
    function count(test) { return list.filter(test).length; }
    var ws = count(function (x) { return x[1] === 'w'; }), gone = count(function (x) { return x[3] === 'chybi'; }), foreign = count(function (x) { return x[3] === 'jazyk'; });
    var top = Math.max.apply(null, months.map(function (m) { return m.w + m.p; })) || 1;
    var verdict = !list.length ? 'Přehled se začne plnit, jakmile si něco pustíte.'
      : gone + foreign ? 'Bez Přehraj.to by chybělo: ' + gone + '. Bez češtiny nebo slovenštiny by bylo: ' + foreign + '.'
        : 'Všechno, co se zatím přehrálo, bylo i na Webshare.';
    if (list.length && list.length < 20) verdict += ' Na rozhodnutí je to ale zatím málo filmů.';
    if (noSite()) verdict += ' Přehraj.to je teď vypnuté.';

    function bar(n, kind) { var b = el('i', { 'class': 'ptv-seg ' + kind }); b.style.width = n / top * 100 + '%'; return n ? b : null; }
    var chart = el('div', { 'class': 'ptv-chart', role: 'img', 'aria-label': months.map(function (m) { return m.name + ': Webshare ' + m.w + ', Přehraj.to ' + m.p; }).join('; ') }, [
      el('div', { 'class': 'ptv-legend' }, [el('i', { 'class': 'w' }), el('span', { text: 'Webshare' }), el('i', { 'class': 'p' }), el('span', { text: 'Přehraj.to' })])
    ].concat(months.map(function (m) {
      return el('div', { 'class': 'ptv-month' }, [
        el('span', { text: m.name }), el('div', {}, [bar(m.w, 'w'), bar(m.p, 'p')]),
        el('span', { text: m.w || m.p ? m.w + ' + ' + m.p : '0' })
      ]);
    })));
    var names = list.filter(function (x) { return x[4]; }).map(function (x) { return x[4] + (x[3] === 'jazyk' ? ' (jen cizí jazyk)' : ''); })
      .filter(function (n, i, all) { return all.indexOf(n) === i; });
    var missing = names.length ? el('div', { 'class': 'ptv-missing' }, [el('b', { text: 'Co na Webshare chybělo' })].concat(names.slice(0, 8).map(function (n) { return el('div', { text: n }); }),
      names.length > 8 ? el('div', { text: 'a další: ' + (names.length - 8) }) : null)) : null;

    whoScreen('Odkud se přehrává', [
      el('div', { 'class': 'ptv-share' }, [
        el('b', { text: list.length ? Math.round(ws / list.length * 100) + ' %' : '–' }),
        el('span', { text: list.length ? 'z Webshare (' + ws + ' z ' + list.length + ' filmů a dílů, nejvýš za 6 měsíců)' : 'zatím bez údajů' })
      ]),
      el('div', { 'class': 'ptv-hint', text: verdict }),
      list.length ? el('div', { 'class': 'ptv-stats' }, [chart, missing]) : null,
      el('div', { 'class': 'ptv-tools' }, [
        paired() && !may('prehrajto') ? null : el('button', { 'class': 'ptv-btn', text: load(OFF_KEY)[0] ? 'Zapnout Přehraj.to' : 'Vypnout Přehraj.to', onclick: switchSite }),
        el('button', { 'class': 'ptv-btn', text: 'Zpět', onclick: openSettings }),
        list.length ? el('button', { 'class': 'ptv-btn', text: 'Vymazat přehled', onclick: function () { store(STATS_KEY, []); openStats(); } }) : null
      ])
    ], openSettings);
  }

  function switchSite() {
    var off = !load(OFF_KEY)[0];
    function change() {
      store(OFF_KEY, off ? [1] : []);
      store(OFF_TIME, [Math.max(Date.now(), (load(OFF_TIME)[0] || 0) + 1)]);
      syncSoon();
      [SERIES_KEY, GROUP_KEY, WANT_KEY].forEach(function (k) { session(k, null); });
      store(TIPS_KEY, []);
      note('hledání na Přehraj.to ' + (off ? 'vypnuto' : 'zapnuto'));
      closeWho();
      visit('/');
    }
    if (!off) { change(); return; }
    openMenu([['', [['Nechat zapnuté', function () {}], ['Vypnout', change]]]]);
    var menu = $('#ptv-menu');
    menu.insertBefore(el('div', { 'class': 'ptv-say', text: 'Filmy se budou hledat jen na Webshare. Kdykoli to můžete vrátit. Předplatné Přehraj.to tím nezrušíte, to se ruší na jejich webu.' }), menu.firstChild);
  }

  /* ---------- sekce 18+ ---------- */

  // PIN se zadává při každém otevření. Nic odsud se neukládá do historie, přehledu ani doporučení.
  var lastKey = Date.now();

  // Přehraj.to takový obsah neoznačuje, pozná se jen podle slov v názvu. Slova, která mívají i běžné filmy, tu schválně nejsou.
  var EXPLICIT = new RegExp('(^| )(' + [
    'porn[a-z]*', 'eroti(ka|k|cky|cke|cka|ckych|c|ca)', 'hentai', 'milfk?[a-z]?', 'creampie', 'blowjobs?', 'handjob', 'gangbang', 'cumshots?', 'deepthroat', 'bukkake', 'anal(ni|ne)?( sex)?', 'dildo', 'masturb[a-z]*', 'squirt(ing)?', 'bdsm',
    'mrd[ak][a-z]*', 'soulozi?', 'sukani', 'kundic?k?[a-z]?', 'kour(eni|i) (ptaka|pera)', 'nadrzen[a-z]*',
    '(hardcore|amatersk[a-z]*|lesb[a-z]*|skupinov[a-z]*|domaci|tvrdy|oralni) sex', 'sex ?(video|tape|party)', 'sexvide[a-z]*',
    'onlyfans', 'brazzers', 'xvideos', 'xhamster', 'youporn', 'redtube', 'bangbros', 'naughty ?america', 'reality ?kings', 'digital ?playground', 'fake ?(taxi|hub|agent)', 'czech ?(casting|streets|couples|massage|harem|wife ?swap)', 'legal ?porno', 'team ?skeet'
  ].join('|') + ')( |$)|[a-z0-9] xxx( |$)');
  function explicit(name) {
    return /(^|[^\d])18 ?\+/.test(name) || EXPLICIT.test(plain(name).replace(/[^a-z0-9]+/g, ' ').trim());
  }
  // Co naznačuje nezletilé, se neukáže nikde, ani za PINem.
  function banned(name) { return /(^| )(underage|preteen|pre teen|jailbait|lolit[a-z]*|nezletil[a-z]*|pthc)( |$)/.test(plain(name).replace(/[^a-z0-9]+/g, ' ')); }
  function secret() { return !!(player.file && player.file.x) || session(SECRET_KEY) === player.url; }

  function openAdult() {
    if (kid()) return;
    if (hasPin()) { withPin(adultScreen, leaveWho); return; }
    whoScreen('Sekce 18+ se otevírá jen s PINem', [
      el('div', { 'class': 'ptv-hint', text: 'PIN zatím není nastavený. Bude chránit i dospělé profily.' }),
      el('div', { 'class': 'ptv-tools' }, [
        el('button', { 'class': 'ptv-btn', text: 'Nastavit PIN', onclick: function () { newPin(leaveWho); } }),
        el('button', { 'class': 'ptv-btn', text: 'Zpět', onclick: leaveWho })
      ])
    ], leaveWho);
  }

  function adultScreen() {
    var input = el('input', { id: 'ptv-name', type: 'text', placeholder: 'Co hledat', autocomplete: 'off' });
    var note18 = 'Sekce se zamkne po odchodu nebo po 10 minutách bez ovladače.';
    var say = el('div', { 'class': 'ptv-hint', text: note18 }), seen = el('div', { 'class': 'ptv-wide' });
    var grid = el('div', { 'class': 'ptv-grid ptv-wide' }), foot = el('div', { 'class': 'ptv-tools' }), asked = 0;
    // Webshare neumí vypsat celou kategorii bez hledaného slova, proto se hledá slovo „video“.
    var views = [['Nejnovější', 'recent'], ['Nejlépe hodnocené', 'rating']];
    if (!noSite()) views.push(['Z Přehraj.to', '']);
    var tabs = views.map(function (v) { return el('button', { 'class': 'ptv-btn', text: v[0], onclick: function () { browse(v); } }); });
    var view = whoScreen('18+', [
      el('div', { 'class': 'ptv-tools' }, [input, micButton(function (text) { input.value = text; find(); }), el('button', { 'class': 'ptv-btn', text: 'Hledat', onclick: find }), el('button', { 'class': 'ptv-btn', text: 'Zamknout', onclick: leaveWho })]),
      el('div', { 'class': 'ptv-tools ptv-tabs' }, tabs), say, seen, grid, foot
    ], leaveWho);
    view.__adult = true;
    input.__submit = find;
    lastKey = Date.now();
    drawSeen();
    browse(views[0], true);

    // Zhlédnuté zůstává jen tady za PINem, do běžné historie, přehledu ani záznamu se nedostane.
    function remember(u, t, i) {
      store(SECRET_SEEN, [{ u: u, t: t, i: i }].concat(load(SECRET_SEEN).filter(function (x) { return x.u !== u; })).slice(0, 18));
    }
    function drawSeen() {
      seen.textContent = '';
      var list = load(SECRET_SEEN).filter(function (x) { return isWs(x.u) || !noSite(); });
      if (!list.length) return;
      addLine(seen, 'Naposledy zhlédnuté', list.map(function (x) { return item(x.u, x.t, x.i, ''); })
        .concat(el('button', { 'class': 'ptv-btn', text: 'Vymazat', onclick: function () { store(SECRET_SEEN, []); drawSeen(); setFocus(input); } })));
    }
    function item(u, t, i, size) {
      var ws = isWs(u), c = card({ url: ws ? '#' : u, title: t, img: i, right: size, src: sourceName(u) });
      c.onclick = function (e) {
        remember(u, t, i);
        if (!ws) { session(SECRET_KEY, c.getAttribute('href')); keepLink(c.getAttribute('href')); showCover(); return; }
        e.preventDefault();
        if (!seen.contains(c)) drawSeen();
        view.style.display = 'none';
        playWs({ u: u, t: t, i: '', x: 1 });
      };
      return c;
    }
    function find() {
      var what = input.value.trim();
      if (!what) { setFocus(input); return; }
      mark(null);
      run(what, '', true, !noSite(), true);
    }
    function browse(v, first) {
      mark(v);
      run(v[1] ? 'video' : 'porno', v[1], !!v[1], !v[1], !first);
    }
    function mark(v) { tabs.forEach(function (b, i) { b.className = 'ptv-btn' + (views[i] === v ? ' ptv-on' : ''); }); }

    function run(what, sort, ws, site, focus) {
      var mine = ++asked, offset = 0;
      grid.textContent = foot.textContent = '';
      next(focus);

      function next(focus) {
        say.textContent = 'Hledám…';
        var found = !site || offset ? Promise.resolve([]) : fetch('/hledej/' + encodeURIComponent(what.replace(/[\/\\]+/g, ' ')), { credentials: 'same-origin' }).then(function (r) {
          if (!r.ok) throw new Error(r.status);
          return r.text();
        }).then(function (html) { return readItems(new DOMParser().parseFromString(html, 'text/html'), true).filter(function (f) { return !banned(f.t); }); }).catch(function (e) { note('CHYBA hledání 18+ na Přehraj.to: ' + e.message); return []; });
        var query = { what: what, category: 'adult', limit: 60, offset: offset };
        if (sort) query.sort = sort;
        Promise.all([ws ? wsApi('search', query) : null, found]).then(function (both) {
          if (mine !== asked || !document.contains(grid)) return;
          var all = both[0] ? $all('file', both[0]) : [], cards = all.filter(function (f) {
            return wsText(f, 'password') !== '1' && +wsText(f, 'size') > 4e7 && /^(mkv|mp4|m4v|avi|ts|mov|webm|wmv)$/i.test(wsText(f, 'type')) && !banned(wsText(f, 'name'));
          }).map(function (f) { return item('ws:' + wsText(f, 'ident'), wsText(f, 'name'), wsText(f, 'img'), wsSize(+wsText(f, 'size'))); })
            .concat(both[1].map(function (f) { return item(f.u, f.t, f.i, f.s); }));
          cards.forEach(function (c) { grid.appendChild(c); });
          say.textContent = grid.firstChild ? note18 : 'Nic se nenašlo. Zkuste jiné slovo.';
          foot.textContent = '';
          offset += 60;
          if (all.length === 60 && offset < 600) foot.appendChild(el('button', { 'class': 'ptv-btn', text: 'Načíst další', onclick: function () { next(true); } }));
          if (cards[0] && focus) setFocus(cards[0]); else ensureFocus();
        }).catch(function (e) {
          note('CHYBA hledání 18+: ' + e.message);
          if (mine === asked) say.textContent = 'Webshare teď neodpovídá, zkuste to znovu.';
        });
      }
    }
  }

  function lockAdult() {
    if (Date.now() - speaking < 60000) return; // rozpoznávání řeči aplikaci na chvíli překryje
    var view = $('#ptv-who');
    if (!view || !view.__adult) return;
    if (mode === 'player') leavePlayer();
    if ($('#ptv-menu')) closeMenu();
    leaveWho();
  }
  setInterval(function () { if (mode === 'app' && Date.now() - lastKey > 600000) lockAdult(); }, 20000);

  /* ---------- doporučení podle toho, co profil sleduje ---------- */

  function wsHas(film) {
    return wsApi('search', { what: film.title.replace(/[^0-9A-Za-z\u00c0-\u024f]+/g, ' ').trim(), category: 'video', limit: 40, offset: 0 }).then(function (doc) {
      var key = parseName(film.title).key;
      return $all('file', doc).some(function (f) {
        var info = parseName(wsText(f, 'name'));
        return +wsText(f, 'size') > 4e7 && wsText(f, 'password') !== '1' && info.key === key && !!info.season === film.tv && (film.tv || !info.year || !film.year || Math.abs(info.year - film.year) <= 1);
      });
    }).catch(function () { return false; });
  }

  // Ptá se nejvýš třikrát najednou, ať se server nezahltí.
  function threeAtOnce(list, ask) {
    var next = 0;
    function run() {
      if (next >= list.length) return Promise.resolve();
      var x = list[next++];
      return ask(x).then(run);
    }
    return Promise.all([run(), run(), run()]);
  }

  // Čím déle se profil na film díval a čím je to čerstvější, tím víc jeho žánry váží. Zůstává jen v zařízení.
  function tasteSeeds() {
    var used = {};
    return load(HISTORY_KEY).concat(load(SEEN_KEY)).map(function (h, i, all) {
      var info = parseName(h.title), going = all.filter(function (x) { return x.url === h.url && x.dur; })[0];
      var part = going ? going.pos / going.dur : 1;
      info.weight = part < 0.1 ? 0 : part < 0.3 ? 0.5 : 1; // co se hned vypnulo, se asi nelíbilo
      return info;
    }).filter(function (i) { return i.weight && i.key && !used[i.key] && (used[i.key] = true); }).slice(0, 12);
  }
  function knownTaste() { return hasTmdb() && tasteSeeds().length >= 3; }

  var SHOWS = { 10759: [28, 12], 10765: [878, 14], 10768: [10752], 10762: [16] }; // žánry seriálů převedené na filmové
  function taste() {
    var seeds = tasteSeeds(), id = seeds.map(function (s) { return s.key + s.weight; }).join('|'), saved = load(TASTE_KEY);
    if (saved[0] === id && Date.now() - saved[1] < 6048e5) return Promise.resolve(saved[2]);
    var sum = {}, known = 0, order = 0, who = profile().id;
    return threeAtOnce(seeds, function (s) {
      var fresh = 1 - order++ * 0.05;
      return findInfo(s).then(function (info) {
        var ids = info && info.gids || [];
        if (ids.length) known++;
        ids.forEach(function (g) { (SHOWS[g] || [g]).forEach(function (n) { sum[n] = (sum[n] || 0) + s.weight * fresh / ids.length; }); });
      });
    }).then(function () {
      if (known && profile().id === who) store(TASTE_KEY, [id, Date.now(), sum]);
      return sum;
    });
  }

  // Filmy seřazené podle vkusu profilu, bez těch, které už viděl.
  function forMe(how, page) {
    return taste().then(function (likes) {
      var genres = genresFor().filter(function (g) { return likes[g[1]]; }).sort(function (a, b) { return likes[b[1]] - likes[a[1]]; }).slice(0, 3);
      if (how.g) genres = [genreOf(how.g)];
      if (!genres.length) genres = [undefined];
      return Promise.all(genres.map(function (g) { return discover(g, { y: how.y, o: how.o }, page); })).then(function (found) {
        var seen = {}, used = {}, most = 0;
        load(HISTORY_KEY).concat(load(SEEN_KEY)).forEach(function (h) { seen[parseName(h.title).key] = 1; });
        Object.keys(likes).forEach(function (k) { most = Math.max(most, likes[k]); });
        var list = found.reduce(function (all, f) { return all.concat(f.list); }, []).filter(function (m) {
          return !used[m.id] && (used[m.id] = true) && !seen[parseName(m.title || '').key];
        });
        list.forEach(function (m) {
          var ids = m.genre_ids || [];
          m.score = (m.vote_average || 0) / 10 + (most ? ids.reduce(function (s, g) { return s + (likes[g] || 0) / most; }, 0) / Math.sqrt(ids.length || 1) : 0);
        });
        list.sort(function (a, b) { return b.score - a.score; });
        return { list: list, total: Math.max.apply(null, found.map(function (f) { return f.total; })) };
      });
    });
  }

  function makeTips(seeds) {
    var scores = {};
    return Promise.all(seeds.map(function (seed, order) {
      return findInfo(seed).then(function (info) {
        if (!info || !info.id) return null;
        scores['x' + (seed.season ? 's' : 'f') + info.id] = true;
        return tmdb((seed.season ? 'tv' : 'movie') + '/' + info.id + '/recommendations').then(function (data) {
          (data.results || []).slice(0, 20).forEach(function (m, place) {
            var film = tmdbItem(m), id = (film.tv ? 's' : 'f') + m.id;
            if (m.adult || !film.poster || !/[a-z]/i.test(film.title) || m.vote_count < 50) return;
            // Víc doporučení od různých filmů a novější sledování mají větší váhu.
            var s = scores[id] || (scores[id] = { film: film, score: 0 });
            s.score += (1 + (20 - place) / 20) * (1 - order * 0.1);
          });
        });
      }).catch(function (e) { if (e.message !== '404') note('CHYBA doporučení: ' + e.message); });
    })).then(function () {
      var seen = {};
      load(HISTORY_KEY).concat(load(SEEN_KEY)).forEach(function (h) { seen[parseName(h.title).key] = 1; });
      var films = Object.keys(scores).filter(function (id) { return scores[id].score && !scores['x' + id] && !seen[parseName(scores[id].film.title).key]; })
        .sort(function (a, b) { return scores[b].score - scores[a].score; }).slice(0, 24).map(function (id) { return scores[id].film; });
      if (!kid()) return films;
      return Promise.all(films.map(function (f) { return ageById(f.tv ? 'tv' : 'movie', f.id); })).then(function (found) {
        return films.filter(function (f, i) { return suits(found[i]); });
      });
    }).then(function (films) {
      films = films.slice(0, 18);
      if (wsState() !== 'vip') return films;
      return threeAtOnce(films, function (f) { return wsHas(f).then(function (yes) { f.src = yes ? 'Webshare' : ''; }); }).then(function () {
        var there = films.filter(function (f) { return f.src; });
        return noSite() ? there : there.concat(films.filter(function (f) { return !f.src; }));
      });
    });
  }

  function tipsLine(box) {
    var used = {}, seeds = load(HISTORY_KEY).concat(load(SEEN_KEY)).filter(function (h) { return kidPass({ t: h.title }); }).map(function (h) { return parseName(h.title); }).filter(function (i) {
      if (!i.key || used[i.key]) return false;
      return used[i.key] = true;
    }).slice(0, 6);
    if (!seeds.length || !hasTmdb()) return;
    var id = [kid(), wsState(), noSite() ? 1 : 0].concat(seeds.map(function (s) { return s.key; })).join('|'), saved = load(TIPS_KEY);
    var fresh = saved[0] === id && Date.now() - saved[1] < 864e5, who = profile().id;
    (fresh ? Promise.resolve(saved[2]) : makeTips(seeds)).then(function (films) {
      if (profile().id !== who || !alive(box)) return;
      if (!fresh && films.length) store(TIPS_KEY, [id, Date.now(), films]);
      if (!films.length) return;
      var more = knownTaste() ? el('button', { 'class': 'ptv-card ptv-more', text: 'Další pro mě', onclick: function () { openFilter({ b: { s: MINE } }, true); } }) : null;
      addLine(box, 'Mohlo by se vám líbit', films.map(filmCard).concat(more || []));
      restoreFocus($all('a.ptv-card', box));
    });
  }

  /* ---------- úvodní obrazovka a výsledky hledání ---------- */

  function search(query) {
    query = query.replace(/[\/\\]+/g, ' ').trim();
    if (!query || $('#ptv-who')) return;
    var list = load(SEARCH_KEY).filter(function (q) { return q !== query; });
    list.unshift(query);
    store(SEARCH_KEY, list.slice(0, 8));
    session(FILTER_KEY, null);
    visit('/hledej/' + encodeURIComponent(query));
  }

  function card(item) {
    var image = el('div', { 'class': 'ptv-img' });
    if (item.img) image.style.backgroundImage = 'url("' + item.img.replace(/["\\]/g, '') + '")';
    if (item.left) image.appendChild(el('span', { 'class': 'ptv-tag', style: 'left:.4vw', text: item.left }));
    if (item.right) image.appendChild(el('span', { 'class': 'ptv-tag', style: 'right:.4vw', text: item.right }));
    if (item.src) image.appendChild(el('span', { 'class': 'ptv-src' + (item.src === 'Webshare' ? ' w' : ''), text: item.src }));
    if (item.progress) image.appendChild(el('div', { 'class': 'ptv-bar', style: 'width:' + item.progress + '%' }));
    var c = el('a', { 'class': 'ptv-card', href: isWs(item.url) ? '#' : item.url }, [image, el('div', { 'class': 'ptv-t', text: item.title })]);
    if (isWs(item.url)) {
      c.setAttribute('data-film', item.url);
      c.onclick = function (e) {
        e.preventDefault();
        session('ptv-last', item.url);
        playWs({ u: item.url, t: item.file || item.title, i: item.img });
      };
    }
    return c;
  }

  // Otisk adresy souboru. Mezi zařízeními rodiny putuje jen on, název nikdy.
  function mark(text) {
    var a = 0xdeadbeef, b = 0x41c6ce57;
    for (var i = 0; i < text.length; i++) {
      var c = text.charCodeAt(i);
      a = Math.imul(a ^ c, 2654435761);
      b = Math.imul(b ^ c, 1597334677);
    }
    a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909);
    b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909);
    return ('0000000' + (b >>> 0).toString(16)).slice(-8) + ('0000000' + (a >>> 0).toString(16)).slice(-8);
  }
  function copyMark(f) { return !isWs(f.u) && f.s && f.d ? mark(f.s + '|' + f.d) : ''; }
  function hiddenFakes() { return load(FAKE_KEY).filter(function (x) { return !x.d; }); }

  var fakeRaw = '', fakeMap = {};
  function isFake(f) {
    var raw = '';
    try { raw = localStorage.getItem(FAKE_KEY) || ''; } catch (e) { /* nedostupné úložiště */ }
    if (raw !== fakeRaw) {
      fakeRaw = raw;
      fakeMap = {};
      hiddenFakes().forEach(function (x) { fakeMap[x.h] = 1; if (x.k) fakeMap[x.k] = 1; });
    }
    // Stejně velký a stejně dlouhý soubor je táž kopie pod jinou adresou.
    return !!raw && !!(fakeMap[mark(f.u)] || fakeMap[copyMark(f) || '-']);
  }

  function setFake(h, k, name, off) {
    var list = load(FAKE_KEY), old = list.filter(function (x) { return x.h === h; })[0];
    store(FAKE_KEY, [{ h: h, k: k || '', n: name, m: Math.max(Date.now(), (old ? old.m : 0) + 1), d: off ? 1 : 0 }].concat(list.filter(function (x) { return x.h !== h; })).slice(0, 200));
    note(off ? 'soubor vrácen ze skrytých' : 'soubor skryt jako falešný');
    syncSoon();
  }
  function hideFake(f) {
    setFake(mark(f.u), f.k || copyMark(f), f.t);
    [HISTORY_KEY, SEEN_KEY].forEach(function (key) { store(key, load(key).filter(function (h) { return h.url !== f.u; })); });
  }

  // Zeptá se a teprve potom soubor skryje.
  function askFake(f, after) {
    openMenu([['', [['Nechat', function () {}], ['Skrýt', function () { hideFake(f); after(); }]]]]);
    var menu = $('#ptv-menu');
    menu.insertBefore(el('div', { 'class': 'ptv-say', text: 'Skrýt tento soubor jako falešný? Už se tu nebude nabízet. Vrátit ho může rodič v Nastavení.' }), menu.firstChild);
  }

  function openFakes() {
    var list = hiddenFakes();
    var view = whoScreen('Skryté soubory', [
      el('div', { 'class': 'ptv-hint', text: list.length ? 'Falešné soubory, které se při hledání neukazují.' : 'Zatím tu nic není. Falešný soubor skryjete na stránce filmu nebo při přehrávání šipkou dolů.' }),
      el('div', { 'class': 'ptv-fakes' }, list.map(function (x) {
        return el('div', {}, [el('span', { text: x.n || 'Skryto na jiném zařízení ' + new Date(x.m).toLocaleDateString('cs') }), el('button', { 'class': 'ptv-btn', text: 'Vrátit', onclick: function () { setFake(x.h, x.k, x.n, true); openFakes(); } })]);
      })),
      el('div', { 'class': 'ptv-tools' }, [el('button', { 'class': 'ptv-btn', text: 'Zpět', onclick: openSettings })])
    ], openSettings);
    setFocus($('button', view));
  }

  // Sjednotí skryté soubory s ostatními zařízeními rodiny, novější změna platí. Názvy zná jen zařízení, kde se skryly.
  function mergeFakes(list) {
    if (!Array.isArray(list)) return;
    var mine = load(FAKE_KEY), all = {}, before = JSON.stringify(mine);
    mine.forEach(function (x) { all[x.h] = x; });
    list.forEach(function (x) {
      var old = all[x.h];
      if (!old || x.m > old.m) all[x.h] = { h: x.h, k: x.k || '', n: old ? old.n : '', m: x.m, d: x.d ? 1 : 0 };
    });
    var next = Object.keys(all).map(function (h) { return all[h]; }).sort(function (a, b) { return b.m - a.m; }).slice(0, 200);
    if (JSON.stringify(next) !== before) store(FAKE_KEY, next);
  }

  function readItems(doc, adult) {
    if (noSite()) return [];
    return $all('a.video--link', doc).map(function (a) {
      var img = $('img.thumb', a), length = $('.video__tag--time', a), size = $('.video__tag--size', a), like = $('.video__tag--like', a);
      return {
        t: (a.getAttribute('title') || a.textContent).trim(),
        u: a.getAttribute('href'),
        i: img && img.getAttribute('src') || '',
        d: length ? length.textContent.trim() : '',
        s: size ? size.textContent.trim() : (a.textContent.match(/\d+(?:[.,]\d+)?\s*[MG]B/) || [''])[0],
        h: /\/\w*hd\w*\.svg/i.test(a.innerHTML) ? 1 : 0,
        l: like ? parseInt(like.textContent, 10) || 0 : 0
      };
    }).filter(function (f) { return explicit(f.t) === !!adult && !isFake(f); });
  }

  function watchedPart(url) {
    var h = load(HISTORY_KEY).filter(function (x) { return x.url === url; })[0];
    return h ? Math.round(h.pos / h.dur * 100) : 0;
  }

  function readCards(doc) {
    return readItems(doc).map(function (f) {
      return card({ url: f.u, title: f.t, img: f.i, left: f.d, right: f.s, progress: watchedPart(f.u) });
    });
  }

  function nextPage(doc) {
    if (noSite()) return null;
    var a = $('a.pagination-item[rel=next]', doc);
    return a && a.getAttribute('href');
  }

  /* ---------- Webshare ---------- */

  // Soubory z Webshare mají místo adresy "ws:" a označení souboru, jinak se s nimi zachází stejně jako s ostatními.
  function isWs(url) { return /^ws:/.test(url || ''); }

  // Veřejná část rozhraní Webshare: hledání a údaje o souboru jdou i bez přihlášení.
  function wsApi(action, data) {
    var body = Object.keys(data).map(function (k) { return k + '=' + encodeURIComponent(data[k]); }).join('&');
    return fetch('https://webshare.cz/api/' + action + '/', {
      method: 'POST', credentials: 'omit', headers: { Accept: 'text/xml', 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' }, body: body
    }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.text();
    }).then(function (text) {
      var doc = new DOMParser().parseFromString(text, 'text/xml');
      if (wsText(doc, 'status') !== 'OK') throw new Error(wsText(doc, 'code') || 'bez odpovědi');
      return doc;
    });
  }
  function wsText(node, tag) { var n = node.querySelector(tag); return n ? n.textContent.trim() : ''; }

  // Přihlášení zůstává v televizi. Heslo se neukládá, jen značka, kterou za něj Webshare vydá.
  function wsState() { var a = load(WS_KEY); return !a[0] ? '' : a[1] ? 'vip' : 'bez'; }

  function wsAccount(token) {
    return wsApi('user_data', { wst: token }).then(function (doc) { store(WS_KEY, [token, wsText(doc, 'vip') === '1' ? 1 : 0, Date.now()]); });
  }

  // Jednou za den zjistí, jestli předplatné ještě platí.
  function wsRefresh() {
    var a = load(WS_KEY);
    if (!a[0] || Math.abs(Date.now() - a[2]) < 864e5) return;
    wsAccount(a[0]).catch(function (e) { if (/_FATAL_/.test(e.message)) { store(WS_KEY, []); note('Webshare: přihlášení vypršelo'); } });
  }

  function wsLogout() {
    var token = load(WS_KEY)[0];
    store(WS_KEY, []);
    if (token) wsApi('logout', { wst: token }).catch(function () { /* v televizi už přihlášení není */ });
    wsChanged();
  }

  function wsEnter(who, password) {
    return wsApi('salt', { username_or_email: who }).then(function (doc) {
      return wsApi('login', { username_or_email: who, password: sha1(md5crypt(password, wsText(doc, 'salt'))), keep_logged_in: 1 });
    }).then(function (doc) { return wsAccount(wsText(doc, 'token')); });
  }

  // Podoba hesla, jakou chce Webshare: SHA1(MD5_CRYPT(heslo, sůl)). Řetězce jsou po bajtech.
  function md5(s){function R(x,n){return x<<n|x>>>32-n}var K=[],S=[7,12,17,22,5,9,14,20,4,11,16,23,6,10,15,21],i,j,w=[],n=s.length,a0=0x67452301,b0=0xefcdab89|0,c0=0x98badcfe|0,d0=0x10325476;for(i=0;i<64;i++)K[i]=Math.floor(Math.abs(Math.sin(i+1))*4294967296)|0;var len=((n+8>>6)+1)*16;for(i=0;i<len;i++)w[i]=0;for(i=0;i<n;i++)w[i>>2]|=s.charCodeAt(i)<<i%4*8;w[n>>2]|=128<<n%4*8;w[len-2]=n*8;
  for(i=0;i<len;i+=16){var a=a0,b=b0,c=c0,d=d0;for(j=0;j<64;j++){var f,g;if(j<16){f=b&c|~b&d;g=j}else if(j<32){f=d&b|~d&c;g=(5*j+1)%16}else if(j<48){f=b^c^d;g=(3*j+5)%16}else{f=c^(b|~d);g=7*j%16}var t=d;d=c;c=b;b=b+R(a+f+K[j]+w[i+g]|0,S[(j>>4)*4+j%4])|0;a=t}a0=a0+a|0;b0=b0+b|0;c0=c0+c|0;d0=d0+d|0}
  return [a0,b0,c0,d0].map(function(x){return String.fromCharCode(x&255,x>>8&255,x>>16&255,x>>>24)}).join('')}
  function sha1(s){function R(x,n){return x<<n|x>>>32-n}var h=[0x67452301,0xefcdab89|0,0x98badcfe|0,0x10325476,0xc3d2e1f0|0],n=s.length,len=((n+8>>6)+1)*16,w=[],i,j;for(i=0;i<len;i++)w[i]=0;for(i=0;i<n;i++)w[i>>2]|=s.charCodeAt(i)<<24-i%4*8;w[n>>2]|=128<<24-n%4*8;w[len-1]=n*8;
  for(i=0;i<len;i+=16){var x=w.slice(i,i+16),a=h[0],b=h[1],c=h[2],d=h[3],e=h[4];for(j=0;j<80;j++){if(j>15)x[j]=R(x[j-3]^x[j-8]^x[j-14]^x[j-16],1);var t=R(a,5)+e+x[j]+(j<20?(b&c|~b&d)+0x5a827999:j<40?(b^c^d)+0x6ed9eba1:j<60?(b&c|b&d|c&d)+0x8f1bbcdc:(b^c^d)+0xca62c1d6)|0;e=d;d=c;c=R(b,30);b=a;a=t}h[0]=h[0]+a|0;h[1]=h[1]+b|0;h[2]=h[2]+c|0;h[3]=h[3]+d|0;h[4]=h[4]+e|0}
  return h.map(function(x){return ('0000000'+(x>>>0).toString(16)).slice(-8)}).join('')}
  function md5crypt(heslo,sul){var p=unescape(encodeURIComponent(heslo)),s=sul.replace(/^\$1\$/,'').split('$')[0].slice(0,8),i,f=md5(p+s+p),c=p+'$1$'+s;for(i=p.length;i>0;i-=16)c+=f.slice(0,Math.min(16,i));for(i=p.length;i;i>>=1)c+=i&1?'\0':p.charAt(0);f=md5(c);
  for(i=0;i<1000;i++)f=md5((i&1?p:f)+(i%3?s:'')+(i%7?p:'')+(i&1?f:p));var A='./0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',o='';function T(v,n){while(n--){o+=A.charAt(v&63);v>>=6}}function B(k){return f.charCodeAt(k)}
  [[0,6,12],[1,7,13],[2,8,14],[3,9,15],[4,10,5]].forEach(function(k){T(B(k[0])<<16|B(k[1])<<8|B(k[2]),4)});T(B(11),2);return '$1$'+s+'$'+o}

  // Po připojení nebo odpojení účtu se stránka sestaví znovu, už s nálezy odjinud.
  function wsChanged() {
    note('Webshare: ' + ({ vip: 'připojeno', bez: 'účet bez předplatného' }[wsState()] || 'nepřipojeno'));
    session(WS_FOUND, null);
    var accounts = $('#ptv-who') && $('#ptv-who').__accounts;
    if (mode === 'app') visit(location.pathname);
    if (accounts === 'n') openSettings(); else if (accounts) openMe();
    if (wsState() !== 'bez') return;
    openMenu([['', [['Rozumím', function () {}]]]]);
    var menu = $('#ptv-menu');
    menu.insertBefore(el('div', { 'class': 'ptv-say', text: 'Účet Webshare je připojený, ale nemá platné předplatné VIP. Filmy by se sekaly, proto se z něj zatím nenabízejí.' }), menu.firstChild);
  }

  function wsSize(bytes) {
    var mb = bytes / 1048576;
    return mb >= 1000 ? (mb / 1024).toFixed(1).replace('.', ',') + ' GB' : Math.round(mb) + ' MB';
  }

  function wsSaved(query) {
    try { return JSON.parse(session(WS_FOUND))[query] || null; } catch (e) { return null; }
  }

  // Webshare vrací i soubory, které mají společné třeba jen jedno slovo. Zůstanou ty, které obsahují celý název.
  function wsFits(name, query) {
    var have = ' ' + plain(name).replace(/[^a-z0-9]+/g, ' ') + ' ';
    var words = plain(query).replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(function (w) { return !/^s\d{1,2}$/.test(w) && !isYear(w); });
    var strong = words.filter(function (w) { return w.length > 2; });
    return (strong.length ? strong : words).every(function (w) { return have.indexOf(' ' + w + ' ') >= 0; });
  }

  function wsFiles(doc) {
    return $all('file', doc).filter(function (f) {
      return wsText(f, 'password') !== '1' && +wsText(f, 'size') > 4e7 && !explicit(wsText(f, 'name'));
    }).map(function (f) {
      return { t: wsText(f, 'name'), u: 'ws:' + wsText(f, 'ident'), i: wsText(f, 'img'), d: '', s: wsSize(+wsText(f, 'size')), h: 0, l: +wsText(f, 'positive_votes') || 0 };
    });
  }

  // Všechno, co Webshare k textu vrátí. Nikdy neselže.
  function wsFind(text) {
    var late = new Promise(function (done) { setTimeout(function () { done([]); }, 5000); });
    return Promise.race([wsApi('search', { what: text, category: 'video', limit: 100, offset: 0 }).then(wsFiles), late]).catch(function () { return []; });
  }

  // Vrací soubory ve stejné podobě jako readItems. Nikdy neselže, bez Webshare zůstanou nálezy z webu.
  function wsSearch(query) {
    if (wsState() !== 'vip' || place() === 'pt') return Promise.resolve([]);
    var saved = wsSaved(query);
    if (saved) return Promise.resolve(saved);
    var ask = wsApi('search', { what: query.replace(/[^0-9A-Za-z\u00c0-\u024f]+/g, ' ').trim(), category: 'video', limit: 100, offset: 0 }).then(function (doc) {
      var list = wsFiles(doc).filter(function (f) { return wsFits(f.t, query); });
      var all = {};
      try { all = JSON.parse(session(WS_FOUND)) || {}; } catch (e) { /* nic uloženého */ }
      var keep = {};
      Object.keys(all).slice(-5).forEach(function (q) { keep[q] = all[q]; });
      keep[query] = list;
      session(WS_FOUND, JSON.stringify(keep));
      note('Webshare: nalezeno souborů ' + list.length);
      return list;
    });
    var late = new Promise(function (done, fail) { setTimeout(function () { fail(new Error('neodpověděl včas')); }, 6000); });
    return Promise.race([ask, late]).catch(function (e) { note('CHYBA hledání na Webshare: ' + e.message); return []; });
  }

  // Skutečné rozlišení, zvuk a délka souboru. Podle nich se pozná i to, co zařízení nepřehraje.
  function wsCheck(file) {
    return wsApi('file_info', { ident: file.u.slice(3) }).then(function (doc) {
      var width = +wsText(doc, 'response > width') || 0, height = +wsText(doc, 'response > height') || 0;
      var sound = $all('audio > stream', doc).map(function (s) { return { format: wsText(s, 'format').toUpperCase(), lang: wsLang(wsText(s, 'language')) }; });
      var mute = function (s) { return /DTS|TRUEHD|MLP/.test(s.format) || wsText(doc, 'type') === 'avi' && /MP3|MPEG/.test(s.format); };
      var heard = sound.filter(function (s) { return !mute(s); }), langs = heard.map(function (s) { return s.lang; });
      // Televize pustí první zvuk v souboru, na jiný ho nemusí umět přepnout.
      var bad = sound.length > 0 && mute(sound[0]);
      var late = sound.length > 1 && sound[0].lang && sound[0].lang !== 'cs' && langs.indexOf('cs') > 0 ? 1 : 0;
      if (wsText(doc, 'available') === '0' || wsText(doc, 'removed') === '1') bad = true;
      wsRemember(file, Math.max(height, Math.round(width * 9 / 16)), bad, langs, +wsText(doc, 'length') || 0, late);
    });
  }
  function wsLang(code) { code = code.toLowerCase(); return /^(cze|ces|cs|cz)$/.test(code) ? 'cs' : /^(slo|slk|sk)$/.test(code) ? 'sk' : /^(|und|mis|zxx)$/.test(code) ? '' : code; }
  function wsRemember(file, lines, bad, langs, length, late) {
    store(PLAYS_KEY, load(PLAYS_KEY).filter(function (p) { return p[0] !== file.u; }).concat([[file.u, lines, bad ? 1 : 0, langs, length, late]]).slice(-400));
  }

  // Otevře soubor tam, odkud je.
  function openFile(file) {
    if (isWs(file.u)) playWs(file); else { keepLink(file.u); go(file.u); }
  }

  /* ---------- rozpoznání filmů z názvů souborů ---------- */

  // Od těchto slov dál už v názvu souboru není název filmu, ale jazyk, kvalita a podpisy.
  var STOP = /^(cz\d*|czsk|cze|sk|svk|en|eng|dab|dabing\w*|dabovane|cesk[ye]|tit|titulk\w*|sub|subs|\d{3,4}p|720|1080|1440|2160|cam|camrip|hdts|telesync|predvd\w*|[48]k|uhd\w*|hdr\d*|sdr|hd|fullhd|fhd|bluray|blu|bdrip|brrip|webrip|webdl|dvdrip|dvd|hdtv|tvrip|x26[45]|h26[45]|hevc|avc|xvid|divx|top\d*|topp?kvalita|kvalita|kinorip|hdcam|hdtc|nejlepsi|remaster\w*|remux|extended|mkv|avi|mp4|mov|ac3|eac3|dts|aac|dd|dv|dovi|dolby|atmos|novinka|hraji)$/;
  var STOP_PAIR = /^(full hd|ultra hd|web dl|cely film|(komedie|pohadka) cesko|ceska (komedie|pohadka|film)|cesky film)$/;
  var ROMAN = { ii: '2', iii: '3', iv: '4', vi: '6', vii: '7', viii: '8', ix: '9' };

  function plain(text) {
    return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  function seconds(text) {
    return (text || '').split(':').reduce(function (sum, part) { return sum * 60 + (+part || 0); }, 0);
  }
  function megabytes(text) {
    var m = /([\d.,]+)\s*([MG])B/.exec(text || '');
    return m ? parseFloat(m[1].replace(',', '.')) * (m[2] === 'G' ? 1024 : 1) : 0;
  }
  function isYear(word) { return /^(19[2-9]\d|20[0-2]\d)$/.test(word || ''); }

  // Číslo série a dílu v různých zápisech: S05E03, S05 E03, 5x03, 5. série 3. díl, série 5 díl 3.
  function episodeAt(text) {
    return /^s(\d{1,2}) ?(?:e|ep) ?(\d{1,3})/.exec(text) || /^(\d{1,2})x(\d{2})(?= |$)/.exec(text) ||
      /^(\d{1,2}) (?:serie|rada|sezona) (\d{1,3}) (?:dil|epizoda|cast)(?= |$)/.exec(text) ||
      /^(?:serie|rada|sezona|season) (\d{1,2}) (?:dil|epizoda|cast|episode) (\d{1,3})(?= |$)/.exec(text);
  }

  // Název dílu bývá hned za jeho číslem. Krátké zbytky jsou podpisy, ne názvy.
  function partName(words) {
    for (var n = 0; n < words.length; n++) {
      var w = plain(words[n]);
      if (/^\d/.test(w) || STOP.test(w) || STOP_PAIR.test(w + ' ' + plain(words[n + 1] || ''))) break;
    }
    var name = words.slice(0, n).join(' ');
    return name.length > 4 ? name : '';
  }

  // Z názvu souboru získá název filmu, rok a u seriálu číslo dílu.
  function parseName(name) {
    var words = name.replace(/['’`]/g, '').split(/[^0-9A-Za-z\u00c0-\u024f]+/).filter(Boolean).map(function (w) {
      // Nahrávající píšou nulu místo písmene o a naopak: P0tter, 2O26.
      if (/^2[o0]\d\d$/i.test(w)) return w.replace(/o/i, '0');
      if (!/0/.test(w) || /[1-9]/.test(w) || w.length < 3 || /^0+$/.test(w)) return w;
      return w === w.toUpperCase() ? w.replace(/0/g, 'O') : w.replace(/^0/, 'O').replace(/0/g, 'o');
    });
    var low = words.map(plain), end = words.length, info = { year: 0, season: 0, episode: 0 };
    for (var i = 0; i < words.length; i++) {
      var ep = episodeAt(low.slice(i, i + 4).join(' '));
      if (ep) {
        info.season = +ep[1]; info.episode = +ep[2]; end = Math.min(end, i);
        info.part = partName(words.slice(i + ep[0].split(' ').length));
        break;
      }
      if (i >= end || !i) continue;
      if (STOP.test(low[i]) || STOP_PAIR.test(low[i] + ' ' + low[i + 1]) || (isYear(low[i]) && !isYear(low[i + 1]))) end = i;
    }
    for (i = Math.max(1, end); i < words.length && !info.year; i++) {
      var year = /(?:^|\D)(19[2-9]\d|20[0-2]\d)$/.exec(low[i]);
      if (year) info.year = +year[1];
    }
    var key = low.slice(0, end).map(function (w, n) { return n && ROMAN[w] || w; });
    // První díl lidé označují různě: Matrix, Matrix 1, Matrix I.
    if (key.length > 1 && /^(1|i)$/.test(key[key.length - 1])) {
      key.pop(); end--; info.first = true;
      if (key.length > 1 && /^(cast|dil|epizoda|part)$/.test(key[key.length - 1])) { key.pop(); end--; }
    }
    info.key = key.join(' ');
    info.title = words.slice(0, end).join(' ');
    return info;
  }

  // Stejná velikost i délka znamená stejný soubor, jen nahraný pod jiným názvem.
  function fileId(item) { return !isWs(item.u) && item.s && item.d ? item.s + '|' + item.d : item.u; }

  // Kvalitu ověřenou na stránce filmu nahradí odhad z názvu, a když v něm není, z velikosti a délky.
  function quality(item) {
    var name = plain(item.t).replace(/[^a-z0-9]+/g, ' ');
    var tier = /\b(2160p?|4k|uhd|ultra hd)\b/.test(name) ? 4
      : /\b(1080p?|1440p?|full ?hd|fhd)\b/.test(name) ? 3
      : /\b720p?\b/.test(name) ? 2 : 0;
    var known = load(PLAYS_KEY).filter(function (p) { return p[0] === fileId(item); })[0];
    var length = seconds(item.d), rate = length ? megabytes(item.s) * 8.4 / length : 0; // Mb/s
    if (known && known[1]) tier = known[1] >= 2000 ? 4 : known[1] >= 1000 ? 3 : known[1] >= 700 ? 2 : 1;
    else if (!tier) tier = rate ? (rate >= 4.5 ? 3 : rate >= 1.4 ? 2 : 1) : isWs(item.u) ? (megabytes(item.s) >= 3500 ? 3 : megabytes(item.s) >= 1200 ? 2 : 1) : item.h ? 2 : 1;
    else if (tier > 2 && rate && rate < 1) tier = 2; // na tolik řádků je soubor moc malý
    var subs = /\b(tit|titulky|titulkami|sub|subs)\b/.test(name), cz = /\bcz(sk|e|dab\w*)?\d*\b|\bcesk/.test(name);
    var dub = /dab/.test(name);
    var lang = dub && (cz || !/\bsk\b/.test(name)) ? [4, 'český dabing'] : cz && subs ? [2, 'české titulky'] : cz ? [4, 'česky']
      : /\bsk\b/.test(name) ? [3, dub ? 'slovenský dabing' : 'slovensky'] : subs ? [1, 'titulky'] : [1, 'jazyk neuveden'];
    var cam = /\b(cam|camrip|hdcam|hdcamrip|hdts|telesync|telecine|hdtc|predvd|predvdrip|kinorip)\b/.test(name) || /[ ._\-\[(]TS[ ._\-\])]/.test(item.t) ? 1 : 0;
    var langs = known && known[3] || [], bad = !!(known && known[2]), ws = isWs(item.u);
    // Údaj ze souboru má přednost před názvem.
    if (langs.indexOf('cs') >= 0) lang = known[5] ? [3, 'česky (2. zvuk)'] : [4, dub ? 'český dabing' : 'česky'];
    else if (langs.indexOf('sk') >= 0) lang = [3, 'slovensky'];
    else if (langs.length && langs.every(Boolean)) lang = cz || subs ? [2, subs && !cz ? 'titulky' : 'české titulky'] : [1, langs.indexOf('eng') >= 0 ? 'anglicky' : 'cizí jazyk'];
    // Obří soubory a starý formát AVI až po ostatních, na běžné Wi-Fi by se sekaly nebo by nemusely hrát.
    var wide = ws && known && known[4] ? megabytes(item.s) * 8.4 / known[4] : 0;
    return { tier: tier, label: ['', 'Základní', 'HD', 'Full HD', '4K'][tier], rank: lang[0], lang: lang[1], known: !!(known && known[1]), asked: !!known, cam: cam, bad: bad, risky: ws && (wide > 45 || megabytes(item.s) > 40000 || /\bavi$/.test(name)), sec: ws && known ? known[4] : 0 };
  }

  // Název souboru často slibuje víc, než web přehraje. Co opravdu nabízí, stojí až ve stránce filmu.
  // Ptáme se bez přihlášení, aby se filmy nezapsaly do historie. Vrací, jestli se něco zjistilo.
  function checkQuality(files, round) {
    var seen = {}, began = Date.now(), found = 0;
    var list = files.map(function (f) { return { file: f, q: quality(f), mb: megabytes(f.s) }; }).sort(function (a, b) {
      return b.q.rank - a.q.rank || a.q.risky - b.q.risky || b.q.tier - a.q.tier || b.mb - a.mb;
    }).filter(function (o) {
      if (o.q.bad) return false;
      var id = fileId(o.file);
      if (seen[id]) return false;
      return (seen[id] = true);
    });
    // Webshare odpovídá rychle a přesně, proto se u něj ověří víc souborů.
    var shared = list.filter(function (o) { return isWs(o.file.u); }).slice(0, 10).filter(function (o) { return !o.q.asked; });
    list = round ? [] : list.filter(function (o) { return !isWs(o.file.u); }).slice(0, shared.length ? 2 : 5).filter(function (o) { return !o.q.known; });
    function nextShared() {
      var o = shared.shift();
      return o ? wsCheck(o.file).then(function () { found++; }).catch(function () { /* zůstane odhad */ }).then(nextShared) : null;
    }
    function next() {
      var o = list.shift();
      if (!o) return null;
      return fetch(o.file.u, { credentials: 'omit' }).then(function (r) {
        // Web odmítá příliš časté dotazy, pak se dál neptáme a zůstane odhad.
        if (!r.ok) { list = []; note('ověření kvality odmítnuto: ' + r.status); return ''; }
        return r.text();
      }).then(function (html) {
        var lines = (html.match(/\bres:\s*['"]\d+/g) || []).map(function (m) { return +/\d+$/.exec(m)[0]; });
        if (!lines.length) return;
        found++;
        store(PLAYS_KEY, load(PLAYS_KEY).concat([[fileId(o.file), Math.max.apply(null, lines)]]).slice(-400));
      }).catch(function () { /* zůstane odhad */ }).then(next);
    }
    var asked = list.length + shared.length, askedShared = shared.length;
    return Promise.all([next(), next(), nextShared(), nextShared(), nextShared(), nextShared()]).then(function () {
      if (asked) note('kvalita ověřena u ' + found + ' z ' + asked + ' souborů za ' + ((Date.now() - began) / 1000).toFixed(1) + ' s');
      // Místo vyřazených souborů se ověří další v pořadí.
      if (askedShared && (round || 0) < 2) return checkQuality(files, (round || 0) + 1).then(function () { return true; });
      return asked > 0;
    });
  }

  function sameFilm(group, item) {
    if (group.season !== item.season || group.episode !== item.episode) return 0;
    var a = group.key, b = item.key;
    // U seriálu píšou někteří rok první série, jiní rok vysílání dílu.
    if (group.season) return a === b ? 3 : 0;
    if (group.year && item.year && Math.abs(group.year - item.year) > 1) return 0;
    var close = !!item.sec && Math.abs(group.sec - item.sec) <= 90;
    // Ukázky a rozhovory mají stejný název, ale jsou krátké.
    if (item.sec && group.sec && Math.min(item.sec, group.sec) < 0.6 * Math.max(item.sec, group.sec)) return 0;
    if (a === b) return close ? 3 : 2;
    var rest = b.indexOf(a + ' ') === 0 ? b.slice(a.length + 1) : a.indexOf(b + ' ') === 0 ? a.slice(b.length + 1) : '';
    if (!rest) return 0;
    // Harry Potter a Harry Potter 6 jsou různé díly, i když trvají skoro stejně.
    if (/^[2-9]\b/.test(rest)) return 0;
    if (close && Math.abs(group.sec - item.sec) <= 45) return 1;
    return !/^\d+\b/.test(rest) && group.year && group.year === item.year ? 1 : 0;
  }

  // Desítky nahrání téhož filmu spojí do jednoho.
  function groupItems(items) {
    var groups = [];
    items.map(function (item, order) {
      var info = parseName(item.t);
      return { file: item, order: order, key: info.key, title: info.title, first: info.first, year: info.year, season: info.season, episode: info.episode, sec: seconds(item.d) };
    }).sort(function (a, b) {
      return (b.year ? 1 : 0) - (a.year ? 1 : 0) || a.key.length - b.key.length || a.order - b.order;
    }).forEach(function (item) {
      var best = null, score = 0;
      groups.forEach(function (g) { var s = sameFilm(g, item); if (s > score) { score = s; best = g; } });
      if (!best) {
        best = { key: item.key, year: item.year, season: item.season, episode: item.episode, sec: item.sec, order: item.order, titles: {}, all: {}, files: [] };
        groups.push(best);
      }
      if (item.key.length < best.key.length) { best.key = item.key; best.titles = {}; }
      if (!best.year) best.year = item.year;
      if (item.first) best.first = true;
      best.order = Math.min(best.order, item.order);
      best.files.push(item.file);
      best.all[item.title] = (best.all[item.title] || 0) + 1;
      if (item.key === best.key) best.titles[item.title] = (best.titles[item.title] || 0) + 1;
    });
    groups.forEach(function (g) {
      // Nejhezčí zápis: s háčky, ne celý velkými ani malými písmeny.
      function rate(t) { return (plain(t) !== t.toLowerCase() ? 1000 : 0) + (t !== t.toUpperCase() ? 200 : 0) + (t !== t.toLowerCase() ? 100 : 0) + g.titles[t]; }
      g.title = Object.keys(g.titles).sort(function (a, b) { return rate(b) - rate(a); })[0] || g.key;
      // Delší název (Matrix 2 Reloaded) má přednost, když ho používá víc lidí a není to jen podpis.
      var longer = Object.keys(g.all).filter(function (t) { return t.length > g.title.length + 3 && g.all[t] >= 2 && g.all[t] >= g.files.length * 0.25; })
        .sort(function (a, b) { return g.all[b] - g.all[a]; })[0];
      g.name = longer || g.title;
    });
    return groups.sort(function (a, b) { return a.order - b.order; });
  }

  // Díly jednoho seriálu popořadě.
  function episodesOf(groups, key) {
    return groups.filter(function (g) { return g.season && g.key === key; }).sort(function (a, b) { return a.season - b.season || a.episode - b.episode; });
  }

  // Nejčastější zápis názvu seriálu, přednost má ten s háčky.
  function showTitle(parts) {
    var count = {};
    parts.forEach(function (g) { count[g.title] = (count[g.title] || 0) + g.files.length; });
    function rate(t) { return (plain(t) !== t.toLowerCase() ? 2e5 : 0) + (t !== t.toLowerCase() && t !== t.toUpperCase() ? 1e5 : 0) + count[t]; }
    return Object.keys(count).sort(function (a, b) { return rate(b) - rate(a); })[0] || '';
  }

  function episodeName(g) {
    var count = {};
    g.files.forEach(function (f) { var name = parseName(f.t).part; if (name) count[name] = (count[name] || 0) + 1; });
    var best = Object.keys(count).sort(function (a, b) { return count[b] - count[a] || (plain(b) !== b.toLowerCase() ? 1 : 0) - (plain(a) !== a.toLowerCase() ? 1 : 0); })[0];
    return g.episode + '. díl' + (best ? ' – ' + best : '');
  }

  function episodesLabel(n) { return n + (n === 1 ? ' díl' : n > 1 && n < 5 ? ' díly' : ' dílů'); }

  // Z každého seriálu nechá jen první položku, filmy všechny.
  function oncePerShow(list, infoOf) {
    var seen = {};
    return list.filter(function (x) {
      var info = infoOf ? infoOf(x) : x;
      if (!info.season) return true;
      if (seen['k' + info.key]) return false;
      return (seen['k' + info.key] = true);
    });
  }

  // Společný začátek názvů dvou dílů jedné série (počet slov), nebo 0.
  function sharedWords(a, b) {
    var x = a.split(' '), y = b.split(' '), n = 0;
    if (a === b) return x.length;
    while (n < x.length && n < y.length && x[n] === y[n]) n++;
    var strong = x.slice(0, n).filter(function (w) { return w.length > 2 && !/^\d+$/.test(w); });
    if (strong.length > 1) return n;
    // Jediné společné slovo stačí jen u řad jako Shrek, Shrek 2. Princezna ze mlejna a Princezna stokrát jinak spolu nesouvisí.
    var plainName = function (w) { return w.length === n || /^\d$/.test(w[n]); };
    return strong.length && strong[0].length > 3 && (plainName(x) || plainName(y)) ? n : 0;
  }

  // Ve společné sérii pozná stejný film i pod jinak zapsaným názvem (Harry Potter 6 = Harry Potter a Princ dvojí krve).
  function samePart(a, b, n) {
    if (a.season || b.season) return a.season === b.season && a.episode === b.episode;
    if (!a.sec || Math.abs(a.sec - b.sec) > 60 || (a.year && b.year && Math.abs(a.year - b.year) > 1)) return false;
    var x = a.key.split(' ').slice(n), y = b.key.split(' ').slice(n), num = /^\d$/;
    if (num.test(x[0]) && num.test(y[0]) && x[0] !== y[0]) return false;
    if ((x.length === 1 && num.test(x[0]) && y.length) || (y.length === 1 && num.test(y[0]) && x.length)) return true;
    return x.some(function (w) { return w.length > 3 && y.indexOf(w) >= 0; });
  }

  // Všechny díly série nebo seriálu spojí pod jeden titul.
  function groupFamilies(items) {
    var list = [];
    groupItems(items).forEach(function (g) {
      var hits = list.filter(function (f) { return f.parts.some(function (p) { return sharedWords(p.key, g.key); }); });
      var home = hits[0];
      if (!home) { list.push({ parts: [g] }); return; }
      hits.slice(1).forEach(function (f) { home.parts = home.parts.concat(f.parts); list.splice(list.indexOf(f), 1); });
      home.parts.push(g);
    });
    list.forEach(function (f) {
      var first = f.parts[0], n = first.key.split(' ').length;
      f.parts.forEach(function (p) { n = Math.min(n, sharedWords(first.key, p.key) || 1); });
      var parts = [];
      f.parts.forEach(function (g) {
        var twin = parts.filter(function (p) { return samePart(p, g, n); })[0];
        if (!twin) { parts.push(g); return; }
        twin.files = twin.files.concat(g.files);
        twin.year = twin.year || g.year;
        if (g.name.length > twin.name.length) { twin.name = g.name; twin.key = g.key; }
      });
      f.cover = parts[0].files[0];
      f.count = parts.length;
      if (parts.length === 1) { f.title = parts[0].name; f.year = parts[0].year; }
      else {
        // Z více zápisů vybere ten s háčky a velkým písmenem.
        f.title = f.parts.map(function (p) { return p.title.split(' ').slice(0, n).join(' '); }).sort(function (a, b) {
          function rate(t) { return (plain(t) !== t.toLowerCase() ? 2 : 0) + (t !== t.toLowerCase() && t !== t.toUpperCase() ? 1 : 0); }
          return rate(b) - rate(a);
        })[0];
        parts.sort(function (a, b) {
          return a.season - b.season || a.episode - b.episode || (a.year && b.year ? a.year - b.year : 0) || (a.key < b.key ? -1 : 1);
        });
      }
      f.parts = parts;
    });
    return list;
  }

  function partsLabel(f) {
    var series = f.parts.filter(function (p) { return p.season; }).length, few = f.count < 5;
    return f.count + ' ' + (series === f.count ? (few ? 'díly' : 'dílů') : series ? (few ? 'tituly' : 'titulů') : few ? 'filmy' : 'filmů');
  }

  function pickGroup(groups, query, want) {
    var q = parseName(query);
    function rate(g) {
      if (want && want.u && g.files.some(function (f) { return f.u === want.u; })) return 1e6;
      return (g.key === q.key ? 1000 : (g.key + ' ').indexOf(q.key + ' ') === 0 ? 500 : g.key.indexOf(q.key) >= 0 ? 200 : 0) +
        (q.year && g.year === q.year ? 600 : 0) + (q.season && g.season === q.season && g.episode === q.episode ? 600 : 0) +
        (g.sec > 3000 && !g.season ? 100 : 0) + Math.min(g.files.length, 40);
    }
    return groups.slice().sort(function (a, b) { return rate(b) - rate(a); })[0] || null;
  }

  // Z mnoha souborů vybere nejvýš čtyři rozumné volby, první je nejlepší.
  function pickOptions(files, length) {
    var all = files.map(function (f) {
      var q = quality(f);
      return { file: f, tier: q.tier, label: q.label, lang: q.lang, rank: q.rank, mb: megabytes(f.s), likes: +f.l || 0, known: q.known, cam: q.cam, bad: q.bad || refused[f.u] > Date.now(), risky: q.risky ? 1 : 0, ws: isWs(f.u) ? 1 : 0, sec: q.sec };
    });
    // Jiná délka znamená jiný film stejného názvu, třeba starší zpracování.
    var good = all.filter(function (o) { return !o.bad && !(length && o.sec && Math.abs(o.sec - length) > 900); });
    if (good.length) all = good;
    // Přednost má Webshare. Přehraj.to zůstane jako záloha, první je jen když na Webshare film chybí nebo tam není česky ani slovensky.
    var shared = all.filter(function (o) { return o.ws; }), site = all.filter(function (o) { return !o.ws; });
    if (!shared.length || !site.length) return pickBest(all);
    if (orderBy() === 'pt') return pickBest(site).slice(0, 3).concat(pickBest(shared)[0]);
    var best = pickBest(shared).slice(0, 3), spare = pickBest(site)[0];
    if (orderBy() === 'ws') return best.concat(spare);
    var ours = function (o) { return o.rank > 2; };
    return ours(spare) && !best.some(ours) ? [spare].concat(best) : best.concat(spare);
  }

  function pickBest(all) {
    var result = [];
    [4, 3, 2, 1].forEach(function (tier) {
      var list = all.filter(function (o) { return o.tier === tier; }).sort(function (a, b) { return b.rank - a.rank || a.cam - b.cam || a.risky - b.risky || b.known - a.known || b.ws - a.ws || b.mb - a.mb || b.likes - a.likes; });
      if (!list.length) return;
      result.push(list[0]);
      var small = list.filter(function (o) { return o.mb && o.rank === list[0].rank && o.mb < list[0].mb * 0.6; }).sort(function (a, b) { return b.mb - a.mb; })[0];
      if (small && tier > 2) { small.label += ' úsporné'; result.push(small); }
      var other = list.filter(function (o) { return o.lang !== list[0].lang && o.rank > 1 && fileId(o.file) !== fileId(list[0].file); })[0];
      if (other && !small) result.push(other);
    });
    var top = Math.max.apply(null, result.map(function (o) { return o.rank; }));
    // Ověřené Full HD má přednost před pouhým slibem 4K v názvu.
    function sure(o) { return o.known && o.tier > 2 ? 1 : 0; }
    result.sort(function (a, b) { return (b.rank === top ? 1 : 0) - (a.rank === top ? 1 : 0) || a.cam - b.cam || a.risky - b.risky || sure(b) - sure(a) || b.tier - a.tier || b.ws - a.ws || b.mb - a.mb; });
    return result.slice(0, 4);
  }

  /* ---------- údaje o filmu ---------- */

  function tmdbKey() { return load(TMDB_KEY)[0] || ''; }

  // Plakáty dodává prostředník společný pro všechna zařízení. Když nejde, použije se klíč uložený v zařízení.
  var postersDown = false;
  function hasTmdb() { return !!(POSTERS && !postersDown || tmdbKey()); }

  function askPosters(url) {
    return Promise.race([getJson(url), new Promise(function (done, fail) {
      setTimeout(function () { fail(new Error('neodpovídá')); }, 8000);
    })]);
  }

  function getJson(url, headers) {
    return fetch(url, headers ? { headers: headers } : {}).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
  }

  // Databáze TMDB: https://developer.themoviedb.org. Klíč je buď krátký (v3), nebo dlouhý (v4).
  function tmdb(path, params, key) {
    var query = Object.keys(params || {}).filter(function (k) { return params[k]; }).map(function (k) { return k + '=' + encodeURIComponent(params[k]); });
    if (!key && POSTERS && !postersDown) {
      return askPosters(POSTERS + '/3/' + path + '?' + query.join('&')).catch(function (e) {
        if (e.message === '404') throw e; // film v databázi není, prostředník je v pořádku
        if (!postersDown) note('CHYBA prostředníka plakátů: ' + e.message);
        postersDown = true;
        if (!tmdbKey()) throw e;
        return tmdb(path, params);
      });
    }
    key = key || tmdbKey();
    var long = key.length > 40;
    query.push('language=cs-CZ');
    if (!long) query.push('api_key=' + encodeURIComponent(key));
    return getJson('https://api.themoviedb.org/3/' + path + '?' + query.join('&'), long ? { Authorization: 'Bearer ' + key } : null);
  }

  function tmdbItem(m) {
    return {
      id: m.id, tv: !m.title && !!m.name, title: m.title || m.name,
      orig: m.original_title && m.original_title !== m.title && !/[\u0400-\uffff]/.test(m.original_title.replace(/[\u2000-\u206f]/g, '')) ? m.original_title : '',
      year: +(m.release_date || m.first_air_date || '').slice(0, 4) || 0,
      text: m.overview || '', rating: m.vote_count > 5 ? m.vote_average : 0,
      poster: m.poster_path ? 'https://image.tmdb.org/t/p/w500' + m.poster_path : '',
      back: m.backdrop_path ? 'https://image.tmdb.org/t/p/w1280' + m.backdrop_path : ''
    };
  }

  // Z nalezených článků vybere ten, který k filmu opravdu patří. Radši žádný popis než popis jiného dílu.
  function rightOne(film, list) {
    function starts(a, b) { return a.indexOf(b + ' ') === 0; }
    list = list.filter(function (x) { return !film.year || !x.year || film.season || Math.abs(x.year - film.year) <= 1; });
    var exact = list.filter(function (x) { return x.keys.indexOf(film.key) >= 0; });
    if (exact.length) return exact[0];
    // „Harry Potter 3 Vězeň z Azkabanu“ a „Harry Potter a vězeň z Azkabanu“ je totéž.
    function core(k) { return k.split(' ').filter(function (w) { return w.length > 2 && !/^\d+$/.test(w); }).join(' '); }
    var words = core(film.key), alike = list.filter(function (x) { return x.keys.some(function (k) { return core(k) === words; }); });
    if (alike.length && words.split(' ').length > 2) return alike[0];
    var longer = list.filter(function (x) { return x.keys.some(function (k) { return starts(k, film.key); }); });
    if (longer.length === 1 && (film.year || film.key.indexOf(' ') > 0 && !film.first)) return longer[0];
    if (longer.length && film.year) return longer[0];
    // „Harry Potter 1“ je nejstarší film řady.
    if (longer.length && film.first) return longer.filter(function (x) { return x.year; }).sort(function (a, b) { return a.year - b.year; })[0] || null;
    if (longer.length) return null;
    return list.filter(function (x) { return (film.season || film.year && x.year) && x.keys.some(function (k) { return starts(film.key, k); }); })[0] || null;
  }

  function tmdbFind(film) {
    var type = film.season ? 'tv' : 'movie';
    return (film.id ? Promise.resolve({ results: [{ id: film.id }] }) : tmdb('search/' + type, film.season ? { query: film.title } : { query: film.title, year: film.year })).then(function (found) {
      var results = found.results || [];
      var best = film.id ? results[0] : (rightOne(film, results.map(function (m) {
        return {
          m: m, year: +(m.release_date || m.first_air_date || '').slice(0, 4) || 0,
          keys: [m.title, m.name, m.original_title, m.original_name].filter(Boolean).map(function (n) { return parseName(n).key; })
        };
      })) || {}).m;
      if (!best) return null;
      return tmdb(type + '/' + best.id, { append_to_response: 'credits' }).then(function (m) {
        var info = tmdbItem(m);
        info.genres = (m.genres || []).slice(0, 3).map(function (g) { return g.name.toLowerCase(); }).join(', ');
        info.gids = (m.genres || []).map(function (g) { return g.id; });
        info.cast = (m.credits && m.credits.cast || []).slice(0, 4).map(function (c) { return c.name; }).join(', ');
        // Kolik má seriál sérií a dílů: [číslo série, počet dílů].
        if (m.seasons) info.seasons = m.seasons.filter(function (s) { return s.season_number > 0 && s.episode_count > 0; }).map(function (s) { return [s.season_number, s.episode_count]; });
        info.source = 'Údaje o filmu: TMDB. Aplikace používá TMDB API, ale TMDB ji neschválila ani nepodporuje.';
        return info;
      });
    });
  }

  function wikiSearch(query, series) {
    return getJson('https://cs.wikipedia.org/w/api.php?action=query&generator=search&gsrlimit=20&prop=extracts|description|langlinks&exintro=1&explaintext=1&exchars=420&exlimit=20&lllang=en&lllimit=50&format=json&formatversion=2&origin=*&gsrsearch=' + encodeURIComponent(query)).then(function (data) {
      return (data.query && data.query.pages || []).sort(function (a, b) { return a.index - b.index; }).filter(function (p) {
        var about = p.description || '';
        return (series ? /seriál|sitcom/i : /\bfilm\b|pohádka|komedie/i).test(about) && (series || !/seriál/i.test(about)) && !/seznam|rozcestník|filmov\S* s[ée]ri|série .*film|postava|knih|knižní|herec|hereč|režis|žánr/i.test(about + ' ' + p.title);
      }).map(function (p) {
        return { p: p, year: +((p.description || '').match(/\b(19|20)\d\d\b/) || [0])[0], keys: [parseName(p.title.replace(/\s*\(.*/, '')).key] };
      });
    });
  }

  // Plakát bývá jen u anglického článku.
  function wikiPoster(page) {
    var link = page.langlinks && page.langlinks[0];
    if (!link) return Promise.resolve('');
    return getJson('https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&piprop=thumbnail&pithumbsize=600&pilicense=any&redirects=1&format=json&formatversion=2&origin=*&titles=' + encodeURIComponent(link.title)).then(function (data) {
      var image = data.query.pages[0].thumbnail;
      return image ? image.source : '';
    }).catch(function (e) { note('CHYBA plakátu: ' + e.message); return ''; });
  }

  function wikiFind(film) {
    // Číslo dílu ani krátká slova hledání nepomáhají.
    var words = film.title.normalize('NFC').split(' '), main = words.filter(function (w) { return w.length > 2 && !/^\d$/.test(w); });
    var kind = film.season ? ' seriál' : ' film';
    var byTitle = (main.length ? main : words).slice(0, 2).map(function (w) { return 'intitle:' + w; }).join(' ') + kind;
    // Překlep v jednom slově obejde první a nejdelší slovo názvu.
    var rest = main.slice(1).sort(function (a, b) { return b.length - a.length; })[0];
    return wikiSearch(main.length > 2 ? main.join(' ') + kind : byTitle, film.season).then(function (list) {
      return rightOne(film, list) || (main.length > 2 ? wikiSearch('intitle:' + main[0] + ' intitle:' + rest + kind, film.season).then(function (more) { return rightOne(film, more); }) : null);
    }).then(function (found) {
      if (!found) return null;
      return wikiPoster(found.p).then(function (poster) {
        return {
          title: found.p.title.replace(/\s*\(.*/, ''), year: film.year || found.year,
          text: found.p.extract || '', poster: poster, back: '', rating: 0, genres: '', cast: '',
          source: 'Popis: Wikipedie, licence CC BY-SA 4.0.' + (poster ? ' Plakát: anglická Wikipedie.' : '')
        };
      });
    });
  }

  // Vrátí údaje o filmu, nebo null. Výsledky si pamatuje, aby se neptal pořád dokola.
  function findInfo(film) {
    var base = hasTmdb();
    var id = (base ? 't:' : 'w:') + (film.id || film.key + '|' + (film.year || '') + (film.season ? '|s2' : '') + (film.first ? '|1' : ''));
    var cached = load(INFO_KEY).filter(function (x) { return x.id === id; })[0];
    if (cached) return Promise.resolve(cached.info);
    return (base ? tmdbFind(film).then(function (info) { return info || wikiFind(film); }) : wikiFind(film)).then(function (info) {
      var list = load(INFO_KEY).filter(function (x) { return x.id !== id; });
      list.unshift({ id: id, info: info });
      store(INFO_KEY, list.slice(0, 80));
      return info;
    }).catch(function (e) {
      if (base && !hasTmdb()) return findInfo(film); // prostředník vypadl, zbývá Wikipedie
      note('CHYBA údajů o filmu: ' + e.message);
      return null;
    });
  }

  function setBackground(url, root) {
    var bg = $('#ptv-bg', root);
    bg.className = url ? '' : 'plain';
    bg.style.backgroundImage = url ? 'url("' + url.replace(/["\\]/g, '') + '")' : '';
  }

  function hours(sec) {
    var h = Math.floor(sec / 3600), m = Math.round(sec % 3600 / 60);
    return sec ? (h ? h + ' h ' : '') + m + ' min' : '';
  }

  function metaLine(info, year, sec) {
    var rest = [year, hours(sec), info && info.genres].filter(Boolean).join('  ·  ');
    return el('div', { 'class': 'ptv-meta' }, [
      info && info.rating ? el('b', { text: '★ ' + info.rating.toFixed(1).replace('.', ',') }) : null,
      el('span', { text: rest })
    ]);
  }

  function filmName(g) {
    return g.name + (g.season ? ' ' + g.season + '×' + (g.episode < 10 ? '0' : '') + g.episode : '');
  }

  /* ---------- stránka filmu ---------- */

  var dropFakes = null; // překreslí otevřenou stránku filmu

  function buildFilm(body, query) {
    var want = null, items = readItems(source), next = nextPage(source), showAll = false, chosen = null;
    try { want = JSON.parse(session(WANT_KEY)); } catch (e) { /* nic nečeká */ }
    if (want && want.q !== query) want = null;
    if (want && want.u && !items.some(function (f) { return f.u === want.u; })) items.unshift(want);
    items = items.filter(usable);
    note('nalezeno souborů: ' + items.length);

    // Díly dohledané po sériích zůstanou i po návratu z přehrávání. next[série] = adresa další stránky, '' = víc jich není.
    var found = null, open = null, started = false;
    try { found = JSON.parse(session(SERIES_KEY)); } catch (e) { /* nic uloženého */ }
    if (!found || found.q !== query) found = { q: query, items: [], next: {} };
    items = items.concat(fresh(found.items));
    var shared = wsSaved(query);
    if (shared) items = items.concat(fresh(shared));
    var other = savedRescue(query), names = other ? other.names : [query].concat(want && want.orig || []), verdict = {};
    if (other) items = items.concat(fresh(other.items));
    render(true);
    // Po skrytí falešného souboru se stránka překreslí bez něj.
    dropFakes = function () {
      if (!document.contains(body)) return;
      items = items.filter(usable);
      found.items = found.items.filter(usable);
      session('ptv-last', null);
      render();
    };
    // Po přímém otevření stránky se nálezy z Webshare doplní dodatečně.
    if (!shared) wsSearch(query).then(kidCheck).then(function (list) {
      var added = fresh(list), at = current;
      if (!added.length || !document.contains(body) || mode !== 'app') return;
      items = items.concat(added);
      render();
      if (at && document.contains(at)) setFocus(at);
    });

    function usable(f) { return kidPass(f) && !isFake(f) && (inPlace(f) || !!want && want.u === f.u); }
    function fresh(list) { return list.filter(function (f) { return usable(f) && !items.some(function (x) { return x.u === f.u; }); }); }
    function fits(g) {
      return g.files.some(function (f) {
        if (!verdict.hasOwnProperty(f.u)) verdict[f.u] = isHit(f.t, names, want && want.id ? want.year || 0 : 0);
        return verdict[f.u];
      });
    }
    function groupId(g) { return g.key + '|' + (g.season ? '' : g.year) + '|' + g.season + '|' + g.episode; }

    // Hledání seriálu bez čísla dílu otevře přehled sérií.
    function startSeries(groups, saved) {
      var back = saved.indexOf(query + '|seriál|') === 0 ? saved.slice(query.length + 8).split('|') : null;
      if (back) return { season: +back[0], key: back[1] };
      if (!chosen || !chosen.season || !chosen.key || parseName(query).season || want && want.u || saved === query + '|' + groupId(chosen)) return null;
      var asked = /(?:^| )s(\d{1,2})$|(?:^| )(\d{1,2})\.? (?:serie|rada|sezona)$/.exec(plain(query).trim());
      return { key: chosen.key, season: asked ? +(asked[1] || asked[2]) : 0 };
    }

    function openSeries(key, season, from) {
      open = { key: key, season: season, from: from };
      render();
    }

    function openGroup(x) {
      open = null;
      session(GROUP_KEY, query + '|' + groupId(x));
      render();
    }

    // Ostatní nálezy: film je jedna karta a seriál taky jedna.
    function otherCards(list) {
      return bySource(oncePerShow(list), function (x) { return pickOptions(x.files, 0)[0].file.u; }).map(function (x) {
        var c = card({ url: '#', title: x.season ? x.title + ' (seriál)' : filmName(x) + (x.year ? ' (' + x.year + ')' : ''), img: x.files[0].i, left: x.season ? '' : x.files[0].d, src: sourceOf(x.files) });
        c.setAttribute('data-film', x.files[0].u);
        c.onclick = function (e) { e.preventDefault(); if (x.season) openSeries(x.key, 0); else openGroup(x); };
        return c;
      });
    }

    function episodeCard(g) {
      var c = card({
        url: '#', title: episodeName(g), img: g.files[0].i, left: g.files[0].d, src: sourceOf(g.files),
        progress: Math.max.apply(null, g.files.map(function (f) { return watchedPart(f.u); }))
      });
      c.setAttribute('data-film', g.files.map(function (f) { return f.u; }).join('\n'));
      c.setAttribute('data-episode', g.season + 'x' + g.episode);
      c.onclick = function (e) { e.preventDefault(); openGroup(g); };
      return c;
    }

    function renderSeries(groups) {
      var key = open.key, parts = episodesOf(groups, key), title = showTitle(parts), known = [], busy = false, failed = false;
      if (!open.season) {
        // Začne tam, kde se naposledy skončilo.
        var last = load(HISTORY_KEY).map(function (h) { return parseName(h.title); }).filter(function (i) { return i.season && i.key === key; })[0];
        open.season = last ? last.season : parts[0].season;
      }
      var heading = el('h1', { text: title }), facts = el('div', {}), about = el('p', { 'class': 'ptv-about' });
      var tabs = el('div', { 'class': 'ptv-line' }), label = el('div', { 'class': 'ptv-h' }), grid = el('div', { 'class': 'ptv-grid' });
      var foot = el('div', { 'class': 'ptv-foot' }), rest = el('div', {}), credit = el('div', { 'class': 'ptv-credit' });
      setBackground('');
      body.appendChild(el('div', { 'class': 'ptv-hero', style: 'min-height:0' }, [heading, facts, about]));
      [tabs, label, grid, foot, rest, credit].forEach(function (n) { body.appendChild(n); });
      var others = otherCards(groups.filter(function (x) { return x.key !== key || !x.season; }));
      if (others.length) {
        rest.appendChild(el('div', { 'class': 'ptv-h', text: 'Další nalezené' }));
        rest.appendChild(el('div', { 'class': 'ptv-line' }, others));
      }
      draw();
      setFocus($all('[data-episode]', grid).filter(function (c) { return c.getAttribute('data-episode') === open.from; })[0] || $('.ptv-on', tabs));
      if (!open.from) body.scrollTop = 0;
      searchSeason();

      findInfo({ title: title, key: key, year: 0, season: 1 }).then(function (info) {
        if (!info || !document.contains(tabs)) return;
        about.textContent = shorten(info.text || '', 240);
        facts.appendChild(metaLine(info, info.year, 0));
        credit.textContent = info.source || '';
        setBackground(info.back);
        known = info.seasons || [];
        draw();
      });

      // Překreslí série a díly, zvýraznění nechá na stejném místě.
      function draw() {
        var n = open.season, at = current && document.contains(current) && current.getAttribute('data-keep');
        parts = episodesOf(groupItems(items), key);
        var seasons = parts.map(function (g) { return g.season; }).concat(known.map(function (s) { return s[0]; }), n)
          .filter(function (s, i, all) { return all.indexOf(s) === i; }).sort(function (a, b) { return a - b; });
        var here = parts.filter(function (g) { return g.season === n; }), total = (known.filter(function (s) { return s[0] === n; })[0] || [0, 0])[1];
        session(GROUP_KEY, query + '|seriál|' + n + '|' + key);

        [tabs, grid, foot].forEach(function (x) { x.textContent = ''; });
        seasons.forEach(function (s) {
          tabs.appendChild(el('button', {
            'class': 'ptv-btn' + (s === n ? ' ptv-on' : ''), 'data-keep': 's' + s, text: s + '. série', onclick: function () {
              if (busy || s === open.season) return;
              open.season = s; failed = false;
              draw();
              searchSeason();
            }
          }));
        });
        // Řada sérií zůstane u té otevřené.
        var on = $('.ptv-on', tabs).getBoundingClientRect(), row = tabs.getBoundingClientRect();
        tabs.scrollLeft += on.left + on.width / 2 - row.left - row.width / 2;
        label.textContent = n + '. série: ' + (here.length ? episodesLabel(here.length) + (total > here.length ? ' z ' + total : '') : busy ? 'hledám díly…' : 'žádný díl se nenašel');
        here.forEach(function (g) {
          var c = episodeCard(g);
          c.setAttribute('data-keep', 'e' + g.episode);
          grid.appendChild(c);
        });
        if (busy || failed || found.next[n]) {
          foot.appendChild(el('button', {
            'class': 'ptv-btn', 'data-keep': 'more', onclick: function () { searchSeason(true); },
            text: busy ? 'Hledám další díly…' : failed ? 'Hledání se nepovedlo, zkusit znovu' : 'Hledat další díly ' + n + '. série'
          }));
        }
        foot.appendChild(el('button', { 'class': 'ptv-btn', 'data-keep': 'all', text: 'Všechny nalezené soubory (' + items.length + ')', onclick: function () { showAll = true; render(); } }));
        if (at) setFocus($('[data-keep="' + at + '"]', body) || $('.ptv-on', tabs));
      }

      // Web vrací díly napřeskáčku po malých částech, proto se každá série dohledá zvlášť.
      function searchSeason(more) {
        var n = open.season, url = found.next[n];
        if (busy || url === '' || url && !more) return;
        busy = true; failed = false;
        draw();
        Promise.all([skipSite() ? '' : fetch(url || '/hledej/' + encodeURIComponent(title + ' S' + two(n)), { credentials: 'same-origin' }).then(function (r) {
          if (!r.ok) throw new Error(r.status);
          return r.text();
        }), more ? [] : wsSearch(title + ' S' + two(n))]).then(function (both) {
          return kidCheck(readItems(new DOMParser().parseFromString(both[0], 'text/html')).concat(both[1])).then(function () { return both; });
        }).then(function (both) {
          var doc = new DOMParser().parseFromString(both[0], 'text/html'), all = readItems(doc), added = fresh(all.concat(both[1]));
          items = items.concat(added);
          found.items = found.items.concat(added);
          // Když už na stránce nic z této série není, další stránky nemá smysl zkoušet.
          found.next[n] = all.some(function (f) { var i = parseName(f.t); return i.season === n && i.key === key; }) && nextPage(doc) || '';
          session(SERIES_KEY, JSON.stringify(found));
          note(n + '. série: dohledáno souborů ' + added.length);
        }).catch(function (e) {
          failed = true;
          note('CHYBA hledání dílů: ' + e.message);
        }).then(function () {
          busy = false;
          if (document.contains(tabs)) draw();
        });
      }
    }

    function render(first) {
      var groups = groupItems(items);
      var saved = session(GROUP_KEY) || '';
      var ours = want && want.u ? [] : groups.filter(fits), kept = groups.filter(function (g) { return query + '|' + groupId(g) === saved; })[0];
      chosen = kept || pickGroup(ours.length ? ours : groups, want && want.q === query && want.year ? query + ' ' + want.year : query, want);
      if (!started) { started = true; open = startSeries(groups, saved); }
      if (open && !episodesOf(groups, open.key).length) open = null;
      stepBack = kept && !ours.length && !(want && want.u) ? function () { session(GROUP_KEY, null); render(); } : null;
      body.textContent = '';
      body.scrollTop = 0;
      if (!chosen) {
        setBackground('');
        body.appendChild(el('div', { 'class': 'ptv-hint', text: kid() ? 'Pro tento profil se nic vhodného nenašlo. Zkuste jiný název.' : place() !== 'oba' && wsState() === 'vip' && !noSite() ? 'Tady se nic nenašlo. Nahoře pod tlačítkem Zdroj můžete hledat v obou zdrojích.' : 'Nic se nenašlo, ani pod podobným názvem. Zkuste jiný název.' }));
        if (first) setFocus($('#ptv-q'));
        return;
      }
      if (showAll) renderAll();
      else if (open) renderSeries(groups);
      else if (!kept && !ours.length && !(want && want.u)) renderSimilar(groups);
      else renderFilm(groups);
    }

    // Hledaný film mezi nálezy není: nabídne podobné a nevydává je za něj.
    function renderSimilar(groups) {
      var cards = otherCards(groups);
      setBackground('');
      body.appendChild(el('div', { 'class': 'ptv-h', text: 'Přesně tenhle název se nenašel. Nejpodobnější nálezy:' }));
      body.appendChild(el('div', { 'class': 'ptv-grid' }, cards));
      setFocus(cards[0]);
      body.scrollTop = 0;
    }

    function renderAll() {
      var back = el('button', { 'class': 'ptv-btn', text: open ? 'Zpět na seriál' : 'Zpět na film', onclick: function () { showAll = false; render(); } });
      stepBack = back.onclick;
      body.appendChild(el('div', { style: 'margin-bottom:1.6vw' }, [back]));
      body.appendChild(el('div', { 'class': 'ptv-grid' }, bySource(items, function (f) { return f.u; }).map(function (f) {
        return card({ url: f.u, title: f.t, img: f.i, left: f.d, right: f.s, src: sourceName(f.u), progress: watchedPart(f.u) });
      })));
      setFocus($('a.ptv-card', body) || back);
    }

    function renderFilm(groups) {
      var g = chosen, opts = [], wasRank = {}, box = el('div', { 'class': 'ptv-opts' });
      var cover = el('div', { 'class': 'ptv-cover', text: g.title });
      var title = el('h1', { text: filmName(g) });
      var facts = el('div', {}, [metaLine(null, g.year, g.sec)]);
      var about = el('p', { 'class': 'ptv-about', text: 'Hledám popis…' });
      var credit = el('div', { 'class': 'ptv-credit' });
      function drawOptions(checked) {
        var options = pickOptions(g.files, g.season ? 0 : g.sec);
        box.textContent = '';
        opts = options.map(function (o, i) {
          wasRank[o.file.u] = wasRank[o.file.u] && o.bad ? wasRank[o.file.u] : o.rank;
          return el('button', {
            'class': 'ptv-opt', 'data-url': o.file.u, onclick: function () {
              session(GROUP_KEY, query + '|' + groupId(g));
              session('ptv-last', o.file.u);
              rememberWhy(o, i, options, filmName(g));
              note('vybrána kvalita ' + o.label + (o.ws ? ' z Webshare' : '') + ', ' + o.lang + ', ' + (o.file.s || 'velikost neznámá'));
              openFile(o.file);
            }
          }, [
            i === 0 && options.length > 1 ? el('em', { text: 'NEJLEPŠÍ' }) : null,
            el('b', { text: o.label }), el('span', { text: o.lang }),
            o.cam ? el('span', { text: 'natočeno v kině' }) : null,
            el('span', { text: (o.file.s || o.file.d) + (checked && !o.known ? ' · odhad' : '') }),
            el('span', { 'class': 'ptv-from' + (o.ws ? ' w' : ''), text: o.ws ? 'Webshare' : 'Přehraj.to' }),
            watchedPart(o.file.u) ? el('span', { text: 'zhlédnuto ' + watchedPart(o.file.u) + ' %' }) : null
          ]);
        });
        opts.forEach(function (b) { box.appendChild(b); });
      }
      function pickFake() {
        openMenu([['Který?', pickOptions(g.files, g.season ? 0 : g.sec).map(function (o) {
          return [o.label + ', ' + o.lang + ', ' + (o.file.s || o.file.d) + ', ' + (o.ws ? 'Webshare' : 'Přehraj.to'), function () { askFake(o.file, dropFakes); }];
        })]]);
        $('#ptv-menu').classList.add('ptv-pickmenu');
      }
      function withUrl(url) { return opts.filter(function (b) { return b.getAttribute('data-url') === url; })[0]; }
      drawOptions();
      var failed = {};
      nextFile = function (url) {
        if (!document.contains(box)) return null;
        var was = wasRank[url] || 0;
        failed[url] = true;
        drawOptions(true);
        if (Object.keys(failed).length > 3) return null;
        return pickOptions(g.files, g.season ? 0 : g.sec).filter(function (o) { return o.ws && !o.bad && !failed[o.file.u] && o.rank >= was; })[0] || null;
      };
      var fit = el('div', {});
      function drawFit(focusId) {
        fit.textContent = '';
        FITS.forEach(function (f) {
          var b = el('button', { 'class': 'ptv-btn' + (fitMode() === f[0] ? ' ptv-on' : ''), text: f[1], onclick: function () { store(FIT_KEY, [f[0]]); drawFit(f[0]); } });
          fit.appendChild(b);
          if (focusId === f[0]) setFocus(b);
        });
      }
      drawFit();

      body.appendChild(el('div', { 'class': 'ptv-film' }, [cover, el('div', { 'class': 'ptv-info' }, [
        title, facts, about,
        el('div', { 'class': 'ptv-h', text: 'V jaké kvalitě přehrát' }), box,
        el('div', { 'class': 'ptv-h', text: 'Obraz' }), fit
      ])]));

      var others = groups.filter(function (x) { return x !== g; });
      if (g.season && g.key) {
        var toSeries = function () { openSeries(g.key, g.season, g.season + 'x' + g.episode); };
        stepBack = toSeries;
        body.appendChild(el('div', {}, [el('button', { 'class': 'ptv-btn', text: 'Všechny série a díly', onclick: toSeries })]));
        var after = episodesOf(groups, g.key).filter(function (x) { return x.season > g.season || x.season === g.season && x.episode > g.episode; }).slice(0, 20);
        if (after.length) {
          body.appendChild(el('div', { 'class': 'ptv-h', text: 'Následující díly' }));
          body.appendChild(el('div', { 'class': 'ptv-line' }, after.map(function (x) {
            var c = episodeCard(x);
            $('.ptv-t', c).textContent = x.season + '. série, ' + episodeName(x);
            return c;
          })));
        }
        others = others.filter(function (x) { return !x.season || x.key !== g.key; });
      }
      if (others.length) {
        body.appendChild(el('div', { 'class': 'ptv-h', text: 'Další nalezené' }));
        body.appendChild(el('div', { 'class': 'ptv-line' }, otherCards(others)));
      }
      var more = next ? el('button', { 'class': 'ptv-btn', text: 'Hledat dál', onclick: function () { loadMore(more); } }) : null;
      body.appendChild(el('div', { 'class': 'ptv-foot' }, [
        more, !mayFake() || !opts.length ? null : el('button', { 'class': 'ptv-btn', text: 'Je to fejk? Skrýt soubor', onclick: pickFake }),
        el('button', { 'class': 'ptv-btn', text: 'Všechny nalezené soubory (' + items.length + ')', onclick: function () { showAll = true; render(); } })
      ]));
      body.appendChild(credit);

      var last = session('ptv-last');
      setFocus(withUrl(last) || opts[0]);
      body.scrollTop = 0;
      setBackground('');

      title.classList.toggle('ptv-long', title.textContent.length > 26);

      checkQuality(g.files).then(function (changed) {
        if (!changed || !document.contains(box)) return;
        // Vybraný soubor zůstane vybraný, jen výchozí volba se přesune na nově zjištěnou nejlepší.
        var at = opts.indexOf(current), url = at > 0 || at === 0 && last && withUrl(last) === current ? current.getAttribute('data-url') : '';
        drawOptions(true);
        if (at >= 0) setFocus(withUrl(url) || opts[0]);
      });

      findInfo({ title: g.name, key: parseName(g.name).key, first: g.first, year: g.year, season: g.season, id: want && want.id && !g.season && want.year === g.year ? want.id : 0 }).then(function (info) {
        if (!document.contains(about)) return;
        about.textContent = info && info.text ? shorten(info.text, 380) : 'Popis se nepodařilo najít.';
        if (!info || !info.poster) { cover.style.display = 'none'; setBackground(info && info.back || g.files[0].i); }
        if (!info) return;
        if (info.title && !g.season) title.textContent = info.title;
        title.classList.toggle('ptv-long', title.textContent.length > 26);
        facts.textContent = '';
        facts.appendChild(metaLine(info, g.year || info.year, g.sec));
        if (info.cast) facts.appendChild(el('div', { 'class': 'ptv-meta', text: 'Hrají: ' + info.cast }));
        credit.textContent = info.source || '';
        if (info.poster) {
          cover.textContent = '';
          cover.style.backgroundImage = 'url("' + info.poster.replace(/["\\]/g, '') + '")';
          // Vedle plakátu by rozmazaný snímek z filmu jen rušil.
          setBackground(info.back);
        }
      });
    }

    function loadMore(button) {
      if (button.textContent === 'Hledám…') return;
      button.textContent = 'Hledám…';
      fetch(next, { credentials: 'same-origin' }).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.text();
      }).then(function (html) {
        return kidCheck(readItems(new DOMParser().parseFromString(html, 'text/html'))).then(function () { return html; });
      }).then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var added = fresh(readItems(doc));
        note('další stránka: ' + added.length + ' souborů');
        if (!added.length) { button.textContent = loginLink() ? 'Víc ukáže web až po přihlášení' : 'Víc už toho není'; return; }
        items = items.concat(added);
        next = nextPage(doc);
        session(GROUP_KEY, query + '|' + groupId(chosen));
        render();
      }).catch(function (e) { note('CHYBA načtení další stránky: ' + e.message); button.textContent = 'Nepovedlo se, zkusit znovu'; });
    }
  }

  function shorten(text, max) {
    text = text.replace(/\s+/g, ' ').trim();
    if (text.length <= max) return text;
    var cut = text.slice(0, max), stop = cut.lastIndexOf('. ');
    return stop > max * 0.5 ? cut.slice(0, stop + 1) : cut.slice(0, cut.lastIndexOf(' ')) + '…';
  }

  // Otevře stránku filmu; konkrétní soubor přidá do výsledků, i kdyby ho hledání nenašlo.
  function openFilm(film) {
    var query = film.title.replace(/[\/\\]+/g, ' ').trim();
    var want = { q: query };
    ['t', 'u', 'i', 'd', 's', 'h', 'l', 'id', 'year', 'orig'].forEach(function (k) { if (film[k]) want[k] = film[k]; });
    session(WANT_KEY, JSON.stringify(want));
    session(GROUP_KEY, null);
    session('ptv-last', film.u || film.title);
    visit('/hledej/' + encodeURIComponent(query));
  }

  function filmCard(film) {
    var c = card({ url: '#', title: film.title + (film.year ? ' (' + film.year + ')' : ''), img: film.poster || film.i, src: film.src });
    if (film.poster) c.classList.add('ptv-poster');
    c.setAttribute('data-film', film.u || film.title);
    c.onclick = function (e) { e.preventDefault(); openFilm(film); };
    return c;
  }

  /* ---------- filtr podle žánru a herce ---------- */

  // Pohádky databáze jako žánr nemá: berou se české rodinné fantasy filmy a filmy se štítkem pohádka.
  var GENRES = [
    ['Akční', '28'], ['Dobrodružné', '12'], ['Sci-fi', '878'], ['Fantasy', '14'], ['Komedie', '35'], ['Romantické', '10749'],
    ['Pohádky', ''], ['Kreslené', '16'], ['Rodinné', '10751'], ['Dokumentární', '99'], ['Horor', '27'], ['Thriller', '53'],
    ['Krimi', '80'], ['Mysteriózní', '9648'], ['Drama', '18'], ['Historické', '36'], ['Válečné', '10752'], ['Western', '37'], ['Hudební', '10402']
  ];
  var RANDOM = 'nahodne', MINE = 'pro-me';
  var SORTS = [['Oblíbené', ''], ['Nejlépe hodnocené', 'vote_average.desc'], ['Nejnovější', 'primary_release_date.desc'], ['Náhodně', RANDOM]];
  var YEARS = [['Kdykoli', '', ''], ['Od roku 2020', '2020', ''], ['2010–2019', '2010', '2019'], ['2000–2009', '2000', '2009'], ['1990–1999', '1990', '1999'], ['1980–1989', '1980', '1989'], ['Starší', '', '1979']];
  var FACE = 'https://image.tmdb.org/t/p/h632';

  // Otevřený výběr: b = listování { s řazení, g žánr, y období, o původ }, r = číslo náhodného pořadí, g = žánr, p = herec [id, jméno, fotka], s = řazení, n = načtené stránky filmů, q = hledané jméno, m = stránky herců, last = odkud se vrací.
  function savedFilter() {
    try { return JSON.parse(session(FILTER_KEY)); } catch (e) { return null; }
  }

  function openFilter(state, returned) {
    var old = $('#ptv-filter');
    if (old) old.parentNode.removeChild(old);
    state = state || {};
    session(FILTER_KEY, JSON.stringify(state));
    var view = el('div', { id: 'ptv-filter' });
    $('#ptv-app').appendChild(view);
    setFocus(null);
    if (state.p) actorFilms(view, state, returned);
    else if (state.b) browseFilms(view, state, returned);
    else if (state.g) genreFilms(view, state, returned);
    else filterMenu(view, state);
  }

  function closeFilter() {
    var view = $('#ptv-filter'), state = savedFilter() || {};
    if (!view) return false;
    if (view.__keep) view.__keep();
    if (state.g || state.p) {
      openFilter({ q: state.q, m: state.m, last: state.p ? 'h' + state.p[0] : state.g });
      return true;
    }
    session(FILTER_KEY, null);
    var button = !state.b ? '#ptv-filterbtn' : state.b.s === RANDOM ? '#ptv-luckybtn' : '#ptv-browsebtn';
    if ($('#ptv-app').__stale) visit('/'); else view.parentNode.removeChild(view);
    setFocus($(button) || $('#ptv-q'));
    return true;
  }

  // Mřížka, která se doplňuje tlačítkem. load(strana) vrátí { cards, more }.
  function filterGrid(view, state, key, label, load, ready) {
    var grid = el('div', { 'class': 'ptv-grid' }), wait = el('div', { 'class': 'ptv-hint' }), page = 0, seen = {};
    var next = el('button', { 'class': 'ptv-btn', onclick: function () { more(page + 1); } });
    [grid, wait, el('div', { 'class': 'ptv-foot' }, [next])].forEach(function (n) { view.appendChild(n); });

    function more(to) {
      var asks = [], first = !page, pressed = current === next;
      for (var i = page + 1; i <= to; i++) asks.push(load(i));
      wait.style.display = '';
      wait.textContent = 'Načítám…';
      next.style.display = 'none';
      Promise.all(asks).then(function (parts) {
        if (!alive(grid)) return;
        var cards = [], last = parts[parts.length - 1].more;
        parts.forEach(function (part) {
          part.cards.forEach(function (c) {
            var open = c.onclick;
            c.onclick = function (e) { state.at = c.__id; session(FILTER_KEY, JSON.stringify(state)); setFocus(c); open(e); };
            if (seen[c.__id]) return;
            seen[c.__id] = true;
            grid.appendChild(c);
            cards.push(c);
          });
        });
        page = to;
        state[key] = to;
        session(FILTER_KEY, JSON.stringify(state));
        // Dětskému profilu může z celé stránky nezbýt nic.
        if (!cards.length && last && to < 3) { more(to + 1); return; }
        next.textContent = label;
        next.style.display = last ? '' : 'none';
        wait.textContent = 'Nic jsem nenašel.';
        wait.style.display = grid.firstChild ? 'none' : '';
        if (scope() !== $('#ptv-filter')) return;
        if (first) ready(cards);
        else if (cards[0] && (pressed || !current || !visible(current))) setFocus(cards[0]);
      }).catch(function (e) {
        note('CHYBA filtru: ' + e.message);
        if (!document.contains(grid)) return;
        wait.textContent = e.message === '404' ? 'Tento výběr databáze filmů zatím nenabízí.' : 'Výběr se teď nepodařilo načíst.';
        next.textContent = 'Zkusit znovu';
        next.style.display = '';
        if (scope() === $('#ptv-filter') && (!current || !visible(current))) setFocus(next);
      });
    }
    more(state[key] || 1);
  }

  // Označí film, od kterého se uživatel vrátil, jinak první.
  function focusFilm(view, returned, state) {
    return function (cards) {
      var match = returned && cards.filter(function (c) { return c.__id === state.at; })[0];
      if (current && visible(current)) return;
      setFocus(match || cards[0] || null);
      if (!match) view.scrollTop = 0;
    };
  }

  // Filmy z databáze převede na karty. Dětský profil dostane jen ty, které mu věkem patří.
  function filterCards(list, size) {
    list = list.filter(function (m) { return !m.adult && /[a-z]/i.test(m.title || '') && !/[\u0400-\u04ff\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/.test(m.title); });
    return (kid() ? Promise.all(list.map(function (m) { return ageById('movie', m.id); })) : Promise.resolve(null)).then(function (found) {
      return list.filter(function (m, i) { return !found || suits(found[i]); }).map(function (m) {
        var film = tmdbItem(m);
        film.poster = film.poster.replace('/w500/', '/' + (size || 'w342') + '/');
        film.genres = GENRES.filter(function (g) { return g[1] && (m.genre_ids || []).indexOf(+g[1]) >= 0; }).slice(0, 3).map(function (g) { return g[0].toLowerCase(); }).join(', ');
        film.ids = m.genre_ids || [];
        return filmTile(film);
      });
    });
  }

  function filmTile(film) {
    var c = filmCard(film), stars = film.rating ? '★ ' + film.rating.toFixed(1).replace('.', ',') : '';
    c.classList.add('ptv-poster');
    c.__id = film.id;
    c.__film = film;
    $('.ptv-t', c).textContent = film.title;
    if (film.year) $('.ptv-img', c).appendChild(el('span', { 'class': 'ptv-tag ptv-year', text: String(film.year) }));
    c.appendChild(el('div', { 'class': 'ptv-x' }, [el('b', { text: [stars, film.year, film.genres].filter(Boolean).join('  ·  ') }), el('span', { text: shorten(film.text || '', 210) })]));
    return c;
  }

  function genresFor() { return GENRES.filter(function (g) { return !kid() || kid() === 17 || !/^(27|53|80|10752)$/.test(g[1]); }); }
  function genreOf(name) { return GENRES.filter(function (g) { return g[0] === name; })[0]; }

  // Jedna stránka filmů z databáze. how: s = řazení, y = období, o = původ. Vrátí { list, total }.
  function discover(genre, how, page) {
    var asks = !genre ? [{}] : genre[1] ? [{ with_genres: genre[1] }] : [{ with_genres: '10751,14', with_original_language: 'cs' }, { with_keywords: '3205|179411' }];
    if (how.o && genre && !genre[1]) asks.pop();
    var years = YEARS.filter(function (y) { return y[0] === how.y; })[0] || YEARS[0], sort = how.s || 'popularity.desc', today = new Date().toISOString().slice(0, 10);
    return Promise.all(asks.map(function (ask) {
      var q = { page: page, sort_by: sort, include_adult: 'false' }, best = sort === 'vote_average.desc';
      Object.keys(ask).forEach(function (k) { q[k] = ask[k]; });
      if (how.o) q.with_original_language = 'cs';
      // Málo hlasů = náhodné hodnocení, proto je u nejlépe hodnocených hranice vyšší.
      q['vote_count.gte'] = q.with_original_language ? (best ? 20 : 5) : best ? (genre && genre[1] === '99' ? 100 : 300) : genre && genre[1] === '99' || sort === 'primary_release_date.desc' ? 30 : 100;
      if (years[1]) q['primary_release_date.gte'] = years[1] + '-01-01';
      if (years[2]) q['primary_release_date.lte'] = years[2] + '-12-31';
      else if (sort === 'primary_release_date.desc') q['primary_release_date.lte'] = today;
      if (kid() && kid() !== 17) { q.certification_country = 'DE'; q['certification.lte'] = kid() <= 7 ? '6' : '12'; }
      return tmdb('discover/movie', q);
    })).then(function (found) {
      var list = [];
      for (var i = 0; i < 20; i++) found.forEach(function (d) { if (d.results && d.results[i] && d.results[i].poster_path) list.push(d.results[i]); });
      return { list: list, total: Math.min(50, Math.max.apply(null, found.map(function (d) { return d.total_pages || 0; }))) };
    });
  }

  function genreFilms(view, state, returned) {
    var genre = genreOf(state.g) || GENRES[0];
    note('filtr: žánr');
    view.appendChild(el('h1', { text: genre[0] }));
    filterGrid(view, state, 'n', 'Další filmy', function (page) {
      return discover(genre, {}, page).then(function (found) {
        return filterCards(found.list).then(function (cards) { return { cards: cards, more: page < found.total }; });
      });
    }, focusFilm(view, returned, state));
  }

  function startBrowse() {
    var last = savedBrowse(BROWSE_KEY);
    openFilter(last ? { b: last.b, r: last.r, at: last.at } : { b: knownTaste() ? { s: MINE } : {} }, true);
  }
  function savedBrowse(key) {
    try { return JSON.parse(session(key)); } catch (e) { return null; }
  }

  function surprise(state, how) {
    openFilter({ b: { s: RANDOM, g: how.g, y: how.y, o: how.o }, r: 1 + Math.floor(Math.random() * 9000), q: state.q, m: state.m });
  }

  // Listování: dole řada plakátů bez konce, nahoře popis filmu, na kterém se právě stojí.
  function browseFilms(view, state, returned) {
    var how = state.b, seed = state.r || 1, page = 0, busy = false, left = true, cards = [], shown = null, timer = 0;
    var store = how.s === RANDOM ? LUCKY_KEY : BROWSE_KEY, old = savedBrowse(store), look = viewMode();
    if (old && (JSON.stringify(old.b) !== JSON.stringify(how) || old.r !== state.r || !old.films.length)) old = null;
    view.classList.add('ptv-b-' + look);
    view.__keep = keep;

    // Zapamatuje načtené filmy i místo, kde se skončilo. Ukládá se jen při odchodu, ne při každém kroku.
    function keep() {
      if (!cards.length) return;
      var at = Math.max(0, cards.indexOf(shown)), from = Math.max(0, Math.min(at - 40, cards.length - 400));
      state.at = shown ? shown.__id : 0;
      session(store, JSON.stringify({ b: how, r: state.r, at: state.at, n: page, left: left, films: cards.slice(from).map(function (c) { return c.__film; }) }));
      if (savedFilter()) session(FILTER_KEY, JSON.stringify(state));
    }
    var back = el('div', { 'class': 'ptv-browseback' }), about = el('div', { 'class': 'ptv-browsefilm' }), line = el('div', { 'class': 'ptv-line' });
    note('filtr: listování');
    function again(change) {
      var next = { s: how.s, g: how.g, y: how.y, o: how.o };
      Object.keys(change).forEach(function (k) { next[k] = change[k]; });
      openFilter({ b: next, r: state.r, q: state.q, m: state.m });
    }
    function pick(label, key, list) {
      var now = list.filter(function (x) { return x[1] === (how[key] || ''); })[0] || list[0];
      return el('button', { 'class': 'ptv-btn', text: label + ': ' + now[0], onclick: function () {
        openMenu([[label, list.map(function (x) {
          return [x[0], function () { var change = {}; change[key] = x[1]; if (x[1] === RANDOM) surprise(state, how); else again(change); }, x === now];
        })]]);
        $('#ptv-menu').classList.add('ptv-pickmenu');
        setFocus($('#ptv-menu .ptv-on'));
      } });
    }
    var tools = el('div', { 'class': 'ptv-browsetools' }, [
      pick('Řadit', 's', knownTaste() || how.s === MINE ? [SORTS[0], ['Pro mě', MINE]].concat(SORTS.slice(1)) : SORTS),
      pick('Žánr', 'g', [['Vše', '']].concat(genresFor().map(function (g) { return [g[0], g[0]]; }))),
      pick('Období', 'y', YEARS.map(function (y) { return [y[0], y[1] || y[2] ? y[0] : '']; })),
      pick('Původ', 'o', [['Celý svět', ''], ['České filmy', 'cs']]),
      el('button', { 'class': 'ptv-btn', text: 'Překvap mě', onclick: function () { surprise(state, how); } }),
      el('button', { 'class': 'ptv-btn', text: 'Zobrazení: ' + viewName(), onclick: function () { pickView(function () { keep(); openFilter(state, true); }); } }),
      old ? el('button', { 'class': 'ptv-btn', text: 'Od začátku', onclick: function () { session(store, null); again({}); } }) : null
    ]);
    view.classList.add('ptv-browse');
    [back, tools, about, line].forEach(function (n) { view.appendChild(n); });
    say('Načítám…');

    function say(text, retry) {
      view.classList.remove('ptv-shown');
      while (about.firstChild) about.removeChild(about.firstChild);
      about.appendChild(el('div', { 'class': 'ptv-hint', text: text }));
      if (retry) about.appendChild(el('button', { 'class': 'ptv-btn', text: 'Zkusit znovu', onclick: function () { say('Načítám…'); more(1); } }));
    }

    function show(c) {
      var film = c.__film, name = el('h1', { text: film.title });
      if (cards.indexOf(c) > cards.length - (look === 'rada' ? 8 : 22)) more(page + 1);
      if (shown === c) return;
      shown = c;
      view.classList.add('ptv-shown');
      while (about.firstChild) about.removeChild(about.firstChild);
      if (film.title.length > 34) name.className = 'ptv-long';
      [name, metaLine(film, film.year, 0), el('p', { 'class': 'ptv-about', text: shorten(film.text || 'Český popis v databázi chybí.', 300) })].forEach(function (n) { about.appendChild(n); });
      // Při rychlém listování se velké obrázky nenačítají.
      clearTimeout(timer);
      timer = setTimeout(function () { back.style.backgroundImage = film.back ? 'url("' + film.back + '")' : ''; }, 250);
    }

    function load(n) {
      if (how.s === MINE) return forMe(how, n);
      if (how.s !== RANDOM) return discover(genreOf(how.g), how, n);
      // Náhodné pořadí je dané číslem r, aby po návratu z filmu zůstalo stejné. 53 projde každou stránku právě jednou.
      var popular = { y: how.y, o: how.o };
      return discover(genreOf(how.g), popular, 1).then(function (first) {
        if (n > first.total) return { list: [], total: first.total };
        return discover(genreOf(how.g), popular, (seed + n * 53) % first.total + 1);
      }).then(function (found) {
        function mix(m) { return m.id * seed % 9973; }
        found.list.sort(function (a, b) { return mix(a) - mix(b) || a.id - b.id; });
        return found;
      });
    }

    function place(c) {
      c.__show = function () { show(c); };
      var open = c.onclick;
      // Na telefonu první klepnutí ukáže popis, druhé film otevře.
      c.onclick = function (e) {
        if (look === 'rada' && shown !== c) { e.preventDefault(); setFocus(c); return; }
        show(c);
        keep();
        open(e);
      };
      cards.push(c);
      line.appendChild(c);
    }

    function more(to) {
      if (busy || !left || to <= page) return;
      var asks = [], first = !cards.length;
      busy = true;
      for (var i = page + 1; i <= to; i++) asks.push(load(i));
      Promise.all(asks).then(function (parts) {
        return Promise.all(parts.map(function (part) { return filterCards(part.list, 'w185'); })).then(function (rows) {
          if (!alive(line)) return;
          var added = [];
          rows.forEach(function (row) {
            row.forEach(function (c) {
              if (cards.some(function (x) { return x.__id === c.__id; })) return;
              place(c);
              added.push(c);
            });
          });
          busy = false;
          page = to;
          left = page < parts[parts.length - 1].total;
          state.n = page;
          session(FILTER_KEY, JSON.stringify(state));
          if (!added.length && left && page < 5) { more(page + 1); return; }
          if (!cards.length) { say('Takové filmy databáze nemá. Zkuste jiný výběr.'); rest(tools.firstChild); return; }
          if (!first) return;
          begin();
        });
      }).catch(function (e) {
        busy = false;
        note('CHYBA listování: ' + e.message);
        if (!alive(line) || cards.length) return;
        say(e.message === '404' ? 'Tento výběr databáze filmů zatím nenabízí.' : 'Filmy se teď nepodařilo načíst.', true);
        rest($('button', about));
      });
    }

    // Zvýraznění přesune jen tehdy, když uživatel mezitím nikam nepřešel.
    function rest(node) { if (scope() === view && (!current || !document.contains(current) || !visible(current))) setFocus(node); }
    function begin() {
      var start = returned && cards.filter(function (c) { return c.__id === state.at; })[0] || cards[0];
      rest(start);
      if (!shown) show(start);
    }

    if (old) {
      page = old.n;
      left = old.left;
      old.films.forEach(function (f) { place(filmTile(f)); });
      begin();
    } else more(returned && state.n || 1);
  }

  function actorFilms(view, state, returned) {
    var who = state.p, all = null, count = el('div', { 'class': 'ptv-hint', text: ' ' });
    note('filtr: herec');
    var face = el('div', { 'class': 'ptv-actor' });
    if (who[2]) face.style.backgroundImage = 'url("' + FACE + who[2] + '")';
    var sorts = [['', 'Nejnovější'], ['z', 'Nejznámější']].map(function (s) {
      return el('button', { 'class': 'ptv-btn' + ((state.s || '') === s[0] ? ' ptv-on' : ''), text: s[1], onclick: function () {
        if ((state.s || '') !== s[0]) openFilter({ p: who, s: s[0], q: state.q, m: state.m });
      } });
    });
    view.appendChild(el('div', { 'class': 'ptv-actorhead' }, [face, el('div', {}, [el('h1', { text: who[1] }), count, el('div', {}, sorts)])]));

    function films() {
      if (all) return all;
      all = tmdb('person/' + who[0] + '/movie_credits').then(function (data) {
        var today = new Date().toISOString().slice(0, 10), used = {};
        var list = (data.cast || []).filter(function (m) {
          // Vynechá filmy, které ještě nevyšly, a dokumenty, kde vystupuje sám za sebe.
          if (used[m.id] || m.adult || !m.release_date || m.release_date > today || !/[a-z]/i.test(m.title || '') || /^(self|himself|herself)\b|archive footage/i.test(m.character || '')) return false;
          return used[m.id] = true;
        }).sort(function (a, b) {
          return state.s ? (b.vote_count || 0) - (a.vote_count || 0) : a.release_date < b.release_date ? 1 : a.release_date > b.release_date ? -1 : 0;
        });
        if (!kid() && list.length) count.textContent = 'Počet filmů: ' + list.length;
        return list;
      });
      all.catch(function () { all = null; });
      return all;
    }
    filterGrid(view, state, 'n', 'Další filmy', function (page) {
      return films().then(function (list) {
        return filterCards(list.slice((page - 1) * 21, page * 21)).then(function (cards) { return { cards: cards, more: list.length > page * 21 }; });
      });
    }, focusFilm(view, returned, state));
  }

  function personCard(m, state) {
    var c = card({ url: '#', title: m.name, img: m.profile_path ? FACE + m.profile_path : '' });
    c.classList.add('ptv-poster');
    c.setAttribute('data-film', 'h' + m.id);
    c.__id = m.id;
    if (!m.profile_path) $('.ptv-img', c).appendChild(el('b', { 'class': 'ptv-noface', text: m.name.charAt(0) }));
    c.onclick = function (e) { e.preventDefault(); openFilter({ p: [m.id, m.name, m.profile_path || ''], q: state.q, m: state.m }); };
    return c;
  }

  function filterMenu(view, state) {
    var people = el('div', {}), title = el('div', { 'class': 'ptv-h' }), back = state.last;
    var input = el('input', { id: 'ptv-actor', type: 'text', placeholder: 'Jméno herce nebo herečky', autocomplete: 'off', enterkeyhint: 'search' });
    input.value = state.q || '';
    input.__submit = function () { find(input.value); };
    var genres = genresFor().map(function (g) {
      return el('button', { 'class': 'ptv-btn', text: g[0], onclick: function () { openFilter({ g: g[0], q: state.q, m: state.m }); } });
    });
    [
      el('h1', { text: 'Filtr' }),
      el('div', { 'class': 'ptv-h', text: 'Podle žánru' }), el('div', { 'class': 'ptv-chips' }, genres),
      el('div', { 'class': 'ptv-h', text: 'Podle herce' }),
      el('div', { 'class': 'ptv-find' }, [input, micButton(find), el('button', { 'class': 'ptv-btn', text: 'Hledat', onclick: input.__submit })]),
      title, people
    ].forEach(function (n) { view.appendChild(n); });
    setFocus(genres.filter(function (b) { return b.textContent === back; })[0] || genres[0]);
    if (!back) view.scrollTop = 0;
    list();

    function find(text) {
      state.q = text.replace(/\s+/g, ' ').trim().slice(0, 100);
      state.m = 1;
      back = null;
      input.value = state.q;
      session(FILTER_KEY, JSON.stringify(state));
      setFocus(input);
      list(true);
    }

    function list(jump) {
      var start = current;
      while (people.firstChild) people.removeChild(people.firstChild);
      // Nová mřížka patří do nového obalu, aby se do ní nepletla předchozí odpověď.
      var box = el('div', {});
      people.appendChild(box);
      title.textContent = state.q ? 'Nalezení herci' : 'Oblíbení herci';
      filterGrid(box, state, 'm', 'Další herci', function (page) {
        if (state.q) return tmdb('search/person', { query: state.q, page: page }).then(function (data) {
          return { cards: actors(data.results || []).map(draw), more: data.total_pages > page && page < 20 };
        });
        // Oblíbených je hodně neznámých, zůstanou jen ti ze známějších filmů.
        return Promise.all([page * 3 - 2, page * 3 - 1, page * 3].map(function (n) { return tmdb('person/popular', { page: n }); })).then(function (parts) {
          var found = actors(parts.reduce(function (sum, d) { return sum.concat(d.results || []); }, [])).filter(function (m) { return m.profile_path; });
          var known = found.filter(function (m) { return (m.known_for || []).some(function (f) { return f.vote_count >= 1000; }); });
          return { cards: (known.length ? known : found).map(draw), more: page < 10 };
        });
      }, function (cards) {
        var match = back && cards.filter(function (c) { return hasFilm(c, back); })[0];
        if (current !== start && current && visible(current)) return;
        if (match) setFocus(match);
        else if (jump && cards[0]) setFocus(cards[0]);
      });
    }

    function draw(m) { return personCard(m, state); }
    function actors(all) {
      return all.filter(function (m) { return !m.adult && /[a-z]/i.test(m.name || '') && (!m.known_for_department || m.known_for_department === 'Acting'); });
    }
  }

  /* ---------- hledání, když celý název nic nenajde ---------- */

  // „(ne)zdary“ píšou lidé jako „nezdary“, dvojtečky a pomlčky nepíšou vůbec.
  function cleanName(text) {
    return text.replace(/\(([^()\s]+)\)(?=[^\s])/g, '$1').replace(/['’`]/g, '').replace(/[^0-9A-Za-z\u00c0-\u024f]+/g, ' ').trim();
  }

  function keyWords(text) {
    var info = parseName(cleanName(text)), words = (info.key || plain(cleanName(text))).split(' ').filter(Boolean);
    var strong = words.filter(function (w) { return w.length > 2 && !/^(the|and)$/.test(w) || /^\d+$/.test(w); });
    return strong.length ? strong : words;
  }

  // Snese překlep v jednom písmenu a jinou koncovku.
  function alikeWord(a, b) {
    if (a === b) return true;
    if (/\d/.test(a + b) || Math.min(a.length, b.length) < 4) return false;
    var same = 0, short = Math.min(a.length, b.length), long = Math.max(a.length, b.length);
    while (same < short && a[same] === b[same]) same++;
    if (long - short <= 3 && same >= Math.max(4, short - 2)) return true;
    if (short < 5 || long - short > 1) return false;
    return a.length === b.length ? a.slice(same + 1) === b.slice(same + 1) : a.length > b.length ? a.slice(same + 1) === b.slice(same) : a.slice(same) === b.slice(same + 1);
  }

  // Jaká část slov názvu je ve jménu souboru, 0 až 1. Jiný díl nebo jiný rok = 0, při loose na nich nezáleží.
  function likeness(file, name, year, loose) {
    var info = parseName(file), words = keyWords(name), key = info.key.split(' ');
    if (!loose && year && info.year && !info.season && Math.abs(year - info.year) > 1) return 0;
    var have = plain(cleanName(file)).split(' ').map(function (w, i) { return i && ROMAN[w] || w; }).concat(key);
    var numbers = words.filter(function (w) { return /^\d+$/.test(w); });
    if (!loose && numbers.some(function (w) { return have.indexOf(w) < 0; })) return 0;
    if (!loose && !numbers.length && !info.season && key.length > 1 && /^[2-9]$/.test(key[key.length - 1])) return 0;
    return words.filter(function (w) { return have.some(function (h) { return alikeWord(w, h); }); }).length / words.length;
  }

  // Části názvu kolem dvojtečky nebo pomlčky.
  function nameParts(text) {
    return text.split(/\s*[:–—]\s*|\s+-\s+/).map(cleanName).filter(function (p, i, all) { return all.length > 1 && p.length > 2; });
  }

  // Je soubor opravdu hledaný film? names = známé názvy, první je hledaný text.
  function isHit(file, names, year) {
    var info = parseName(file), sure = !!year && info.year && Math.abs(year - info.year) <= 1;
    if (year && info.year && !info.season && !sure) return false;
    if (wsFits(file, parseName(names[0]).title || names[0])) return true;
    return names.some(function (name) {
      var n = keyWords(name).length, part = likeness(file, name, year);
      if (sure && nameParts(name).some(function (p, i) { var k = parseName(p).key; return k === info.key || !i && year === info.year && info.key.indexOf(k + ' ') === 0; })) return true;
      // V souboru bývá jen začátek dlouhého názvu. Bez roku musí mít aspoň tři slova.
      if ((parseName(cleanName(name)).key + ' ').indexOf(info.key + ' ') === 0 && keyWords(info.key).length >= (sure ? 2 : 3)) return true;
      if (n < 2) return !!info.key && info.key === parseName(cleanName(name)).key;
      return part === 1 || n > 3 && part >= 0.75 || sure && part >= 0.6;
    });
  }

  // Začátek dlouhého názvu: polovina slov, aspoň dvě.
  function nameStart(text) {
    var words = cleanName(text).split(' ');
    while (words.length > 2 && words.filter(function (w) { return w.length > 2; }).length > Math.max(2, Math.ceil(keyWords(text).length / 2))) words.pop();
    while (words.length > 1 && words[words.length - 1].length < 3) words.pop();
    return words.join(' ');
  }

  // Co ještě zkusit napsat do hledání, od nejpřesnějšího.
  function otherNames(names) {
    var list = names.map(cleanName);
    names.forEach(function (n) { list = list.concat(nameParts(n).filter(function (p) { return p.indexOf(' ') > 0 || p.length > 5; })); });
    list = list.concat(names.map(nameStart));
    names.forEach(function (n) {
      var words = cleanName(n).split(' ').filter(function (w) { return w.length > 2; });
      var longest = words.slice().sort(function (a, b) { return b.length - a.length; }).slice(0, 2);
      if (words.length > 2) list.push(words.filter(function (w) { return longest.indexOf(w) >= 0; }).join(' '));
    });
    return list.filter(function (x, i) { return x && list.indexOf(x) === i; }).slice(0, 7);
  }

  function savedRescue(query) {
    try { var r = JSON.parse(session(RESCUE_KEY)); return r && r.q === query ? r : null; } catch (e) { return null; }
  }

  // Když mezi nálezy hledaný film není, zkusí původní název, části názvu a hlavní slova.
  function rescue(query, files) {
    var want = null, year = 0, names = [query], similar = [], hits = [];
    try { want = JSON.parse(session(WANT_KEY)); } catch (e) { /* nic nečeká */ }
    if (!want || want.q !== query) want = null;
    if (want && want.id) year = want.year || 0;
    if (want && want.orig) names.push(want.orig);
    if (want && want.u || savedRescue(query) || files.some(function (f) { return isHit(f.t, names, year); })) return Promise.resolve();
    session(RESCUE_KEY, null);
    note('celý název nic nenašel, zkouším podobné');

    function sort(list) {
      list.forEach(function (f) {
        if (isHit(f.t, names, year)) hits.push(f);
        else if (names.some(function (n) { return likeness(f.t, n, year, true) >= 0.5; })) similar.push(f);
      });
    }
    // Napsaný název si nechá doplnit z databáze filmů, ta překlepy a neúplné názvy snese.
    var ask = names.length > 1 || want && want.id || !hasTmdb() || parseName(query).season ? Promise.resolve() : tmdb('search/movie', { query: cleanName(query) }).then(function (data) {
      var film = (data.results || [])[0];
      if (film) [film.title, film.original_title].forEach(function (n) { if (n && /[a-z]/i.test(n) && names.indexOf(n) < 0) names.push(n); });
    }).catch(function () { /* bez databáze zbývá napsaný název */ });
    var work = ask.then(function () {
      var tries = otherNames(names), found = '';
      function webshare(i) {
        if (wsState() !== 'vip' || place() === 'pt' || i >= tries.length) return Promise.resolve();
        return wsFind(tries[i]).then(function (list) {
          sort(list);
          if (hits.length) { found = tries[i]; return null; }
          return webshare(i + 1);
        });
      }
      // Přehraj.to při mnoha dotazech za sebou odmítá odpovídat, proto nejvýš dva.
      function site(list) {
        if (skipSite() || !list.length) return Promise.resolve();
        return fetch('/hledej/' + encodeURIComponent(list[0]), { credentials: 'same-origin' }).then(function (r) {
          if (!r.ok) throw new Error(r.status);
          return r.text();
        }).then(function (html) {
          var before = hits.length;
          sort(readItems(new DOMParser().parseFromString(html, 'text/html')));
          return hits.length > before ? null : site(list.slice(1));
        }).catch(function (e) { note('CHYBA dalšího hledání: ' + e.message); });
      }
      return webshare(0).then(function () {
        // Nejdřív začátek názvu, potom původní název.
        var rest = [nameStart(query), names[1] ? cleanName(names[1]) : '', cleanName(query)].concat(tries).filter(function (t, i, all) { return t && plain(t) !== plain(query) && all.indexOf(t) === i; });
        return site(found && plain(found) !== plain(query) ? [found] : rest.slice(0, 2));
      });
    });
    var late = new Promise(function (done) { setTimeout(done, 15000); });
    return Promise.race([work, late]).then(function () {
      var used = {}, list = (hits.length ? hits : similar).filter(function (f) { if (used[f.u]) return false; return used[f.u] = true; }).slice(0, 60);
      note('podobné názvy: ' + (hits.length ? 'nalezeno souborů ' : 'jen přibližné soubory ') + list.length);
      session(RESCUE_KEY, JSON.stringify({ q: query, names: names, items: list }));
    });
  }

  /* ---------- seznamy webu ---------- */

  function groupCard(g) {
    var f = g.files[0];
    var c = filmCard({ title: g.name + (g.season ? ' S' + two(g.season) + 'E' + two(g.episode) : ''), year: g.year, t: f.t, u: f.u, i: f.i, d: f.d, s: f.s, h: f.h, l: f.l, src: sourceOf(g.files) });
    addPoster(c, g);
    return c;
  }

  function addPoster(c, film) {
    if (hasTmdb()) findInfo(film).then(function (info) { if (info && info.poster) $('.ptv-img', c).style.backgroundImage = 'url("' + (info.back || info.poster) + '")'; });
  }

  // Jeden titul = jedna karta. Série se otevře na výběr dílu.
  function familyCard(f) {
    if (f.count === 1) return groupCard(f.parts[0]);
    var c = card({ url: '#', title: f.title, img: f.cover.i, right: partsLabel(f), src: sourceOf(f.parts.reduce(function (all, p) { return all.concat(p.files); }, [])) });
    c.setAttribute('data-film', f.parts.map(function (p) { return p.files.map(function (x) { return x.u; }).join('\n'); }).join('\n'));
    c.onclick = function (e) { e.preventDefault(); openFamily(f, c); };
    addPoster(c, f.parts[0]);
    return c;
  }

  function openFamily(f, from) {
    var cards = f.parts.map(groupCard), series = f.parts.filter(function (p) { return p.season && p.key; });
    var blocks = [];
    if (series.length) {
      // Díly seriálu se rozdělí podle sérií, filmy zůstanou nahoře.
      var seasons = f.parts.map(function (p) { return p.season; }).filter(function (s, i, all) { return all.indexOf(s) === i; });
      seasons.forEach(function (s) {
        if (s) blocks.push(el('div', { 'class': 'ptv-h', text: s + '. série' }));
        blocks.push(el('div', { 'class': 'ptv-grid' }, cards.filter(function (c, i) { return f.parts[i].season === s; })));
      });
      blocks.push(el('div', { 'class': 'ptv-foot' }, [el('button', { 'class': 'ptv-btn', text: 'Všechny série a díly', onclick: function () {
        openFilm({ title: showTitle(series.filter(function (p) { return p.key === series[0].key; })) });
        session('ptv-last', series[0].files[0].u);
      } })]));
    } else blocks.push(el('div', { 'class': 'ptv-grid' }, cards));
    var view = el('div', { id: 'ptv-family' }, [
      el('h1', { text: f.title }),
      el('div', { 'class': 'ptv-hint', text: partsLabel(f) + '. Tlačítko Zpět vás vrátí na seznam.' })
    ].concat(blocks));
    view.__from = from;
    $('#ptv-app').appendChild(view);
    setFocus(cards[0]);
    view.scrollTop = 0;
  }

  function closeFamily() {
    var view = $('#ptv-family');
    if (!view) return false;
    view.parentNode.removeChild(view);
    setFocus(view.__from);
    return true;
  }

  // Celý seznam právě sledovaných, další stránky webu se přidávají do stejných titulů.
  function buildFamilies(body) {
    var items = readItems(document), next = nextPage(document), busy = false;
    var grid = el('div', { 'class': 'ptv-grid' });
    body.appendChild(grid);
    draw();

    function draw(focusNew) {
      var known = $all('[data-film]', grid).map(function (c) { return c.getAttribute('data-film').split('\n')[0]; });
      var all = groupFamilies(items), cards = all.map(familyCard);
      grid.textContent = '';
      cards.forEach(function (c) { grid.appendChild(c); });
      if (!cards.length) body.appendChild(el('div', { 'class': 'ptv-hint', text: 'Zatím tu nic není.' }));
      var more = next ? el('button', { 'class': 'ptv-card ptv-more', text: 'Zobrazit další', onclick: function () { loadNext(more); } }) : null;
      if (more) grid.appendChild(more);
      if (focusNew) {
        setFocus(cards.filter(function (c) {
          var files = c.getAttribute('data-film').split('\n');
          return !known.some(function (u) { return files.indexOf(u) >= 0; });
        })[0] || more || cards[cards.length - 1]);
      }
    }

    function loadNext(more) {
      if (busy) return;
      busy = true;
      more.textContent = 'Načítám…';
      fetch(next, { credentials: 'same-origin' }).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.text();
      }).then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var added = readItems(doc).filter(function (f) { return !items.some(function (x) { return x.u === f.u; }); });
        note('další stránka: ' + added.length + ' filmů');
        busy = false;
        items = items.concat(added);
        next = added.length ? nextPage(doc) : null;
        draw(true);
      }).catch(function (e) {
        note('CHYBA načtení další stránky: ' + e.message);
        busy = false;
        more.textContent = 'Nepodařilo se načíst, zkusit znovu';
      });
    }
  }

  function buildGrid(body) {
    var grid = el('div', { 'class': 'ptv-grid' });
    var cards = readCards(document);
    cards.forEach(function (c) { grid.appendChild(c); });
    if (!cards.length) body.appendChild(el('div', { 'class': 'ptv-hint', text: LISTS[location.pathname] ? 'Zatím tu nic není.' : 'Nic se nenašlo. Zkuste jiný název.' }));

    function addMore(url) {
      if (!url) return;
      var busy = false;
      var more = el('button', { 'class': 'ptv-card ptv-more', text: 'Zobrazit další' });
      more.onclick = function () {
        if (busy) return;
        busy = true;
        more.textContent = 'Načítám…';
        fetch(url, { credentials: 'same-origin' }).then(function (r) {
          if (!r.ok) throw new Error(r.status);
          return r.text();
        }).then(function (html) {
          var doc = new DOMParser().parseFromString(html, 'text/html');
          var added = readCards(doc);
          note('další stránka: ' + added.length + ' filmů');
          if (!added.length) {
            busy = false;
            more.textContent = loginLink() ? 'Další výsledky ukáže web až po přihlášení' : 'Další výsledky už nejsou';
            return;
          }
          grid.removeChild(more);
          added.forEach(function (c) { grid.appendChild(c); });
          // Po návratu z filmu se otevře stránka, na které jsme skončili.
          history.replaceState(null, '', url);
          addMore(nextPage(doc));
          if (added[0]) setFocus(added[0]);
        }).catch(function (e) {
          note('CHYBA načtení další stránky: ' + e.message);
          busy = false;
          more.textContent = 'Nepodařilo se načíst, zkusit znovu';
        });
      };
      grid.appendChild(more);
    }
    addMore(nextPage(document));
    body.appendChild(grid);
  }

  function addLine(body, title, cards) {
    body.appendChild(el('div', { 'class': 'ptv-h', text: title }));
    body.appendChild(el('div', { 'class': 'ptv-line' }, cards));
  }

  function hasFilm(c, url) { return (c.getAttribute('data-film') || '').split('\n').indexOf(url) >= 0; }

  // Po návratu z filmu znovu označí poslední vybraný, pokud uživatel mezitím nikam nepřešel.
  function restoreFocus(cards) {
    var body = $('#ptv-body'), last = session('ptv-last');
    if (!last || !cards[0] || !document.contains(cards[0]) || current !== body.__firstFocus) return;
    var match = cards.filter(function (c) { return hasFilm(c, last); })[0];
    if (match) { setFocus(match); body.__firstFocus = null; }
  }

  // Seznam z webu: stejné filmy spojí a ukáže je v jedné řadě.
  function addSection(body, url) {
    var box = el('div', {}, [el('div', { 'class': 'ptv-h', text: LISTS[url] }), el('div', { 'class': 'ptv-hint', text: 'Načítám…' })]);
    body.appendChild(box);
    return fetch(url, { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.text();
    }).then(function (html) {
      var files = readItems(new DOMParser().parseFromString(html, 'text/html'));
      note(LISTS[url] + ': ' + files.length + ' filmů');
      if (!files.length) { box.lastChild.textContent = 'Zatím tu nic není.'; return; }
      var cards = url === WATCHING ? groupFamilies(files).map(familyCard) : oncePerShow(groupItems(files)).slice(0, 14).map(groupCard);
      cards.push(el('a', { 'class': 'ptv-card ptv-more', href: url, text: 'Zobrazit vše' }));
      box.removeChild(box.lastChild);
      box.appendChild(el('div', { 'class': 'ptv-line' }, cards));
      restoreFocus(cards);
    }).catch(function (e) {
      note('CHYBA načtení, ' + LISTS[url] + ': ' + e.message);
      box.lastChild.textContent = 'Nepodařilo se načíst.';
    });
  }

  function hero(film, buttons, root) {
    setBackground(film.back || '', root);
    return el('div', { 'class': 'ptv-hero' }, [
      el('h1', { text: film.title }), metaLine(film, film.year, 0),
      el('p', { 'class': 'ptv-about', text: shorten(film.text || '', 240) }), el('div', {}, buttons)
    ]);
  }

  function buildHome(body) {
    if (kid()) { buildKidHome(body); return; }
    var watched = load(HISTORY_KEY), searches = load(SEARCH_KEY);
    var top = el('div', {}), lines = el('div', {}), rest = el('div', {});
    var tips = el('div', {}), going = el('div', {});
    [top, going, tips, lines, rest].forEach(function (n) { if (n) body.appendChild(n); });

    if (watched.length) {
      watchedLine(going, watched, 'Pokračovat ve sledování');
    }

    function welcome() {
      setBackground('');
      top.appendChild(el('div', { 'class': 'ptv-hero', style: 'min-height:0;padding-bottom:1.4vw' }, [
        el('h1', { text: watched.length ? 'Vítejte zpátky' : 'Co si dnes pustíte?' }),
        el('p', { 'class': 'ptv-about', text: 'Napište nebo řekněte název filmu. Plakáty, hodnocení a tipy na filmy se ukážou, až připojíte databázi TMDB.' }),
        el('button', { 'class': 'ptv-btn', text: 'Připojit plakáty', onclick: openKeySetup })
      ]));
    }

    if (hasTmdb()) {
      tmdb('trending/movie/week').then(function (data) {
        if (!alive(top)) return null;
        var films = data.results.map(tmdbItem).filter(function (f) { return f.poster; });
        var main = films.filter(function (f) { return f.back && f.text; })[0];
        if (main) {
          var play = el('button', { 'class': 'ptv-btn', text: 'Najít film', onclick: function () { openFilm(main); } });
          var focusHero = !watched.length && current === body.__firstFocus && !session('ptv-last');
          top.appendChild(hero(main, [play], top.closest('#ptv-app')));
          if (focusHero) setFocus(play);
          if (focusHero || current === body.__firstFocus) body.scrollTop = 0;
        }
        var cards = films.slice(0, 18).map(filmCard);
        addLine(rest, 'Oblíbené filmy tento týden', cards);
        restoreFocus(cards);
        return tmdb('movie/top_rated').then(function (best) {
          cards = best.results.map(tmdbItem).filter(function (f) { return f.poster; }).slice(0, 18).map(filmCard);
          addLine(rest, 'Nejlépe hodnocené filmy', cards);
          restoreFocus(cards);
        });
      }).catch(function (e) {
        note('CHYBA databáze filmů: ' + e.message);
        if (!hasTmdb()) { if (document.contains(top) && !top.firstChild) welcome(); return; }
        if (e.message === '401') { store(TMDB_KEY, []); rest.appendChild(el('div', { 'class': 'ptv-hint', text: 'Klíč k databázi filmů přestal platit, zadejte ho prosím znovu.' })); }
      });
    } else welcome();

    if (searches.length) {
      addLine(lines, 'Poslední hledání', searches.map(function (q) {
        return el('button', { 'class': 'ptv-btn', text: q, onclick: function () { search(q); } });
      }));
    }
    if (profiles().length > 1 && seenBefore().length) watchedLine(lines, seenBefore(), 'Historie přehrávání');
    tipsLine(tips);
    if (noSite()) {
      note('hledá se jen na Webshare');
    } else if (signedIn()) {
      addSection(lines, '/nejsledovanejsi-online-videa');
      // Historie na webu je společná pro celý účet, s více profily má každý svou.
      if (profiles().length < 2) addSection(lines, '/profil/prehrana-videa');
    } else {
      lines.appendChild(el('div', { 'class': 'ptv-hint', text: 'Účty s filmy připojí správce v mobilu. Jejich stav najdete nahoře pod svým obrázkem.' }));
    }
  }

  /* ---------- správa v mobilu ---------- */

  // Se správou se vyměňují profily, počty přehrání, stav účtů a záznam. Názvy filmů, hledání, hesla ani PIN zařízení neopustí.
  function paired() { return !!load(PAIR_KEY)[0]; }
  function askServer(action, data) {
    return fetch(MANAGER + '/tv/' + action, {
      method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (load(PAIR_KEY)[0] || '') }, body: JSON.stringify(data)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (answer) {
        if (r.ok) return answer;
        var e = new Error(answer.chyba || 'Správa teď neodpovídá, zkuste to za chvíli.');
        e.code = r.status;
        throw e;
      });
    });
  }

  function monthly() {
    var months = {}, now = new Date(), from = new Date(now.getFullYear(), now.getMonth() - 5, 1).getTime();
    load(STATS_KEY).forEach(function (x) {
      if (x[2] < from) return;
      var d = new Date(x[2]), id = d.getFullYear() + '-' + two(d.getMonth() + 1), m = months[id] || (months[id] = { id: id, w: 0, p: 0, chybi: 0, jazyk: 0 });
      m[x[1]]++;
      if (x[3] === 'chybi' || x[3] === 'jazyk') m[x[3]]++;
    });
    return Object.keys(months).map(function (id) { return months[id]; });
  }

  var syncing = null, syncTimer = 0;
  function syncSoon(wait) {
    if (!paired()) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(sync, wait || 1500);
  }

  function sync() {
    if (!paired() || syncing) return syncing || Promise.resolve(false);
    if (mode === 'player') { syncSoon(60000); return Promise.resolve(false); }
    var sent = profiles(), gone = load(REMOVED_KEY), off = [load(OFF_KEY)[0] ? 1 : 0, load(OFF_TIME)[0] || 0], token = load(PAIR_KEY)[0];
    syncing = boxKey().then(function (key) { return askServer('sladit', {
      profily: sent.concat(gone.map(function (g) { return { id: g[0], d: 1, m: g[1] }; })),
      vypnuto: { on: !!off[0], m: off[1] },
      fejky: load(FAKE_KEY).map(function (x) { return { h: x.h, k: x.k, m: x.m, d: x.d }; }),
      stav: { verze: VERSION, webshare: wsState(), prehrajto: signedIn(), mesice: monthly(), klic: key, chyby: load(WRONG_KEY) },
      zaznam: load(LOG_COPY).join('\n')
    }); }).then(function (answer) {
      syncing = null;
      if (load(PAIR_KEY)[0] !== token) return false;
      store(PAIR_KEY, [token, answer.rodina, Date.now(), answer.pozastaveno ? 1 : 0]);
      mergeFakes(answer.fejky);
      if (answer.spravce) store(BOSS_KEY, [answer.spravce.id, answer.spravce.smi]);
      takeOver(answer, sent, gone, off);
      openMail(answer.zpravy);
      return true;
    }).catch(function (e) {
      syncing = null;
      note('CHYBA správy: ' + (e.code || 'bez spojení'));
      if (e.code === 401 && load(PAIR_KEY)[0] === token) { store(PAIR_KEY, []); note('rodina odhlášena správcem'); lockOut(); }
      return false;
    });
    return syncing;
  }

  // Slovo serveru platí, jen co se mezitím změnilo tady, počká na příští spojení.
  function takeOver(answer, sent, gone, off) {
    var before = JSON.stringify(profiles()), limit = kid(), me = profile().id, oldPin = profile().pin || '', chosen = session(PROFILE_KEY), wasOff = noSite();
    var stamp = {}, dead = {}, list = [];
    sent.forEach(function (p) { stamp[p.id] = p.m || 0; });
    load(REMOVED_KEY).forEach(function (g) { dead[g[0]] = true; });
    var mine = profiles().filter(function (p) { return stamp[p.id] === undefined || (p.m || 0) !== stamp[p.id]; });
    answer.profily.forEach(function (p) {
      if (p.d) PERSONAL.forEach(function (k) { try { localStorage.removeItem(own(k, p.id)); } catch (e) { /* nedostupné úložiště */ } });
      else if (!dead[p.id]) list.push(mine.filter(function (x) { return x.id === p.id; })[0] || p);
    });
    mine.forEach(function (p) { if (!list.some(function (x) { return x.id === p.id; })) list.push(p); });
    store(REMOVED_KEY, load(REMOVED_KEY).filter(function (g) { return !gone.some(function (x) { return x[0] === g[0]; }); }));
    if (list.length) store(PROFILES_KEY, list);
    if ((load(OFF_TIME)[0] || 0) === off[1]) {
      store(OFF_KEY, answer.vypnuto.on ? [1] : []);
      store(OFF_TIME, [answer.vypnuto.m]);
    }
    var newPin = (list.filter(function (p) { return p.id === me; })[0] || {}).pin || '', locked = newPin && newPin !== oldPin && (chosen || $('#ptv-app'));
    if (locked) note('otevřený profil dostal PIN');
    if (locked || !list.some(function (p) { return p.id === me; })) {
      // Profil, který zrovna běží, správce smazal nebo mu dal nový PIN.
      session(PROFILE_KEY, null);
      if (mode === 'app' && !load(PAIR_KEY)[3]) { var app = $('#ptv-app'); if (app) app.parentNode.removeChild(app); if (mustChoose()) openWho(); else { closeWho(); route(); } }
    } else if (!chosen && (list.length > 1 || list[0].pin) && $('#ptv-app')) session(PROFILE_KEY, me);
    if (wasOff !== noSite()) { [SERIES_KEY, GROUP_KEY, WANT_KEY].forEach(function (k) { session(k, null); }); store(TIPS_KEY, []); }
    if (before !== JSON.stringify(profiles())) note('profily převzaty ze správy');
    fetchPhotos();
    if ($('#ptv-who') && $('#ptv-who').__accounts === 'n' && !isBoss()) openMe();
    if ((limit !== kid() || wasOff !== noSite()) && mode === 'app' && $('#ptv-app') && !$('#ptv-who') && !$('#ptv-menu')) visit('/');
    showPaused();
  }

  // Po odhlášení rodiny aplikace znovu chce jméno a heslo. Rozehraný film nechá doběhnout.
  function lockOut() {
    if (mode === 'player') { setTimeout(function () { if (mustLogin()) lockOut(); }, 60000); return; }
    if ($('#ptv-menu')) closeMenu();
    openLogin();
  }

  // Pozastavený přístup. Bez spojení platí poslední známý stav.
  function showPaused() {
    var view = $('#ptv-who'), paused = !!load(PAIR_KEY)[3];
    if (!paused) {
      if (view && view.__paused) { closeWho(); if ($('#ptv-app')) ensureFocus(); else if (mustChoose()) openWho(); else route(); }
      return false;
    }
    if (mode === 'player' || view && view.__paused) return true;
    view = whoScreen('Přístup je pozastavený', [
      el('div', { 'class': 'ptv-hint', text: 'Pozastavil ho správce rodiny ' + load(PAIR_KEY)[1] + '. Ozvěte se mu prosím.' }),
      el('div', { 'class': 'ptv-tools' }, [
        el('button', { 'class': 'ptv-btn', text: 'Zkusit znovu', onclick: sync }),
        el('button', { 'class': 'ptv-btn', text: 'Ukončit', onclick: askExit })
      ])
    ], askExit);
    view.__paused = true;
    return true;
  }

  function openManager(result) {
    var pair = load(PAIR_KEY);
    if (!pair[0]) { openLogin(openSettings); return; }
    if (typeof result !== 'string') result = '';
    whoScreen('Přihlášení rodiny', [
      el('div', { 'class': 'ptv-hint ptv-yes', text: '✓ Přihlášeno: ' + pair[1] }),
      el('div', { 'class': 'ptv-hint', text: (result ? result + ' ' : '') + (pair[2] ? 'Naposledy spojeno ' + new Date(pair[2]).toLocaleString('cs') + '.' : 'Zatím se nespojilo.') }),
      el('div', { 'class': 'ptv-tools' }, [
        el('button', { 'class': 'ptv-btn', text: 'Zpět', onclick: openSettings }),
        el('button', { 'class': 'ptv-btn', text: 'Spojit teď', onclick: function () { sync().then(function (ok) { if ($('#ptv-who') && paired() && !load(PAIR_KEY)[3]) openManager(ok ? 'Spojení je v pořádku.' : 'Spojení se teď nepovedlo.'); }); } }),
        el('button', { 'class': 'ptv-btn', text: 'Odhlásit rodinu', onclick: unpair })
      ])
    ], openSettings);
  }

  function unpair() {
    openMenu([['', [['Zůstat přihlášeni', function () {}], ['Odhlásit', function () {
      askServer('odpojit', {}).catch(function (e) { note('CHYBA odpojení: ' + (e.code || 'bez spojení')); });
      store(PAIR_KEY, []);
      note('rodina odhlášena');
      lockOut();
    }]]]]);
    var menu = $('#ptv-menu');
    menu.insertBefore(el('div', { 'class': 'ptv-say', text: 'Aplikace pak bude znovu chtít jméno a heslo od správce. Historie v zařízení zůstane.' }), menu.firstChild);
  }

  /* ---------- přihlášení rodiny ---------- */

  // Nová aplikace se nejdřív zeptá na jméno a heslo od správce. Kdo ji používal už dřív, může pokračovat bez něj.
  function mustLogin() {
    var must = load(MUST_KEY);
    if (!must.length) {
      must = [paired() || !(load(HISTORY_KEY).length || load(PROFILES_KEY).length || load(SEARCH_KEY).length || load(STATS_KEY).length || wsState() || signedIn()) ? 1 : 0];
      store(MUST_KEY, must);
    }
    return !!must[0] && !paired();
  }

  function openLogin(back) {
    var busy = false, must = !back;
    function field(hint) { return el('input', { 'class': 'ptv-field', type: 'text', maxlength: '40', placeholder: hint, autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false' }); }
    var name = field('Jméno rodiny'), secret = field('Heslo od správce');
    var say = el('div', { 'class': 'ptv-hint', text: 'Jméno a heslo vám dá správce aplikace. Zadávají se jen jednou.' });
    var send = el('button', { 'class': 'ptv-btn', text: 'Přihlásit rodinu', onclick: submit });
    whoScreen(must ? 'Vítejte v přehraj-to' : 'Přihlášení rodiny', [
      say, name, secret,
      el('div', { 'class': 'ptv-tools' }, [send, el('button', { 'class': 'ptv-btn', text: must ? 'Ukončit' : 'Zpět', onclick: back || askExit })])
    ], back || askExit).__login = true;
    name.__down = secret; secret.__down = send;
    name.__submit = function () { setFocus(secret); secret.focus(); };
    secret.__submit = submit;
    setFocus(name);

    function submit() {
      if (busy) return;
      if (!name.value.trim() || !secret.value.trim()) { say.textContent = 'Vyplňte jméno i heslo.'; setFocus(name.value.trim() ? secret : name); return; }
      busy = true;
      say.textContent = 'Přihlašuji…';
      askServer('prihlasit', { jmeno: name.value, heslo: secret.value, nazev: 'Televize Samsung' }).then(function (answer) {
        if (load(FAMILY_KEY)[0] && load(FAMILY_KEY)[0] !== answer.id) forgetFamily();
        store(FAMILY_KEY, [answer.id]);
        store(PAIR_KEY, [answer.klic, answer.rodina, 0, 0]);
        store(MUST_KEY, [1]);
        note('rodina přihlášena');
        return sync().then(function () {
          if (load(PAIR_KEY)[3]) return;
          loginDone(answer.rodina, function () {
            closeWho();
            // Nová rodina si poprvé pojmenuje svého správce, další profily přidá správce v mobilu.
            if (must && mustChoose()) { session(PROFILE_KEY, null); openWho(); }
            else if (profiles().length < 2 && profiles()[0].name === 'Já') editProfile(profiles()[0], function () { closeWho(); if ($('#ptv-app')) visit('/'); else route(); }, null, true);
            else if ($('#ptv-app')) openMe(); else route();
          });
        });
      }).catch(function (e) {
        busy = false;
        note('CHYBA přihlášení rodiny: ' + (e.code || 'bez spojení'));
        say.textContent = e.code ? e.message : 'Přihlášení teď neodpovídá. Zkontrolujte internet a zkuste to za chvíli.';
        if (document.contains(secret)) setFocus(secret);
      });
    }
  }

  function loginDone(family, next) {
    whoScreen('Přihlášení potvrzeno', [
      el('div', { 'class': 'ptv-hint ptv-yes', text: '✓ Rodina ' + family + ' je přihlášená.' }),
      el('div', { 'class': 'ptv-tools' }, [el('button', { 'class': 'ptv-btn', text: 'Pokračovat', onclick: next })])
    ], next);
  }

  // Jiná rodina nesmí vidět historii té předchozí.
  function forgetFamily() {
    profiles().forEach(function (p) { PERSONAL.forEach(function (k) { try { localStorage.removeItem(own(k, p.id)); } catch (e) { /* nedostupné úložiště */ } }); });
    [PROFILES_KEY, PHOTOS_KEY, REMOVED_KEY, STATS_KEY, FAKE_KEY, PIN_KEY, OFF_KEY, OFF_TIME, BOSS_KEY].forEach(function (k) { store(k, []); });
    session(PROFILE_KEY, null);
  }

  /* ---------- účty připojené z mobilu ---------- */

  function toHex(bytes) { return Array.prototype.map.call(new Uint8Array(bytes), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function fromHex(text) { return new Uint8Array((text.match(/../g) || []).map(function (x) { return parseInt(x, 16); })); }
  var CURVE = { name: 'ECDH', namedCurve: 'P-256' };

  // Veřejným klíčem telefon zprávu zašifruje, soukromý zůstává jen v tomto zařízení.
  function boxKey() {
    var saved = load(BOX_KEY);
    if (saved[0]) return Promise.resolve(saved[0]);
    return crypto.subtle.generateKey(CURVE, true, ['deriveKey']).then(function (pair) {
      return Promise.all([crypto.subtle.exportKey('raw', pair.publicKey), crypto.subtle.exportKey('jwk', pair.privateKey)]);
    }).then(function (keys) {
      store(BOX_KEY, [toHex(keys[0]), keys[1]]);
      return load(BOX_KEY)[0] || '';
    }).catch(function (e) { note('CHYBA klíče zařízení: ' + e.message); return ''; });
  }
  function unseal(text) {
    return Promise.all([
      crypto.subtle.importKey('jwk', load(BOX_KEY)[1], CURVE, false, ['deriveKey']),
      crypto.subtle.importKey('raw', fromHex(text.slice(0, 130)), CURVE, false, [])
    ]).then(function (keys) {
      return crypto.subtle.deriveKey({ name: 'ECDH', 'public': keys[1] }, keys[0], { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    }).then(function (key) {
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromHex(text.slice(130, 154)) }, key, fromHex(text.slice(154)));
    }).then(function (plain) { return JSON.parse(decodeURIComponent(toHex(plain).replace(/../g, '%$&'))); });
  }

  function accountResult(service, ok) {
    var here = accountAnswer;
    if (ok || !here) store(WRONG_KEY, load(WRONG_KEY).filter(function (s) { return s !== service; }).concat(ok ? [] : [service]));
    note((service === 'webshare' ? 'Webshare' : 'Přehraj.to') + (here ? '' : ' ze správy') + ': ' + (ok ? 'připojeno' : 'přihlášení se nepovedlo'));
    syncSoon();
    if (here) here(ok);
  }

  function openMail(list) {
    (list || []).forEach(function (text) {
      unseal(text).then(function (m) {
        if (m.k === 'webshare') wsRemote(m.u, m.h);
        else if (m.k === 'prehrajto') siteRemote(m.u, m.h, m.v === 1);
      }).catch(function (e) { note('CHYBA zprávy ze správy: ' + (e.name || e.message)); });
    });
  }

  function wsRemote(who, password) {
    wsEnter(who, password).then(function () { accountResult('webshare', true); wsChanged(); })
      .catch(function (e) { note('CHYBA přihlášení k Webshare: ' + e.message); accountResult('webshare', false); });
  }

  // Odešle obyčejný přihlašovací formulář webu, stejně jako když ho divák vyplní sám.
  function siteLogout() {
    return fetch('/odhlasit-se', { credentials: 'same-origin' }).then(function () { return fetch('/', { credentials: 'same-origin' }); }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.text();
    }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, 'text/html');
      if (doc.querySelector('a[href="/profil"]')) throw new Error('web účet neodhlásil');
      return doc;
    });
  }
  // swap = vyměnit účet, který už je přihlášený
  function siteRemote(who, password, swap, page) {
    var form = $('form[action*="login-loginForm"]', page || document);
    if (!page && signedIn()) {
      if (!swap) { accountResult('prehrajto', true); return; }
      siteLogout().then(function (doc) { note('Přehraj.to: dosavadní účet odhlášen'); siteRemote(who, password, true, doc); })
        .catch(function (e) { note('CHYBA výměny účtu Přehraj.to: ' + e.message); accountResult('prehrajto', false); });
      return;
    }
    if (!form) { accountResult('prehrajto', false); return; }
    var data = new FormData(form);
    data.set('email', who);
    data.set('password', password);
    data.set('remember_login', 'on');
    data.set('login', 'Přihlásit se');
    fetch(form.getAttribute('action'), { method: 'POST', credentials: 'same-origin', body: data }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return fetch('/', { credentials: 'same-origin' });
    }).then(function (r) { return r.text(); }).then(function (html) {
      var ok = !!new DOMParser().parseFromString(html, 'text/html').querySelector('a[href="/profil"]');
      accountResult('prehrajto', ok);
      if (ok || page) reloadWhenIdle();
    }).catch(function (e) { note('CHYBA přihlášení k Přehraj.to: ' + e.message); accountResult('prehrajto', false); });
  }
  // Přihlášení se projeví po novém načtení. Film ani rozepsaný text to nepřeruší.
  function reloadWhenIdle() {
    if (mode === 'app' && !$('#ptv-who') && !$('#ptv-menu') && !isTextInput(document.activeElement)) { showCover(); location.reload(); }
    else setTimeout(reloadWhenIdle, 5000);
  }

  /* ---------- účty ---------- */

  // Odkaz na přihlášení zůstává ve stránce skrytý i po přihlášení,
  // proto se nejdřív ptáme, jestli web nabízí účet.
  function signedIn() { return !!$('a[href="/profil"]'); }
  function loginLink() { return signedIn() ? null : $('a[data-dialog-open="login"]'); }

  // Televize aplikacím nedává volný přepis řeči, proto se diktuje do telefonu (viz service.js).
  var speaking = 0;

  function micButton(done) {
    var b = el('button', { 'class': 'ptv-btn ptv-mic', 'aria-label': 'Mluvit', title: 'Mluvit', onclick: function () { openVoice(done); } });
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="2" width="7" height="12" rx="3.5" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    return b;
  }

  function openVoice(done) {
    openPhone(' , klepněte na mikrofon na klávesnici a řekněte, co hledáte.', function (data) {
      if (!data.text) return false;
      note('hledání z telefonu přijato');
      closeMenu();
      done(data.text);
      return true;
    });
  }

  function openKeySetup() {
    var checking = false;
    openPhone(' a dole na stránce vložte klíč z databáze TMDB. Návod je tam taky.', function (data, info) {
      if (!data.key || checking) return checking;
      checking = true;
      info.textContent = 'Ověřuji klíč…';
      tmdb('configuration', null, data.key).then(function () {
        store(TMDB_KEY, [data.key]);
        store(INFO_KEY, []);
        note('databáze filmů připojena');
        location.reload();
      }).catch(function (e) {
        note('CHYBA klíče k databázi filmů: ' + e.message);
        info.textContent = e.message === '401' ? 'Tento klíč databáze nepřijala. Zkontrolujte ho a pošlete znovu.' : 'Databáze teď neodpovídá, zkuste to znovu.';
        checking = false;
      });
      return true;
    });
  }

  // Ukáže adresu pro telefon a čeká, co z něj přijde.
  function openPhone(hint, receive) {
    openMenu([['', [['Zavřít', function () {}]]]]);
    var menu = $('#ptv-menu');
    var info = el('div', { 'class': 'ptv-say', text: 'Připravuji…' });
    var shown = '';
    menu.insertBefore(info, menu.firstChild);

    (function poll() {
      if (!document.contains(menu)) return;
      fetch(VOICE_URL).then(function (r) { return r.json(); }).then(function (data) {
        if (!document.contains(menu)) return;
        if (receive(data, info)) { if (document.contains(menu)) setTimeout(poll, 700); return; }
        if (data.key) { setTimeout(poll, 700); return; }
        var address = data.addresses.join(' nebo ');
        if (address !== shown) {
          shown = address;
          info.textContent = 'V telefonu na stejné Wi-Fi otevřete ';
          info.appendChild(el('b', { text: address || '(televize není v síti)' }));
          info.appendChild(document.createTextNode(hint));
        }
        setTimeout(poll, 700);
      }).catch(function (e) {
        note('CHYBA hlasového hledání: ' + e.message);
        shown = '';
        info.textContent = 'Hlasové hledání teď neběží. Ukončete aplikaci a spusťte ji znovu z TizenBrew.';
        setTimeout(poll, 3000);
      });
    })();
  }

  function openWeb() {
    session(WEB_KEY, '1');
    if (loginLink()) location.reload();
    else go('/profil');
  }

  // Úvod i s otevřeným listováním se při hledání filmu jen odloží, návrat je pak okamžitý.
  var kept = null;
  function alive(node) { return document.contains(node) || !!kept && kept.app.contains(node); }
  function signature() {
    return JSON.stringify([HISTORY_KEY, SEEN_KEY, SEARCH_KEY, FAKE_KEY, PROFILES_KEY, VIEW_KEY].map(load).concat(profile().id, wsState(), noSite()));
  }
  function keepHome(app) {
    var body = $('#ptv-body', app), view = $('#ptv-filter', app);
    kept = { app: app, who: profile().id, sign: signature(), at: current, top: body.scrollTop, view: view, viewTop: view ? view.scrollTop : 0 };
  }
  function backHome() {
    var k = kept, filter = savedFilter();
    kept = null;
    if (!k || k.who !== profile().id || !(k.sign === signature() || filter && k.view)) return false;
    if (k.sign !== signature()) k.app.__stale = true; // pod listováním zůstal starý úvod
    if (k.view && !filter) k.view.parentNode.removeChild(k.view);
    mode = 'app';
    stepBack = null;
    document.body.appendChild(k.app);
    $('#ptv-body').scrollTop = k.top;
    if (k.view && filter) k.view.scrollTop = k.viewTop;
    if (k.at && document.contains(k.at)) setFocus(k.at); else ensureFocus();
    return true;
  }

  var source = document; // stránka webu, ze které se berou výsledky hledání
  var visiting = false;

  // Úvod a stránku filmu vymění přímo v aplikaci, web se kvůli tomu nenačítá.
  function visit(path) {
    if (visiting) return;
    if (path === '/') { show(document); return; }
    visiting = true;
    var wait = el('div', { id: 'ptv-wait', text: 'Hledám…' });
    document.body.appendChild(wait);
    var query = '';
    try { query = /^\/hledej\//.test(path) ? decodeURIComponent(path.split('/')[2] || '') : ''; } catch (e) { /* neplatná adresa */ }
    Promise.all([query && skipSite() ? '' : noSite() ? '' : fetch(path, { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.text();
    }), query ? wsSearch(query) : null]).then(function (both) {
      var doc = new DOMParser().parseFromString(both[0], 'text/html');
      return (query ? rescue(query, readItems(doc).concat(both[1] || [])) : Promise.resolve()).then(function () { return doc; });
    }).then(function (doc) {
      done();
      show(doc);
    }).catch(function (e) {
      note('CHYBA hledání: ' + e.message);
      done();
      go(path);
    });

    function done() {
      visiting = false;
      if (wait.parentNode) wait.parentNode.removeChild(wait);
    }
    function show(doc) {
      var app = $('#ptv-app');
      source = doc;
      if ($('#ptv-menu')) closeMenu();
      if (document.activeElement) document.activeElement.blur();
      history.pushState(null, '', path);
      if (app && app.__home && path !== '/') keepHome(app);
      if (app) app.parentNode.removeChild(app);
      current = leftAt = null;
      note('stránka: ' + pageName());
      if (path === '/' && !(app && app.__home) && backHome()) return;
      startApp(path !== '/');
    }
  }

  function startApp(isSearch) {
    mode = 'app';
    stepBack = null;
    document.documentElement.classList.add('ptv-lock');
    var input = el('input', { id: 'ptv-q', type: 'text', placeholder: 'Název filmu', autocomplete: 'off' });
    if (isSearch) {
      try { input.value = decodeURIComponent(location.pathname.split('/')[2] || ''); } catch (e) { /* neplatná adresa */ }
    }
    input.__submit = function () { search(input.value); };

    var logo = el('div', { id: 'ptv-logo' });
    logo.innerHTML = LOGO + '<span>přehraj<b>-</b>to</span>';
    var head = el('div', { id: 'ptv-head' }, [
      logo,
      location.pathname !== '/' ? el('button', { 'class': 'ptv-btn', text: 'Domů', onclick: function () { session(FILTER_KEY, null); visit('/'); } }) : null,
      input,
      micButton(search),
      el('button', { 'class': 'ptv-btn', text: 'Hledat', onclick: input.__submit }),
      el('button', { 'class': 'ptv-btn', id: 'ptv-filterbtn', text: 'Filtr', onclick: function () { openFilter(savedFilter()); } }),
      isSearch && !kid() ? el('button', { 'class': 'ptv-btn', id: 'ptv-place', text: 'Zdroj: ' + placeName(), onclick: openPlaces }) : null,
      location.pathname === '/' && hasTmdb() ? el('button', { 'class': 'ptv-btn', id: 'ptv-browsebtn', text: 'Listovat filmy', onclick: startBrowse }) : null,
      location.pathname === '/' && hasTmdb() ? el('button', { 'class': 'ptv-btn', id: 'ptv-luckybtn', text: 'Překvap mě', onclick: function () { surprise({}, {}); } }) : null,
      location.pathname === '/' ? el('button', { 'class': 'ptv-btn', id: 'ptv-me', 'aria-label': 'Profil ' + profile().name, title: profile().name, onclick: openMe }) : null,
      location.pathname === '/' ? el('button', { 'class': 'ptv-btn', text: 'Ukončit', onclick: askExit }) : null
    ]);
    head.lastChild.style.marginRight = '0';
    var me = $('#ptv-me', head);
    if (me) {
      var small = el('span', { 'class': 'ptv-mini', text: profile().name.charAt(0).toUpperCase() });
      small.style.background = profile().color || COLORS[0];
      drawFace(small, profile());
      me.appendChild(small);
    }
    var body = el('div', { id: 'ptv-body' });
    document.body.appendChild(el('div', { id: 'ptv-app' }, [el('div', { id: 'ptv-bg', 'class': 'plain' }), head, body]));
    applyView();
    var app = $('#ptv-app');
    app.__home = location.pathname === '/';
    var list = LISTS[location.pathname];
    if (list) body.appendChild(el('div', { 'class': 'ptv-h', text: list }));
    if (isSearch && kid()) {
      // Dokud se neověří věk, neukáže se nic.
      var wait = el('div', { 'class': 'ptv-hint', text: 'Hledám, co se hodí pro děti…' }), files = readItems(source), wanted = null;
      try { wanted = JSON.parse(session(WANT_KEY)); } catch (e) { /* nic nečeká */ }
      body.appendChild(wait);
      setFocus(input);
      kidCheck((wanted && wanted.t ? [wanted] : []).concat(files, wsSaved(input.value) || [], (savedRescue(input.value) || { items: [] }).items)).then(function () {
        if (!document.contains(body)) return;
        body.removeChild(wait);
        buildFilm(body, input.value);
      });
      return;
    }
    if (isSearch) { buildFilm(body, input.value); return; }
    if (list) { if (location.pathname === WATCHING) buildFamilies(body); else buildGrid(body); note('zobrazeno filmů: ' + $all('a.ptv-card', body).length); }
    else if (savedFilter()) app.__stale = true; // úvod se sestaví, až se listování zavře
    else buildHome(body);

    var last = session('ptv-last');
    var cards = $all('a.ptv-card', body);
    setFocus(cards.filter(function (c) { return c.getAttribute('href') === last || hasFilm(c, last); })[0] || cards[0] || input);
    body.__firstFocus = current;
    if (!list) body.scrollTop = 0;
    if (!list && savedFilter()) openFilter(savedFilter(), true);
    body.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a.ptv-card');
      if (a && !a.hasAttribute('data-film')) { session('ptv-last', a.getAttribute('href')); keepLink(a.getAttribute('href')); showCover(); }
    });
  }

  var stepBack = null; // kam vede Zpět uvnitř stránky hledání, třeba z dílu na přehled sérií

  function opened() {
    if (savedFilter()) return true;
    try { return /^\/hledej\//.test(location.pathname) && JSON.parse(session(WANT_KEY)).q === decodeURIComponent(location.pathname.split('/')[2] || ''); } catch (e) { return false; }
  }

  function appBack() {
    var who = $('#ptv-who');
    if (who) { who.__back(); return; }
    if (closeFamily()) return;
    if (closeFilter()) return;
    if (stepBack && current && current.closest('#ptv-body')) { stepBack(); return; }
    // K filmu otevřenému z úvodu nebo z listování vede Zpět rovnou tam.
    if (location.pathname !== '/' && opened()) { visit('/'); return; }
    // Ze seznamu filmů vede Zpět nejdřív rovnou k hledání, teprve z lišty dál.
    if (current && current.closest('#ptv-body')) {
      leftAt = current;
      setFocus($('#ptv-q'));
      return;
    }
    if (location.pathname !== '/') { visit('/'); return; }
    askExit();
  }

  function closeApp() {
    note('ukončení aplikace');
    try { window.tizen.application.getCurrentApplication().exit(); return; } catch (e) { /* stránka webu k tomu přístup nemá, zavře ji služba v televizi */ }
    say('Ukončuji…');
    fetch(EXIT_URL, { method: 'POST', body: '' }).then(function (r) {
      if (!r.ok) throw new Error('odpověď ' + r.status);
      setTimeout(advise, 5000);
    }).catch(function (e) { note('CHYBA ukončení: ' + e.message); advise(); });

    function say(text) {
      openMenu([['', [['Počkejte prosím', function () {}]]]]);
      $('#ptv-menu').insertBefore(el('div', { 'class': 'ptv-say', text: text }), $('#ptv-menu').firstChild);
    }
    // Když televize aplikaci nezavře, poradí, jak to jde ovladačem.
    function advise() {
      openMenu([['', [['Rozumím', function () {}]]]]);
      var menu = $('#ptv-menu');
      menu.insertBefore(el('div', { 'class': 'ptv-say', text: 'Aplikaci zavřete podržením tlačítka Zpět na ovladači.' }), menu.firstChild);
    }
  }

  function askExit() {
    openMenu([['', [['Ukončit', closeApp], ['Zůstat', function () {}]]]]);
    var menu = $('#ptv-menu');
    menu.insertBefore(el('div', { 'class': 'ptv-say', text: 'Opravdu chcete přehraj-to ukončit?' }), menu.firstChild);
  }

  /* ---------- původní web ovládaný šipkami ---------- */

  function startWeb() {
    mode = 'web';
    document.body.appendChild(el('button', {
      id: 'ptv-exitweb', 'class': 'ptv-btn', text: 'Zpět na TV zobrazení', onclick: function () {
        session(WEB_KEY, null);
        go('/');
      }
    }));
    setFocus($('#ptv-exitweb'));
  }

  /* ---------- přehrávač ---------- */

  // Web některé soubory otevře pod jinou adresou, než má odkaz ve výpisu. Historie i skryté soubory se řídí tou z výpisu.
  function filmLink() {
    var path = location.pathname, link = null;
    if (path === '/' || LISTS[path] || /^\/hledej\//.test(path)) return path;
    try { link = JSON.parse(session(LINK_KEY)); } catch (e) { /* film se otevřel přímo */ }
    if (!link || !/^\/[^\/]/.test(link[0]) || link[1] && link[1] !== path) return path;
    session(LINK_KEY, JSON.stringify([link[0], path]));
    return link[0];
  }
  var player = newPlayer(filmLink());

  // own = video, které patří aplikaci (Webshare); u filmů z webu se bere to ze stránky.
  function newPlayer(url) {
    return {
      url: url, title: '', img: '', osd: null, center: null, own: null, leave: null,
      target: null, presses: 0, lastPress: 0, commitTimer: 0, hideTimer: 0,
      startAt: null, lastSave: 0, started: false
    };
  }

  function video() {
    if (player.own) return player.own;
    return $('#video-wrap video.vjs-tech') || $('#video-wrap video');
  }
  function vjs() {
    if (player.own) return null;
    try { return window.videojs.getPlayers().content_video || null; } catch (e) { return null; }
  }
  function inAd() {
    var p = vjs();
    try { return !!(p && p.ads && p.ads.isInAdMode && p.ads.isInAdMode()); } catch (e) { return false; }
  }
  function duration() {
    var v = video();
    return v && isFinite(v.duration) && v.duration > 0 ? v.duration : 0;
  }

  // Jak film vyplní obrazovku. Třetí volba je pro filmy, které mají pruhy přímo v obrazu.
  var FITS = [['vyplnit', 'Vyplnit obrazovku'], ['cely', 'Celý film s pruhy'], ['zvetsit', 'Zvětšit ještě víc']];
  function fitMode() { return load(FIT_KEY)[0] || 'vyplnit'; }

  function applyFit() {
    var v = video(), mode = fitMode();
    if (!v || !v.videoWidth) return;
    var w = window.innerWidth / v.videoWidth, h = window.innerHeight / v.videoHeight;
    var scale = mode === 'cely' ? Math.min(w, h) : Math.max(w, h) * (mode === 'zvetsit' ? 1.34 : 1);
    var width = Math.round(v.videoWidth * scale), height = Math.round(v.videoHeight * scale);
    if (v.__ptvFit !== width + mode) {
      v.__ptvFit = width + mode;
      note('obraz: ' + mode + ', obrazovka ' + window.innerWidth + 'x' + window.innerHeight + ', film ' + width + 'x' + height);
    }
    var box = { position: 'absolute', width: width, height: height, left: Math.round((window.innerWidth - width) / 2), top: Math.round((window.innerHeight - height) / 2) };
    Object.keys(box).forEach(function (k) { v.style.setProperty(k, typeof box[k] === 'number' ? box[k] + 'px' : box[k], 'important'); });
    v.style.setProperty('max-width', 'none', 'important');
    v.style.setProperty('max-height', 'none', 'important');
  }

  function setFit(id) {
    store(FIT_KEY, [id]);
    applyFit();
  }

  function sourceSize(s) { return parseInt(s.label, 10) || 0; }

  // Web začíná na své kvalitě, my chceme nejvyšší, kterou nabízí.
  function useBestSource() {
    var p = vjs(), list = p && p.currentSources ? p.currentSources().filter(sourceSize) : [];
    if (list.length < 2) return;
    var best = list.slice().sort(function (a, b) { return sourceSize(b) - sourceSize(a); })[0];
    note('web nabízí kvalitu ' + list.map(function (s) { return s.label; }).join(', '));
    if (best.src !== p.currentSrc()) p.trigger('qualityRequested', best);
  }

  function startPlayer() {
    mode = 'player';
    document.documentElement.classList.add('ptv-player', 'ptv-lock');
    var name = $('#video-wrap meta[itemprop=name]'), h1 = $('h1'), thumb = $('#video-wrap meta[itemprop=thumbnailUrl]');
    player.title = (name && name.getAttribute('content')) || (h1 ? h1.textContent.trim() : document.title);
    player.img = thumb ? thumb.getAttribute('content') : '';
    buildOsd();
    watchVideo();
    waitForVideo(0);
  }

  function buildOsd() {
    player.osd = el('div', { id: 'ptv-osd' }, [
      el('div', { id: 'ptv-title', text: player.title }),
      el('div', { id: 'ptv-track' }, [el('div', { id: 'ptv-buf' }), el('div', { id: 'ptv-fill' })]),
      el('div', { id: 'ptv-times' }, [el('span', { id: 'ptv-now' }), el('span', { id: 'ptv-end' })]),
      el('div', { id: 'ptv-help', text: '◀ ▶ posun (podržením rychleji)   •   OK pauza   •   ▼ nabídka   •   Zpět ukončí film' })
    ]);
    player.center = el('div', { id: 'ptv-center' });
    document.body.appendChild(player.osd);
    document.body.appendChild(player.center);
  }

  /* ---------- film z Webshare ---------- */

  var watching = false;

  // Film se otevře nad stránkou, po skončení se vrátí tam, odkud se pustil.
  function playWs(file) {
    if (mode !== 'app') return;
    if (wsState() !== 'vip') { if (wsState()) wsChanged(); else openMe(); return; }
    var back = current, box = el('div', { id: 'ptv-own' });
    player = newPlayer(file.u);
    player.title = file.t;
    player.img = file.i || '';
    player.file = file;
    mode = 'player';
    setFocus(null);
    document.body.appendChild(box);
    buildOsd();
    player.own = box.appendChild(el('video', { style: 'position:absolute;width:100%;height:100%' }));
    if (!watching) { watching = true; watchVideo(); }
    var mine = player;
    player.own.addEventListener('error', function () { if (player === mine && mine.own.error) wsFailed(mine.own.error.code > 2, 'kód ' + mine.own.error.code + ' ' + String(mine.own.error.message || '').replace(/https?:\S+/g, '(adresa)').slice(0, 120)); });
    player.own.addEventListener('loadedmetadata', function () { preferCzech(mine.own); });
    player.own.addEventListener('ended', function () { if (player === mine) leavePlayer(); });
    wsApi('file_link', { ident: file.u.slice(3), wst: load(WS_KEY)[0], download_type: 'video_stream', force_https: 1 }).then(function (doc) {
      var link = wsText(doc, 'link');
      if (!/^https:/.test(link)) throw new Error('bez odkazu');
      if (player !== mine) return;
      mine.own.src = link;
      if (mine.started) play();
    }).catch(function (e) { if (player === mine) wsFailed(false, e.message); });
    player.timer = setInterval(tick, 500);
    player.leave = function () {
      clearInterval(player.timer);
      clearTimeout(player.commitTimer);
      clearTimeout(player.hideTimer);
      clearTimeout(player.messageTimer);
      player.own.pause();
      player.own.removeAttribute('src');
      player.own.load();
      if ($('#ptv-menu')) closeMenu();
      [box, player.osd, player.center, $('#ptv-sub')].forEach(function (n) { if (n && n.parentNode) n.parentNode.removeChild(n); });
      player = newPlayer(location.pathname);
      mode = 'app';
      // Úvod se sestaví znovu, aby rozkoukaný film byl hned nahoře.
      if (file.x) { if ($('#ptv-who')) $('#ptv-who').style.display = ''; setFocus(back); }
      else if (location.pathname === '/') visit('/');
      else if (back && document.contains(back)) setFocus(back); else ensureFocus();
    };
    note('film z Webshare');
    message('Načítám film…', true);
    offerResume();
  }

  // Soubor, kterému zařízení nerozumí, si aplikace zapamatuje a sama zkusí další ve stejném jazyce.
  var nextFile = null; // dodá otevřená stránka filmu
  var refused = {}; // soubory, které Webshare teď nevydá: { adresa: do kdy }
  function wsFailed(broken, reason) {
    if (player.failed) return;
    player.failed = true;
    note('CHYBA filmu z Webshare: ' + reason);
    // 1 neexistuje, 3 má heslo, 4 dočasně nedostupný, 6 není veřejný. Kód 5 (moc zařízení naráz) jiný soubor nevyřeší.
    var gone = /FILE_LINK_FATAL_[1346]/.test(reason), busy = /FILE_LINK_FATAL_5/.test(reason);
    if (broken) wsRemember(player.file, 0, true, [], 0, 0);
    if (gone) refused[player.file.u] = Date.now() + 3600000;
    message('');
    if ($('#ptv-menu')) closeMenu();
    var next = (broken || gone) && !player.file.x && nextFile ? nextFile(player.file.u) : null;
    if (next) {
      leavePlayer();
      note('zkouším další soubor: ' + next.label + ', ' + next.lang + ', ' + next.file.s);
      session('ptv-last', next.file.u);
      playWs(next.file);
      message(gone ? 'Soubor je teď na Webshare nedostupný, zkouším jiný…' : 'Soubor nešel přehrát, zkouším jiný…', true);
      player.messageTimer = setTimeout(function () { message(''); }, 4000);
      return;
    }
    openMenu([['', [['Zpět na výběr', leavePlayer]]]]);
    var menu = $('#ptv-menu');
    menu.insertBefore(el('div', { 'class': 'ptv-say', text: broken ? 'Tento soubor zařízení nepřehraje. Vyberte prosím jiný.' : gone ? 'Tento soubor je teď na Webshare nedostupný. Vyberte prosím jiný.' : busy ? 'Webshare hlásí, že se z účtu přehrává na příliš mnoha zařízeních. Ukončete film jinde a zkuste to znovu.' : 'Film se z Webshare nepodařilo načíst. Zkuste to znovu nebo vyberte jiný soubor.' }), menu.firstChild);
  }

  // Když televize umí přepínat zvuk uvnitř souboru, začne česky.
  function sounds(v) { return Array.prototype.slice.call(v.audioTracks || []); }
  function chooseSound(v, track) { sounds(v).forEach(function (t) { t.enabled = t === track; }); }
  function preferCzech(v) {
    var all = sounds(v), czech = all.filter(function (t) { return wsLang(t.language || '') === 'cs'; })[0];
    note('zvukových stop: ' + (v.audioTracks ? all.length : 'televize neuvádí'));
    if (czech && !czech.enabled) chooseSound(v, czech);
  }
  function ownTracks(v) {
    var all = sounds(v);
    return all.length < 2 ? [] : [['Jazyk', all.slice(0, 6).map(function (t, i) {
      return [({ cs: 'Čeština', sk: 'Slovenština', eng: 'Angličtina', en: 'Angličtina' })[wsLang(t.language || '')] || t.label || 'Zvuk ' + (i + 1), function () { chooseSound(v, t); }, t.enabled];
    })]];
  }

  function waitForVideo(tries) {
    if (video()) {
      setInterval(tick, 500);
      window.addEventListener('pagehide', savePosition);
      // Web sám nabízí pokračování přihlášeným; vlastní dotaz jen když to neudělá.
      setTimeout(function () {
        if (!openDialog()) offerResume();
        else { note('web ukázal své okno u filmu'); setFocus($('#video-resume-yes') || candidates()[0]); }
      }, 700);
    } else if (tries < 24) {
      setTimeout(function () { waitForVideo(tries + 1); }, 250);
    } else {
      // Web místo filmu ukazuje vlastní sdělení (třeba limit bez předplatného).
      note('CHYBA: web u filmu neposkytl video');
      document.documentElement.classList.remove('ptv-player', 'ptv-lock');
      player.osd.classList.remove('on');
      startWeb();
      message('Web film nepřehrál, podívejte se na jeho sdělení');
    }
  }

  function offerResume() {
    var saved = load(HISTORY_KEY).filter(function (h) { return h.url === player.url; })[0];
    if (!saved || saved.pos < 60) { play(); return; }
    openMenu([['Film', [
      ['Pokračovat od ' + time(saved.pos), function () { player.startAt = saved.pos; play(); }],
      ['Od začátku', play]
    ]]]);
  }

  function play() {
    var p = vjs(), v = video();
    if (!v) return;
    if (!player.started) { player.started = true; useBestSource(); applyFit(); }
    var result = p ? p.play() : v.play();
    if (result && result.catch) {
      result.catch(function (e) {
        if (v !== video() || !player.center || player.failed) return; // film se mezitím zavřel nebo nejde přehrát
        note('přehrání se nespustilo: ' + (e && e.name));
        if (!inAd() && v.paused) message('Stiskněte OK pro přehrání', true);
      });
    }
    message('');
    showOsd();
  }

  function pause() {
    var p = vjs(), v = video();
    if (p) p.pause(); else if (v) v.pause();
    savePosition();
    showOsd(true);
  }

  function togglePlay() {
    var v = video();
    if (!v) return;
    if (v.paused) play(); else pause();
  }

  function message(text, sticky) {
    clearTimeout(player.messageTimer);
    player.center.textContent = text;
    player.center.classList.toggle('on', !!text);
    if (text && !sticky) player.messageTimer = setTimeout(function () { message(''); }, 1500);
  }

  function showOsd(stay) {
    player.osd.classList.add('on');
    clearTimeout(player.hideTimer);
    if (!stay) player.hideTimer = setTimeout(function () {
      var v = video();
      if (v && !v.paused && player.target === null) player.osd.classList.remove('on');
    }, 4000);
    drawOsd();
  }

  function drawOsd() {
    var v = video(), d = duration();
    if (!v) return;
    var pos = player.target !== null ? player.target : v.currentTime;
    var buffered = 0;
    for (var i = 0; i < v.buffered.length; i++) {
      if (v.buffered.start(i) <= v.currentTime + 1) buffered = Math.max(buffered, v.buffered.end(i));
    }
    $('#ptv-fill').style.width = (d ? pos / d * 100 : 0) + '%';
    $('#ptv-buf').style.width = (d ? buffered / d * 100 : 0) + '%';
    $('#ptv-now').textContent = time(pos);
    $('#ptv-end').textContent = d ? time(d) : '';
  }

  function canSeek() {
    if (inAd()) { message('Během reklamy nelze posouvat'); return false; }
    if (!duration()) { message('Film se ještě načítá'); return false; }
    return true;
  }

  // Jednotlivé stisky posouvají o 10 s, držení nebo rychlé mačkání zrychluje.
  // Skutečný skok se provede až po uvolnění, aby se film nenačítal pořád dokola.
  function seekBy(direction) {
    if (!canSeek()) return;
    var now = Date.now();
    player.presses = now - player.lastPress < 700 ? player.presses + 1 : 1;
    player.lastPress = now;
    var step = player.presses <= 5 ? 10 : player.presses <= 15 ? 30 : player.presses <= 30 ? 60 : 180;
    var from = player.target !== null ? player.target : video().currentTime;
    seekTo(from + direction * step);
  }

  function seekTo(pos) {
    player.target = Math.max(0, Math.min(pos, duration() - 5));
    message((player.target < video().currentTime ? '◀◀ ' : '▶▶ ') + time(player.target), true);
    showOsd(true);
    clearTimeout(player.commitTimer);
    player.commitTimer = setTimeout(function () {
      var v = video();
      if (v) v.currentTime = player.target;
      player.target = null;
      message('');
      showOsd();
      savePosition();
    }, 700);
  }

  function savePosition() {
    if (secret() || player.fake) return; // sekce 18+ nenechává stopy, falešný soubor do historie nepatří
    var v = video(), d = duration();
    if (!v || !d || inAd() || player.startAt !== null || v.currentTime < 5) return;
    player.lastSave = Date.now();
    var list = load(HISTORY_KEY).filter(function (h) { return h.url !== player.url; });
    if (v.currentTime < d * 0.95) {
      list.unshift({ url: player.url, title: player.title, img: player.img, pos: Math.floor(v.currentTime), dur: Math.floor(d) });
    }
    store(HISTORY_KEY, list.slice(0, 30));
    if (!player.seen) {
      player.seen = true;
      countPlay();
      store(SEEN_KEY, [{ url: player.url, title: player.title, img: player.img }].concat(load(SEEN_KEY).filter(function (h) { return h.url !== player.url; })).slice(0, 60));
    }
  }

  function tick() {
    var v = video();
    if (!v) return;
    var ad = inAd();
    if (ad !== player.ad) {
      if (ad || player.ad) note(ad ? 'začala reklama' : 'reklama skončila');
      player.ad = ad;
    }
    if (!ad && document.activeElement && document.activeElement.tagName === 'IFRAME') {
      // Po reklamě vrátíme ovládání z jejího rámce zpět filmu.
      document.activeElement.blur();
      window.focus();
    }
    if (!ad && player.startAt !== null && duration() && !v.paused) {
      v.currentTime = player.startAt;
      player.startAt = null;
    }
    if (player.osd.classList.contains('on')) drawOsd();
    if (!v.paused && Date.now() - player.lastSave > 10000) savePosition();
  }

  function closeMenu() {
    var menu = $('#ptv-menu');
    if (menu) menu.parentNode.removeChild(menu);
    setFocus(menu && mode === 'app' ? menu.__back : null);
  }

  // rows: [[název řádku, [[popisek, akce, vybráno], ...]], ...]
  function openMenu(rows) {
    var back = current;
    closeMenu();
    document.body.appendChild(el('div', { id: 'ptv-menu' }, rows.map(function (row) {
      return el('div', { 'class': 'ptv-row' }, [el('span', { text: row[0] })].concat(row[1].map(function (item) {
        return el('button', {
          'class': 'ptv-btn' + (item[2] ? ' ptv-on' : ''), text: item[0],
          onclick: function () { closeMenu(); item[1](); }
        });
      })));
    })));
    $('#ptv-menu').__back = back;
    setFocus($('#ptv-menu button'));
  }

  function playedFile() {
    var why = [];
    try { why = JSON.parse(session(WHY_KEY)) || []; } catch (e) { /* neznámý soubor */ }
    return { u: player.url, t: player.title, k: why[0] === player.url ? why[3] : '' };
  }

  function openPlayerMenu() {
    var p = vjs(), v = video(), rows = [];
    if (!v) return;
    rows.push(['Film', [
      ['Od začátku', function () { if (canSeek()) seekTo(0); }],
      ['Ukončit film', leavePlayer]
    ].concat(!mayFake() || secret() ? [] : [['Je to fejk, skrýt', function () { askFake(playedFile(), function () { player.fake = true; leavePlayer(); }); }]])]);
    var sources = p && p.currentSources ? p.currentSources().filter(function (s) { return s.label; }) : [];
    if (sources.length > 1 && !inAd()) {
      rows.push(['Kvalita', sources.map(function (s) {
        return [s.label, function () { p.trigger('qualityRequested', s); }, s.src === p.currentSrc()];
      })]);
    }
    rows.push(['Obraz', FITS.map(function (f) { return [f[1], function () { setFit(f[0]); }, fitMode() === f[0]]; })]);
    if (player.own) rows = rows.concat(ownTracks(v));
    var tracks = Array.prototype.slice.call(v.textTracks || []).filter(function (t) {
      return t.kind === 'subtitles' || t.kind === 'captions';
    });
    if (tracks.length) {
      var choose = function (selected) {
        tracks.forEach(function (t) { t.mode = t === selected ? 'showing' : 'disabled'; });
      };
      var any = tracks.some(function (t) { return t.mode === 'showing'; });
      rows.push(['Titulky', [['Vypnout', function () { choose(null); }, !any]].concat(tracks.map(function (t) {
        return [t.label || t.language || 'Titulky', function () { choose(t); }, t.mode === 'showing'];
      }))]);
    }
    openMenu(rows);
  }

  function leavePlayer() {
    savePosition();
    if (player.leave) {
      var fake = player.fake;
      player.leave();
      if (fake && dropFakes) dropFakes();
      return;
    }
    if (document.referrer.indexOf(location.origin) === 0 && history.length > 1) { showCover(); history.back(); }
    else go('/');
  }

  function playerKey(code) {
    if (code >= 48 && code <= 57) {
      if (canSeek()) seekTo(duration() * (code - 48) / 10);
      return true;
    }
    switch (code) {
      case KEY.LEFT: case KEY.REW: seekBy(-1); return true;
      case KEY.RIGHT: case KEY.FF: seekBy(1); return true;
      case KEY.UP: showOsd(); return true;
      case KEY.DOWN: openPlayerMenu(); return true;
      case KEY.OK:
        if (inAd()) {
          // Zaměří reklamu, aby šlo OK použít na její vlastní tlačítko.
          try { vjs().ima.getAdsManager().focus(); } catch (e) { /* bez tlačítka */ }
        } else togglePlay();
        return true;
      case KEY.PLAYPAUSE: togglePlay(); return true;
      case KEY.PLAY: play(); return true;
      case KEY.PAUSE: pause(); return true;
      case KEY.STOP: case KEY.BACK: case KEY.ESC: leavePlayer(); return true;
    }
    return false;
  }

  /* ---------- klávesy ovladače ---------- */

  function typingKey(code, input) {
    if (code === KEY.IME_CANCEL || code === KEY.BACK || code === KEY.ESC) { input.blur(); return true; }
    if (code === KEY.IME_DONE || code === KEY.OK) {
      input.blur();
      if (input.__submit) input.__submit();
      else { setFocus(input); move(KEY.DOWN); }
      return true;
    }
    if (code === KEY.UP || code === KEY.DOWN) { input.blur(); setFocus(input); move(code); return true; }
    return false; // písmena a pohyb kurzoru patří poli
  }

  function closeDialog(dialog) {
    var close = $('[data-dialog-close],.close-button', dialog);
    if (close) close.click();
    if (mode === 'player') { setFocus(null); if (!player.started) offerResume(); }
    else setTimeout(ensureFocus, 400);
  }

  function handle(code) {
    var active = document.activeElement;
    if (isTextInput(active)) return typingKey(code, active);

    var back = code === KEY.BACK || code === KEY.ESC;
    var dialog = openDialog();
    var menu = $('#ptv-menu');
    if (mode === 'player' && !dialog && !menu) return playerKey(code);

    var who = $('#ptv-who');
    if (who && who.__digit && !menu && code >= 48 && code <= 57) { who.__digit(String(code - 48)); return true; }
    if (code >= KEY.LEFT && code <= KEY.DOWN) { move(code); return true; }
    if (code === KEY.OK) { activate(); return true; }
    if (back) {
      if (dialog) closeDialog(dialog);
      else if (menu) { closeMenu(); if (mode === 'player' && !player.started) leavePlayer(); }
      else if (mode === 'app') appBack();
      else history.back();
      return true;
    }
    return false;
  }

  window.addEventListener('keydown', function (e) {
    if (!mode) return;
    lastKey = Date.now();
    if (handle(e.keyCode)) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);

  // Zavaděč hledá novou verzi jednou od spuštění, jenže televize aplikaci při vypnutí jen uspí.
  // Po hodině proto značku smaže a zavaděč se na další stránce podívá znovu.
  function recheckVersion() {
    var last = +session('ptv-checked-at') || 0;
    if (last && Date.now() - last < 3600000) return;
    session('ptv-checked-at', String(Date.now()));
    if (last) session('ptv-checked', null);
  }

  /* ---------- start ---------- */

  function route() {
    var path = location.pathname;
    // Dětský profil nemá přístup na původní web ani k jeho seznamům.
    if (kid() && !$('#video-wrap') && path !== '/' && !/^\/hledej\//.test(path)) { go('/'); return; }
    if ($('#video-wrap')) startPlayer();
    else if (session(WEB_KEY) && !kid()) startWeb();
    else if (location.pathname === '/' || LISTS[location.pathname]) startApp(false);
    else if (/^\/hledej\//.test(location.pathname)) startApp(true);
    else startWeb();
  }

  // Televize aplikaci jen uspí. Po delší pauze se proto znovu zeptá, kdo se dívá.
  var hiddenAt = 0;
  function wakeUp() {
    if (document.hidden) { hiddenAt = Date.now(); lockAdult(); return; }
    var away = hiddenAt && Date.now() - hiddenAt;
    hiddenAt = 0;
    if (away < 1800000 || mode !== 'app' || profiles().length < 2) return;
    session(PROFILE_KEY, null);
    go('/');
  }

  function start() {
    document.head.appendChild(el('style', { text: CSS }));
    watchErrors();
    recheckVersion();
    wsRefresh();
    note('verze ' + VERSION + ', stránka: ' + pageName() + ', ' + (signedIn() ? 'přihlášen' : 'nepřihlášen'));
    try {
      var login = mustLogin();
      if ((login || load(PAIR_KEY)[3]) && pageName() === 'film') go('/'); // bez přístupu se film nespustí
      else if (login) openLogin();
      else if (!showPaused()) { if (mustChoose()) openWho(); else route(); }
    } finally { hideCover(); }
    syncSoon(mustChoose() ? 10 : 3000);
    setInterval(function () { if (!document.hidden) sync(); }, 180000);
    document.addEventListener('visibilitychange', wakeUp);
    window.addEventListener('popstate', function () { if (mode === 'app') { showCover(); location.reload(); } });
    window.addEventListener('pageshow', function (e) {
      if (!e.persisted) return;
      hideCover();
      // Stránka vrácená z paměti ještě ukazuje soubor, který se mezitím skryl.
      var raw = '';
      try { raw = localStorage.getItem(FAKE_KEY) || ''; } catch (x) { /* nedostupné úložiště */ }
      if (dropFakes && raw !== fakeRaw) dropFakes();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
