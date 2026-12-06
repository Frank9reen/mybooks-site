(() => {
  const KEYS = [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_content",
    "utm_term",
  ];
  const STORE = "vl-utm";

  const fromUrl = () => {
    const params = new URLSearchParams(location.search);
    const out = {};
    let hit = false;
    KEYS.forEach((k) => {
      const v = params.get(k);
      if (v) {
        out[k] = v;
        hit = true;
      }
    });
    return hit ? out : null;
  };

  const load = () => {
    try {
      const raw = sessionStorage.getItem(STORE);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  };

  const save = (data) => {
    try {
      sessionStorage.setItem(STORE, JSON.stringify(data));
    } catch (_) {
      /* ignore */
    }
  };

  const fresh = fromUrl();
  if (fresh) save(fresh);
  window.vlUtm = fresh || load() || {};

  window.vlWithUtm = (params) => {
    const base = window.vlUtm && typeof window.vlUtm === "object" ? window.vlUtm : {};
    return Object.assign({}, base, params || {});
  };
})();
