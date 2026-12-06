(function (m, e, t, r, i, k, a) {
  m[i] =
    m[i] ||
    function () {
      (m[i].a = m[i].a || []).push(arguments);
    };
  m[i].l = 1 * new Date();
  for (var j = 0; j < document.scripts.length; j++) {
    if (document.scripts[j].src === r) return;
  }
  (k = e.createElement(t)),
    (a = e.getElementsByTagName(t)[0]),
    (k.async = 1),
    (k.src = r),
    a.parentNode.insertBefore(k, a);
})(window, document, "script", "https://mc.yandex.ru/metrika/tag.js?id=114670066", "ym");

var VL_METRIKA_ID = 114670066;

(function initMetrika() {
  var params = {};
  try {
    if (window.vlUtm && typeof window.vlUtm === "object") {
      Object.keys(window.vlUtm).forEach(function (k) {
        params[k] = window.vlUtm[k];
      });
    }
  } catch (e) {
    /* ignore */
  }

  var initOpts = {
    ssr: true,
    webvisor: true,
    clickmap: true,
    referrer: document.referrer,
    url: location.href,
    accurateTrackBounce: true,
    trackLinks: true,
  };
  if (Object.keys(params).length) initOpts.params = params;

  ym(VL_METRIKA_ID, "init", initOpts);
})();

window.vlGoalQueue = window.vlGoalQueue || [];

window.vlGoal = function (name, params) {
  if (!name) return;
  var merged =
    typeof window.vlWithUtm === "function"
      ? window.vlWithUtm(params || {})
      : params || null;
  try {
    if (typeof ym === "function") {
      if (merged && Object.keys(merged).length)
        ym(VL_METRIKA_ID, "reachGoal", name, merged);
      else ym(VL_METRIKA_ID, "reachGoal", name);
    } else {
      window.vlGoalQueue.push([name, merged]);
    }
  } catch (err) {
    /* ignore */
  }
};

(function flushGoalQueue() {
  var q = window.vlGoalQueue || [];
  if (!q.length || typeof ym !== "function") return;
  window.vlGoalQueue = [];
  q.forEach(function (item) {
    var name = item[0];
    var params = item[1];
    if (params && Object.keys(params).length)
      ym(VL_METRIKA_ID, "reachGoal", name, params);
    else ym(VL_METRIKA_ID, "reachGoal", name);
  });
})();

document.addEventListener("click", function (e) {
  var a = e.target.closest("a[data-vl-goal]");
  if (!a) return;
  var name = a.getAttribute("data-vl-goal");
  if (!name) return;
  var params = { href: a.getAttribute("href") || "", from: a.id || "link" };
  if (typeof window.vlGoal === "function") window.vlGoal(name, params);
  else {
    window.vlGoalQueue = window.vlGoalQueue || [];
    window.vlGoalQueue.push([name, params]);
  }
});
