// The archived comparison build remains independent of the personal build.
const base = new URL('./', import.meta.url);
const isOriginal = location.pathname.startsWith(base.pathname + 'original/');
const home = document.getElementById('mapScreen');
const language = document.getElementById('tourLanguage');
const settings = document.createElement('div');
settings.className = 'site-settings';
settings.setAttribute('aria-label', '首頁設定');
const version = document.createElement('select');
version.id = 'siteVersion';
version.setAttribute('translate','no');
version.setAttribute('aria-label', '版本切換');
for (const [value, title] of [['personal','我的版本'],['original','原版（儲存點）']]) {
  const option = document.createElement('option');
  option.value = value; option.textContent = title; version.append(option);
}
version.value = isOriginal ? 'original' : 'personal';
version.addEventListener('change', () => {
  const next = new URL(version.value === 'original' ? 'original/' : './', base);
  const params = new URLSearchParams(location.search);
  for (const key of ['venue','lang']) if (params.has(key)) next.searchParams.set(key,params.get(key));
  location.assign(next.href);
});
settings.append(version);
if (language) settings.append(language);
home.append(settings);
const style = document.createElement('style');
style.textContent = `.site-settings{position:fixed;top:20px;right:16px;display:flex;align-items:center;gap:8px;z-index:30;pointer-events:auto}.site-settings select{pointer-events:auto;touch-action:manipulation;position:static!important;inset:auto!important;max-width:160px;min-height:40px;padding:8px;border:1px solid #d8e0dc;border-radius:7px;background:#fff;color:#2e4148;font:14px system-ui,sans-serif}.site-settings #tourLanguage{width:108px}.site-settings #siteVersion{width:156px}@media(max-width:600px){.site-settings{top:8px;right:12px;flex-direction:column;gap:4px}.site-settings select{min-height:32px;padding:4px 7px;font-size:12px}.site-settings #tourLanguage,.site-settings #siteVersion{width:132px}.brand{max-width:calc(100vw - 164px);flex-wrap:wrap}}`;
document.head.append(style);
