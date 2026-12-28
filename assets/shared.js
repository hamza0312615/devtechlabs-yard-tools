"use strict";
window.YardCalc = {
  num: function (id) { var el = document.getElementById(id); var v = el ? parseFloat(el.value) : NaN; return isFinite(v) ? v : 0; },
  fmt: function (n, d) { return n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }); },
  money: function (n) { return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); },
  bind: function (ids, fn) {
    ids.forEach(function (id) { var el = document.getElementById(id); if (el) { el.addEventListener("input", fn); el.addEventListener("change", fn); } });
    document.querySelectorAll('input[type="radio"]').forEach(function (r) { r.addEventListener("change", fn); });
    fn();
  },
  wireShop: function () {
    var copy = document.getElementById("copy-list");
    if (copy) copy.addEventListener("click", function () {
      var text = document.getElementById("shopping-list").textContent;
      function done() { copy.textContent = "Copied ✓"; setTimeout(function () { copy.textContent = "Copy shopping list"; }, 2000); }
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(done, function () { fallback(); }); } else { fallback(); }
      function fallback() {
        var ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); done(); } catch (e) { copy.textContent = "Select the list and copy manually"; }
        document.body.removeChild(ta);
      }
    });
    var print = document.getElementById("print-list");
    if (print) print.addEventListener("click", function () { window.print(); });
  }
};
