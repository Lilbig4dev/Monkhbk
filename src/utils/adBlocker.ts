/**
 * Unified, browser-safe ad, tracker, pop-up, and scareware blocker.
 * Shared across server-side HTML rewriting (/host/:source/*),
 * server-side asset blocking, and client-side uploaded HTML files.
 */

export const BLOCKED_AD_HOST_RE =
  /(?:^|[^a-z0-9-])(?:googletagmanager\.com|google-analytics\.com|googlesyndication\.com|doubleclick\.net|googleadservices\.com|adservice\.google\.[a-z.]+|adtrafficquality\.google|fundingchoicesmessages\.google\.com|pagead2\.googlesyndication\.com|imasdk\.googleapis\.com|cloudflareinsights\.com|ads\.playtab\.fun|static\.ads-twitter\.com|static\.sellauth\.com|sellauth\.com|bmwguide\.org|abscloud\.org|afders\.org|wingsmob\.com|r2\.rev\.iq|rev\.iq|r9x\.in|serviceclic\.com|atpnd\.com|quizvana\.com|escalated\.io|pushalert\.co|rudderlabs\.com|gamemonetize\.(?:com|net|org)|api\.gamemonetize\.com|gamedistribution\.com|html5\.api\.gamedistribution\.com|mc\.yandex\.ru|yandex\.ru\/ads|an\.yandex\.ru|yastatic\.net\/s3\/games|poki-sdk|game-cdn\.poki\.com|sdk\.crazygames\.com|clickadu\.[a-z]+|popads\.net|popcash\.net|propellerads\.com|adsterra\.com|monetag\.com|hilltopads\.net|acscdn\.com|al5sm\.com|quge5\.com|gizokraijaw\.net|nap5k\.com|otieu\.com|madurird\.com|groleegni\.net|izcle\.com|shukriya90\.com|effectivegatecpm\.com|highperformanceformat\.com|highperformancerevenue\.com|profitableratecpm\.com|profitabledisplaynetwork\.com|exoclick\.com|exosrv\.com|realsrv\.com|magsrv\.com|tsyndicate\.com|juicyads\.com|trafficstars\.com|trafficjunky\.com|plugrush\.com|admaven\.com|ad-maven\.com|adcash\.com|evadav\.com|richads\.com|galaksion\.com|bidvertiser\.com|zeroredirect\.com|onclkds\.com|clksite\.com|onclickalgo\.com|onclickperformance\.com|pushance\.com|pushame\.com|notix\.io|onesignal\.com|sendpulse\.com|webpushs\.com|gravitec\.net|ezoic\.net|ezojs\.com|outbrain\.com|taboola\.com|mgid\.com|revcontent\.com|infolinks\.com|bidgear\.com|a-ads\.com|adnxs\.com|criteo\.com|criteo\.net|pubmatic\.com|rubiconproject\.com|openx\.net|casalemedia\.com|smartadserver\.com|yieldmo\.com|indexexchange\.com|adsrvr\.org|adform\.net|media\.net|amazon-adsystem\.com|moatads\.com|adcolony\.com|unityads\.unity3d\.com|vungle\.com|applovin\.com|ironsrc\.com|chartboost\.com|tapjoy\.com|nitropay\.com|nitrocdn\.com|playwire\.com|venatus\.com|wgplayer\.com|adinplay\.com|pubgalaxy\.com|freestar\.com|adthrive\.com|mediavine\.com|raptive\.com|setupad\.com|snigel\.com|stpd\.cloud|smilewanted\.com|hbwrapper\.com|prebid\.org|amung\.us|quantserve\.com|scorecardresearch\.com|histats\.com|statcounter\.com|hotjar\.com|clarity\.ms|connect\.facebook\.net|bat\.bing\.com|analytics\.tiktok\.com|sc-static\.net\/scevent)/i;

/**
 * Exact path patterns for third-party ad, tracker, checkout, and banner scripts
 * injected by upstream game portals (especially Basket/Kiwi wrapper & storage pages).
 */
export const BLOCKED_AD_PATH_RE =
  /(?:^|\/)(?:ad-toggle\.js|ad-visibility\.js|game-sponsor\.js|kiwi-antiblock\.js|sellauth-checkout\.js|tiktok-banner\.js|tiktok-banner\.css|bookmark-banner\.js|notification-policy\.js|starting-page-return\.js|keyword-homoglyphs\.js|game-page-scroll\.js|game-page-layout\.js|game-games-only\.js|kiwi-shell\.js|tab-visibility\.js|goback-command\.js|adsbygoogle\.js|popunder\.js|popads\.js|adframe(?:\.[a-z]+)?|ad_banner(?:\.[a-z]+)?|ad-banner(?:\.[a-z]+)?|banner-ad(?:\.[a-z]+)?|gamemonetize(?:-sdk)?\.js|gamedistribution(?:-sdk)?\.js|yandex-sdk\.js|ailogic_[^/?#]+\.js)(?:[?#]|$)|\/pagead\/|\/google_ads|\/doubleclick|\/googlesyndication|\/sellauth|\/bmwguide|\/ads\.playtab/i;

/**
 * Inline script signatures that strictly belong to ad/tracker/SDK/scareware loaders.
 * Carefully scoped so real game code is never stripped.
 */
const BLOCKED_INLINE_SCRIPT_RE =
  /(?:googletagmanager\.com\/gtag\/js|www\.google-analytics\.com\/analytics\.js|pagead2\.googlesyndication\.com|adsbygoogle\s*=\s*window\.adsbygoogle|static\.ads-twitter\.com\/uwt\.js|mc\.yandex\.ru\/metrika|connect\.facebook\.net\/[^"']*fbevents\.js|static\.sellauth\.com|bmwguide\.org|ads\.playtab\.fun|r2\.rev\.iq|rev\.iq\/r9x|ailogic_gn-math|xa0f20fba9693cbb2c66516f1|avCustomConfig|avSlotFactory|avOfferwall|av-offerwall|reports\.serviceclic\.com|app\.quizvana\.com|cdn\.pushalert\.co|tag\.escalated\.io|atpnd\.com|cdn\.r9x\.in|window\.SDK_OPTIONS\s*=|gamemonetize-sdk|api\.gamemonetize\.com|gamedistribution\.com\/main\.min\.js|showAdOnClick|kiwi-sides|kiwi-mrec-left|kiwi-mrec-right|clickadu|propellerads|popads\.net|popcash\.net|adsterra|monetag|hilltopads|highperformanceformat|effectivegatecpm|profitableratecpm|exoclick|juicyads|your\s+photos?\s+(?:will|have\s+been)\s+(?:be\s+)?deleted|photos?\s+from\s+\d+\s+years?\s+ago|photos?\s+are\s+about\s+to\s+be|vpn\s+tunnel\s+setup|install\s+a\s+vpn|unable\s+to\s+detect\s+an\s+internet\s+connection|virus\s+(?:has\s+been\s+)?detected|device\s+is\s+(?:heavily\s+)?infected|critical\s+battery\s+damage|call\s+(?:microsoft|apple)\s+support|congratulations[!,.]?\s+you(?:'ve|\s+have)?\s+won)/i;

const BLOCKED_AD_IFRAME_ATTR_RE =
  /(?:\btitle=["']?advertisement["']?|\bclass=["'][^"']*\b(?:adsbygoogle|ad-container|ad-wrapper|ad-banner|ad-slot|ad-overlay|side-ad|mrec-ad|adframe|av-offerwall__modal|av-fixed__modal)\b|\bid=["'](?:google_ads_iframe|div-gpt-ad|adframe|av-offerwall__modal|av-offerwall__wrapper)[^"']*["'])/i;

const BLOCKED_INS_ATTR_RE =
  /\b(?:class=["'][^"']*\badsbygoogle\b|data-ad-slot=|data-ad-client=|data-sellauth-checkout=)/i;

export function isBlockedAdUrl(rawUrl: string): boolean {
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  return BLOCKED_AD_HOST_RE.test(trimmed) || BLOCKED_AD_PATH_RE.test(trimmed);
}

/**
 * Checks whether a /host/:source/* request path points to a blocked ad/tracker/checkout asset.
 */
export function isBlockedUpstreamAsset(source: string, cleanPath: string): boolean {
  if (!cleanPath) return false;
  const pathOnly = cleanPath.split('?')[0].toLowerCase();
  if (source === 'basket' && BLOCKED_AD_PATH_RE.test(pathOnly)) {
    return true;
  }
  return (
    BLOCKED_AD_PATH_RE.test(cleanPath) ||
    /\/(?:adframe|ad-banner|ad_banner|popunder|popads|doubleclick|googlesyndication|gamemonetize|sellauth|bmwguide)(?:\/|\.|$)/i.test(
      pathOnly
    )
  );
}

/**
 * Safe CSS hiding rules targeting strictly ad slots, sponsor banners, offerwall scareware, and checkout overlays.
 * Intentionally avoids loose substring selectors like [class*="ad-"] that break game UIs
 * (e.g. "pad-touch", "load-bar", "head-bar", "read-more").
 */
export const AD_HIDING_CSS = `iframe[src*="ads."],iframe[src*="adsystem"],iframe[src*="googlesyndication"],iframe[src*="doubleclick"],iframe[src*="bmwguide"],iframe[src*="clickadu"],iframe[src*="popads"],iframe[src*="adsterra"],iframe[src*="monetag"],iframe[src*="adframe"],iframe[src*="rev.iq"],iframe[src*="atpnd.com"],iframe[src*="serviceclic"],iframe[src*="quizvana"],iframe[data-src*="bmwguide"],iframe[data-src*="ads."],iframe[title="Advertisement" i],ins.adsbygoogle,.adsbygoogle,.ad-container,.ad-wrapper,.ad-banner,.ad-slot,.ad-overlay,.advertisement,.side-ad,.mrec-ad,#kiwi-tiktok-banner,#kiwi-bookmark-banner,.kiwi-tiktok-banner,.kiwi-bookmark-banner,#av-offerwall__wrapper,#av-offerwall__modal,.av-offerwall__wrapper,.av-offerwall__modal,.av-fixed__modal,.av-loader__wrapper,[id^="av-custom-interstitial"],[class*="av-custom-interstitial"],[class*="av-custom-inter-"],[id^="google_ads_iframe"],[id^="div-gpt-ad"],[data-ad-slot],[data-ad-client],[data-sellauth-checkout]{display:none!important;visibility:hidden!important;pointer-events:none!important;width:0!important;height:0!important;max-width:0!important;max-height:0!important;overflow:hidden!important;}`;

/**
 * Strips known ad/tracker/scareware scripts (including data-r obfuscated XOR loaders),
 * ad iframes, meta redirects, dangerous sandbox tokens, and ad preconnect links from HTML documents.
 */
export function stripAdsAndScarewareFromHtml(html: string): string {
  let out = String(html || '');

  // Strip frame-blocking & redirect meta tags
  out = out.replace(
    /<meta\b[^>]*\bhttp-equiv\s*=\s*["']?(?:X-Frame-Options|Content-Security-Policy|refresh)["']?[^>]*>/gi,
    ''
  );

  // Neutralize PlayTab inline popFrame ad URL
  out = out.replace(/"popFrame"\s*:\s*"[^"]*"/gi, '"popFrame":""');

  // Strip <script src="..."> / <script data-r="..."> / obfuscated XOR ad injector & tracker scripts
  out = out.replace(
    /<script\b([^>]*)>(?:(?!<\/script>)[\s\S])*?<\/script>/gi,
    (fullMatch, attrs: string) => {
      // Strip freebuisness / gn-math obfuscated XOR ad loader tags (<script data-r="...">)
      if (/\bdata-r\s*=/i.test(attrs)) {
        return '';
      }
      const srcMatch =
        attrs.match(/\b(?:src|data-src)\s*=\s*["']([^"']+)["']/i) ||
        attrs.match(/\b(?:src|data-src)\s*=\s*([^\s>]+)/i);
      if (srcMatch && isBlockedAdUrl(srcMatch[1])) {
        return '';
      }
      // Inspect inline body when script has no src attribute
      if (!srcMatch) {
        const bodyStart = fullMatch.indexOf('>') + 1;
        const bodyEnd = fullMatch.lastIndexOf('<');
        const body = bodyEnd > bodyStart ? fullMatch.slice(bodyStart, bodyEnd) : '';
        if (body && BLOCKED_INLINE_SCRIPT_RE.test(body)) {
          if (body.length < 25000) {
            return '';
          }
        }
      }
      return fullMatch;
    }
  );

  // Strip ad/scareware <iframe> embeds
  out = out.replace(
    /<iframe\b([^>]*)>(?:(?!<\/iframe>)[\s\S])*?<\/iframe>|<iframe\b([^>]*)\/>/gi,
    (fullMatch, attrs1?: string, attrs2?: string) => {
      const attrs = attrs1 || attrs2 || '';
      const srcMatch =
        attrs.match(/\b(?:src|data-src)\s*=\s*["']([^"']+)["']/i) ||
        attrs.match(/\b(?:src|data-src)\s*=\s*([^\s>]+)/i);
      if ((srcMatch && isBlockedAdUrl(srcMatch[1])) || BLOCKED_AD_IFRAME_ATTR_RE.test(attrs)) {
        return '';
      }
      // Harden remaining iframes: remove popup, modal, and top-navigation sandbox permissions
      return fullMatch.replace(/\bsandbox\s*=\s*(["'])([^"']*)\1/gi, (_m, q: string, val: string) => {
        const safeTokens = val
          .split(/\s+/)
          .filter(
            (t) =>
              t &&
              !/^(?:allow-popups|allow-popups-to-escape-sandbox|allow-top-navigation|allow-top-navigation-by-user-activation|allow-modals|allow-downloads)$/i.test(
                t
              )
          );
        return `sandbox=${q}${safeTokens.join(' ')}${q}`;
      });
    }
  );

  // Strip <ins class="adsbygoogle"> and explicit ad slot containers
  out = out.replace(/<ins\b([^>]*)>(?:(?!<\/ins>)[\s\S])*?<\/ins>/gi, (fullMatch, attrs: string) =>
    BLOCKED_INS_ATTR_RE.test(attrs) ? '' : fullMatch
  );

  // Strip <link> tags (preload/preconnect/dns-prefetch/stylesheet) pointing to ad/checkout/tracker hosts
  out = out.replace(/<link\b([^>]*)>/gi, (fullMatch, attrs: string) => {
    const hrefMatch =
      attrs.match(/\bhref\s*=\s*["']([^"']+)["']/i) ||
      attrs.match(/\bhref\s*=\s*([^\s>]+)/i);
    if (hrefMatch && isBlockedAdUrl(hrefMatch[1])) {
      return '';
    }
    return fullMatch;
  });

  // Neutralize inline <a href="javascript:..."> or ad-network redirect links
  out = out.replace(/<a\b([^>]*)>/gi, (fullMatch, attrs: string) => {
    const hrefMatch = attrs.match(/\bhref\s*=\s*["']([^"']+)["']/i);
    if (hrefMatch && (BLOCKED_AD_HOST_RE.test(hrefMatch[1]) || /^\s*javascript:/i.test(hrefMatch[1]))) {
      return fullMatch
        .replace(/\bhref\s*=\s*["'][^"']*["']/i, 'href="#"')
        .replace(/\btarget\s*=\s*["'][^"']*["']/i, '');
    }
    return fullMatch;
  });

  return out;
}

/**
 * Generates an inline JS shield injected FIRST in <head> of embedded games/HTML files.
 * - Blocks pop-ups, scareware alert/confirm/prompt/beforeunload traps, push notification spam,
 *   and rogue service workers.
 * - Intercepts dynamic ad/tracker script/iframe/fetch/XHR/beacon injections.
 * - Sanitizes fetched HTML responses (e.g. PlayTab Big Picture fetching freebuisness/gn-math HTML)
 *   and recursively propagates the full guard into child iframes (contentDocument.write & srcdoc),
 *   stripping obfuscated data-r scareware scripts before any child document runs.
 */
export function buildPopupAndScarewareGuardJs(): string {
  const hostSource = BLOCKED_AD_HOST_RE.source;
  const pathSource = BLOCKED_AD_PATH_RE.source;
  const inlineSource = BLOCKED_INLINE_SCRIPT_RE.source;
  return `(function __smGuardInit(){
if(window.__smGuardInstalled)return;
window.__smGuardInstalled=true;
var AD_HOST_RE=new RegExp(${JSON.stringify(hostSource)},"i");
var AD_PATH_RE=new RegExp(${JSON.stringify(pathSource)},"i");
var INLINE_RE=new RegExp(${JSON.stringify(inlineSource)},"i");
var AD_CSS=${JSON.stringify(AD_HIDING_CSS)};
var SCARE_RE=/(?:your\\s+photos?\\s+(?:will|have\\s+been)\\s+(?:be\\s+)?deleted|photos?\\s+from\\s+\\d+\\s+years?\\s+ago|photos?\\s+are\\s+about\\s+to\\s+be|permanently\\s+deleted|final\\s+warning|vpn\\s+tunnel\\s+setup|install\\s+a\\s+vpn|unable\\s+to\\s+detect\\s+an\\s+internet\\s+connection|virus\\s+(?:has\\s+been\\s+)?detected|device\\s+is\\s+(?:heavily\\s+)?infected|system\\s+warning|critical\\s+battery\\s+damage|call\\s+(?:microsoft|apple)\\s+support|claim\\s+your\\s+prize|congratulations[!,.]?\\s+you(?:'ve|\\s+have)?\\s+won|fake\\s+antivirus|update\\s+(?:your\\s+)?flash\\s+player)/i;
var AD_EL_SEL='ins.adsbygoogle,.adsbygoogle,.ad-container,.ad-wrapper,.ad-banner,.ad-slot,.ad-overlay,.advertisement,.side-ad,.mrec-ad,#kiwi-tiktok-banner,#kiwi-bookmark-banner,.kiwi-tiktok-banner,.kiwi-bookmark-banner,#av-offerwall__wrapper,#av-offerwall__modal,.av-offerwall__wrapper,.av-offerwall__modal,.av-fixed__modal,.av-loader__wrapper,[id^="av-custom-interstitial"],[class*="av-custom-interstitial"],[class*="av-custom-inter-"],[id^="google_ads_iframe"],[id^="div-gpt-ad"],[data-ad-slot],[data-ad-client],[data-sellauth-checkout],iframe[title="Advertisement" i]';
var END_SCRIPT="</scr"+"ipt>";
var SCRIPT_TAG_RE=new RegExp("<script\\\\b([^>]*)>(?:(?!</scr"+"ipt>)[\\\\s\\\\S])*?</scr"+"ipt>","gi");
var IFRAME_TAG_RE=new RegExp("<iframe\\\\b([^>]*)>(?:(?!</ifra"+"me>)[\\\\s\\\\S])*?</ifra"+"me>|<iframe\\\\b([^>]*)/>","gi");
var META_BLOCK_RE=/<meta\\b[^>]*\\bhttp-equiv\\s*=\\s*["']?(?:X-Frame-Options|Content-Security-Policy|refresh)["']?[^>]*>/gi;
var LINK_TAG_RE=/<link\\b([^>]*)>/gi;
var GUARD_SNIPPET='<style data-studymath-ads="1">'+AD_CSS+'</st'+'yle><script data-studymath-shim="1">('+__smGuardInit.toString()+')();'+END_SCRIPT;
function isBlocked(u){if(typeof u!=="string")return false;var s=u.trim();if(!s)return false;return AD_HOST_RE.test(s)||AD_PATH_RE.test(s);}
function sanitizeHtmlDoc(raw,injectChildGuard){
  if(typeof raw!=="string"||!raw)return raw;
  var out=raw.replace(META_BLOCK_RE,"").replace(/"popFrame"\\s*:\\s*"[^"]*"/gi,'"popFrame":""');
  out=out.replace(SCRIPT_TAG_RE,function(full,attrs){
    if(/\\bdata-r\\s*=/i.test(attrs))return "";
    var sm=attrs.match(/\\b(?:src|data-src)\\s*=\\s*["']([^"']+)["']/i)||attrs.match(/\\b(?:src|data-src)\\s*=\\s*([^\\s>]+)/i);
    if(sm&&isBlocked(sm[1]))return "";
    if(!sm){
      var bs=full.indexOf(">")+1,be=full.lastIndexOf("<");
      var body=be>bs?full.slice(bs,be):"";
      if(body&&body.length<25000&&INLINE_RE.test(body))return "";
    }
    return full;
  });
  out=out.replace(IFRAME_TAG_RE,function(full,a1,a2){
    var attrs=a1||a2||"";
    var sm=attrs.match(/\\b(?:src|data-src)\\s*=\\s*["']([^"']+)["']/i)||attrs.match(/\\b(?:src|data-src)\\s*=\\s*([^\\s>]+)/i);
    if((sm&&isBlocked(sm[1]))||/\\btitle=["']?advertisement["']?|av-offerwall|av-fixed__modal/i.test(attrs))return "";
    return full.replace(/\\bsandbox\\s*=\\s*(["'])([^"']*)\\1/gi,function(_m,q,val){
      var keep=val.split(/\\s+/).filter(function(t){return t&&!/^(?:allow-popups|allow-popups-to-escape-sandbox|allow-top-navigation|allow-top-navigation-by-user-activation|allow-modals|allow-downloads)$/i.test(t);});
      return "sandbox="+q+keep.join(" ")+q;
    });
  });
  out=out.replace(LINK_TAG_RE,function(full,attrs){
    var hm=attrs.match(/\\bhref\\s*=\\s*["']([^"']+)["']/i)||attrs.match(/\\bhref\\s*=\\s*([^\\s>]+)/i);
    if(hm&&isBlocked(hm[1]))return "";
    return full;
  });
  if(injectChildGuard&&out.indexOf("data-studymath-shim")<0){
    if(/<head\\b[^>]*>/i.test(out))out=out.replace(/<head\\b[^>]*>/i,function(m){return m+GUARD_SNIPPET;});
    else if(/<html\\b[^>]*>/i.test(out))out=out.replace(/<html\\b[^>]*>/i,function(m){return m+"<head>"+GUARD_SNIPPET+"</head>";});
    else out=GUARD_SNIPPET+out;
  }
  return out;
}
function lockFn(obj,prop,fn){try{Object.defineProperty(obj,prop,{value:fn,writable:false,configurable:false});}catch(e){try{obj[prop]=fn;}catch(e2){}}}
lockFn(window,"open",function(){return null;});
lockFn(window,"alert",function(){return undefined;});
lockFn(window,"confirm",function(){return false;});
lockFn(window,"prompt",function(){return null;});
lockFn(window,"showModalDialog",function(){return null;});
try{Object.defineProperty(window,"onbeforeunload",{get:function(){return null;},set:function(){},configurable:false});}catch(e){}
try{
  var origAddEv=EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener=function(type,listener,options){
    if(type==="beforeunload"||type==="unload"){return;}
    return origAddEv.call(this,type,listener,options);
  };
}catch(e){}
try{
  if(window.Notification){
    Object.defineProperty(window.Notification,"permission",{get:function(){return "denied";},configurable:false});
    lockFn(window.Notification,"requestPermission",function(cb){if(typeof cb==="function"){try{cb("denied");}catch(e){}}return Promise.resolve("denied");});
  }
}catch(e){}
try{
  if(navigator&&navigator.serviceWorker){
    lockFn(navigator.serviceWorker,"register",function(){return Promise.reject(new Error("Service worker blocked"));});
  }
}catch(e){}
try{
  function wrapDocWrite(doc){
    if(!doc||doc.__smWriteWrapped)return;
    doc.__smWriteWrapped=true;
    var origOpen=typeof doc.open==="function"?doc.open.bind(doc):null;
    var origW=doc.write.bind(doc);
    var origWL=doc.writeln.bind(doc);
    function safeW(orig,args){
      var joined="";
      for(var i=0;i<args.length;i++)joined+=String(args[i]||"");
      if(AD_HOST_RE.test(joined)||AD_PATH_RE.test(joined)||SCARE_RE.test(joined)||/\\bdata-r\\s*=|xa0f20fba9693cbb2c66516f1/i.test(joined)){
        if(/<(?:!doctype|html|head|body)\\b/i.test(joined)){
          return orig(sanitizeHtmlDoc(joined,true));
        }
        return;
      }
      if(/<(?:!doctype|html|head)\\b/i.test(joined)&&/<script\\b/i.test(joined)){
        return orig(sanitizeHtmlDoc(joined,true));
      }
      return orig(joined);
    }
    try{
      if(origOpen){
        doc.open=function(){
          var res=origOpen.apply(null,arguments);
          try{doc.__smWriteWrapped=false;wrapDocWrite(doc);}catch(e){}
          if(res&&res!==doc){try{wrapDocWrite(res);}catch(e){}}
          return res;
        };
      }
      doc.write=function(){return safeW(origW,arguments);};
      doc.writeln=function(){return safeW(origWL,arguments);};
    }catch(e){}
  }
  wrapDocWrite(document);
  var cdDesc=Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype,"contentDocument");
  if(cdDesc&&cdDesc.get){
    Object.defineProperty(HTMLIFrameElement.prototype,"contentDocument",{
      get:function(){
        var d=cdDesc.get.call(this);
        try{if(d){wrapDocWrite(d);}}catch(e){}
        return d;
      },
      configurable:true
    });
  }
  var cwDesc=Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype,"contentWindow");
  if(cwDesc&&cwDesc.get){
    Object.defineProperty(HTMLIFrameElement.prototype,"contentWindow",{
      get:function(){
        var w=cwDesc.get.call(this);
        try{if(w&&w.document){wrapDocWrite(w.document);}}catch(e){}
        return w;
      },
      configurable:true
    });
  }
  var srcdocDesc=Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype,"srcdoc");
  if(srcdocDesc&&srcdocDesc.set&&srcdocDesc.get){
    Object.defineProperty(HTMLIFrameElement.prototype,"srcdoc",{
      get:function(){return srcdocDesc.get.call(this);},
      set:function(v){srcdocDesc.set.call(this,typeof v==="string"?sanitizeHtmlDoc(v,true):v);},
      configurable:true
    });
  }
}catch(e){}
try{
  if(typeof Response!=="undefined"&&Response.prototype&&typeof Response.prototype.text==="function"){
    var origRespText=Response.prototype.text;
    Response.prototype.text=function(){
      var resp=this;
      return origRespText.call(this).then(function(txt){
        try{
          var u=String(resp&&resp.url||"");
          var ct=String(resp&&resp.headers&&resp.headers.get&&resp.headers.get("content-type")||"");
          if(typeof txt==="string"&&(ct.indexOf("html")>-1||/\\.(?:html?|xhtml)(?:[?#]|$)/i.test(u)||u.indexOf("/freebuisness/")>-1)){
            if(/<(?:!doctype|html|head|body|script|iframe)\\b/i.test(txt)){
              return sanitizeHtmlDoc(txt,true);
            }
          }
        }catch(e){}
        return txt;
      });
    };
  }
}catch(e){}
try{
  var origSetAttr=Element.prototype.setAttribute;
  Element.prototype.setAttribute=function(k,v){
    var key=String(k||"").toLowerCase();
    if((key==="src"||key==="data-src"||key==="href")&&typeof v==="string"){
      if(isBlocked(v)||/^\\s*javascript:/i.test(v))return;
    }
    if(key==="srcdoc"&&typeof v==="string"){
      v=sanitizeHtmlDoc(v,true);
    }
    if(key==="sandbox"&&typeof v==="string"&&this.tagName==="IFRAME"){
      v=v.split(/\\s+/).filter(function(t){return t&&!/^(?:allow-popups|allow-popups-to-escape-sandbox|allow-top-navigation|allow-top-navigation-by-user-activation|allow-modals|allow-downloads)$/i.test(t);}).join(" ");
    }
    return origSetAttr.call(this,k,v);
  };
  function guardProp(proto,prop){
    try{
      var desc=Object.getOwnPropertyDescriptor(proto,prop);
      if(desc&&desc.set&&desc.get){
        Object.defineProperty(proto,prop,{
          get:function(){return desc.get.call(this);},
          set:function(v){if(typeof v==="string"&&(isBlocked(v)||/^\\s*javascript:/i.test(v)))return;desc.set.call(this,v);},
          configurable:true
        });
      }
    }catch(e){}
  }
  guardProp(HTMLScriptElement.prototype,"src");
  guardProp(HTMLIFrameElement.prototype,"src");
  guardProp(HTMLLinkElement.prototype,"href");
  var origFetch=window.fetch;
  if(typeof origFetch==="function"){
    window.fetch=function(input,init){
      var u=typeof input==="string"?input:(input&&typeof input.url==="string"?input.url:"");
      if(isBlocked(u)){return Promise.resolve(new Response("",{status:204,statusText:"Blocked"}));}
      return origFetch.call(this,input,init);
    };
  }
  var origXhrOpen=XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open=function(method,url){
    if(typeof url==="string"&&isBlocked(url)){this.__smBlocked=true;return;}
    this.__smBlocked=false;
    return origXhrOpen.apply(this,arguments);
  };
  var origXhrSend=XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send=function(){
    if(this.__smBlocked){try{this.abort();}catch(e){}return;}
    return origXhrSend.apply(this,arguments);
  };
  if(navigator&&typeof navigator.sendBeacon==="function"){
    var origBeacon=navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon=function(url,data){if(typeof url==="string"&&isBlocked(url))return true;return origBeacon(url,data);};
  }
}catch(e){}
try{
  document.addEventListener("click",function(e){
    var t=e.target;
    while(t&&t!==document.body){
      if(t.tagName==="A"){
        var href=t.getAttribute("href")||"";
        var tgt=t.getAttribute("target")||"";
        if(isBlocked(href)||/^\\s*javascript:/i.test(href)||tgt==="_blank"||(/^(?:https?:)?\\/\\//i.test(href)&&href.indexOf(location.origin)<0&&href.indexOf("/host/")<0)){
          e.preventDefault();e.stopPropagation();return false;
        }
      }
      t=t.parentElement;
    }
  },true);
  document.addEventListener("submit",function(e){
    var f=e.target;
    if(f&&f.tagName==="FORM"){
      var act=f.getAttribute("action")||"";
      if(isBlocked(act)||(f.getAttribute("target")||"")==="_blank"){e.preventDefault();e.stopPropagation();return false;}
    }
  },true);
}catch(e){}
try{
  var noop=function(){};
  var noopP=function(){return Promise.resolve();};
  if(!window.showAdOnClick)window.showAdOnClick=noop;
  if(!window.gtag)window.gtag=noop;
  if(!window.twq)window.twq=noop;
  if(!window.fbq)window.fbq=noop;
  if(!window.ym)window.ym=noop;
  if(!window.adsbygoogle)window.adsbygoogle={push:noop};
  if(!window.googletag)window.googletag={cmd:[],pubads:function(){return{addEventListener:noop,enableSingleRequest:noop,refresh:noop};},enableServices:noop,defineSlot:function(){return{addService:function(){return this;}};},display:noop};
  if(!window.sdk)window.sdk={showBanner:noopP,showRewarded:noopP,showInterstitial:noopP};
  if(!window.YaGames){
    window.YaGames={init:function(){return Promise.resolve({
      getPlayer:function(){return Promise.resolve({getMode:function(){return "lite";},getName:function(){return "Player";},getPhoto:function(){return "";},getData:function(){return Promise.resolve({});},setData:noopP,getStats:function(){return Promise.resolve({});},setStats:noopP});},
      getPayments:function(){return Promise.resolve({getCatalog:function(){return Promise.resolve([]);},getPurchases:function(){return Promise.resolve([]);},purchase:function(){return Promise.reject();}});},
      getLeaderboards:function(){return Promise.resolve({getLeaderboardEntries:function(){return Promise.resolve({entries:[]});},setLeaderboardScore:noopP});},
      adv:{showFullscreenAdv:function(o){if(o&&o.callbacks){if(o.callbacks.onOpen)o.callbacks.onOpen();if(o.callbacks.onClose)o.callbacks.onClose(false);}},showRewardedVideo:function(o){if(o&&o.callbacks){if(o.callbacks.onClose)o.callbacks.onClose(false);}},getBannerAdvStatus:function(){return Promise.resolve({stickyAdvIsShowing:false});},showBannerAdv:noopP,hideBannerAdv:noopP},
      features:{LoadingAPI:{ready:noop},GameplayAPI:{start:noop,stop:noop}},
      environment:{i18n:{lang:"en",tld:"com"},app:{id:""}},
      feedback:{canReview:function(){return Promise.resolve({value:false});}}
    });}};
  }
}catch(e){}
function cleanNode(node){
  if(!node||node.nodeType!==1)return;
  var tag=node.tagName;
  if(tag==="SCRIPT"||tag==="IFRAME"||tag==="EMBED"||tag==="OBJECT"||tag==="LINK"){
    var u=node.getAttribute("src")||node.getAttribute("data-src")||node.getAttribute("href")||"";
    if(isBlocked(u)||(tag==="SCRIPT"&&node.hasAttribute&&node.hasAttribute("data-r"))){try{node.remove();}catch(e){}return;}
  }
  if(node.matches&&node.matches(AD_EL_SEL)){try{node.remove();}catch(e){}return;}
  if(tag==="DIV"||tag==="DIALOG"||tag==="SECTION"){
    var isFixed=node.style&&(node.style.position==="fixed"||Number(node.style.zIndex)>=9999);
    if(!isFixed&&typeof getComputedStyle==="function"){try{var cs=getComputedStyle(node);isFixed=cs.position==="fixed"||Number(cs.zIndex)>=9999;}catch(e){}}
    if(isFixed||tag==="DIALOG"){
      var txt=(node.innerText||node.textContent||"").slice(0,800);
      if(SCARE_RE.test(txt)){try{node.remove();}catch(e){}return;}
    }
  }
  if(node.querySelectorAll){
    var els=node.querySelectorAll('script,iframe,embed,object,link,'+AD_EL_SEL);
    for(var i=0;i<els.length;i++){
      var el=els[i];
      if(el.matches&&el.matches(AD_EL_SEL)){try{el.remove();}catch(e){}continue;}
      var eu=el.getAttribute("src")||el.getAttribute("data-src")||el.getAttribute("href")||"";
      if(isBlocked(eu)||(el.tagName==="SCRIPT"&&el.hasAttribute&&el.hasAttribute("data-r"))){try{el.remove();}catch(e){}}
    }
  }
}
function startObserver(){
  cleanNode(document.documentElement);
  try{
    var mo=new MutationObserver(function(muts){
      for(var i=0;i<muts.length;i++){
        var added=muts[i].addedNodes;
        for(var j=0;j<added.length;j++){cleanNode(added[j]);}
      }
    });
    mo.observe(document.documentElement,{childList:true,subtree:true});
  }catch(e){}
}
if(document.documentElement){startObserver();}else{document.addEventListener("DOMContentLoaded",startObserver);}
})();`;
}
