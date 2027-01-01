"use strict";
(function () {
  var Y = window.YardCalc;
  function lb(n) { return Y.fmt(n, n < 10 && n % 1 !== 0 ? 2 : 1).replace(/\.0$/, ""); }
  function calc() {
    var mode = document.getElementById("area-mode").value;
    document.getElementById("rect-fields").hidden = mode !== "rect";
    document.getElementById("direct-fields").hidden = mode !== "direct";
    var gross = 0, desc = "";
    if (mode === "rect") {
      var l = Math.max(0, Y.num("length")), w = Math.max(0, Y.num("width"));
      gross = l * w; desc = Y.fmt(l, 0) + " × " + Y.fmt(w, 0) + " ft rectangle";
    } else {
      gross = Math.max(0, Y.num("area")); desc = Y.fmt(gross, 0) + " sq ft entered directly";
    }
    var subtract = Math.min(gross, Math.max(0, Y.num("subtract")));
    var area = Math.max(0, gross - subtract);
    var units = area / 1000;
    var nPct = Math.min(100, Math.max(0, Y.num("npk-n")));
    var pPct = Math.min(100, Math.max(0, Y.num("npk-p")));
    var kPct = Math.min(100, Math.max(0, Y.num("npk-k")));
    var targetN = Math.max(0, Y.num("target-n"));
    var slowPct = Math.min(100, Math.max(0, Y.num("slow-release")));
    var apps = Math.max(1, Math.round(Y.num("applications") || 1));
    var per1000 = nPct > 0 ? targetN / (nPct / 100) : 0;
    var exact = per1000 * units;
    var bagSize = Y.num("bag-size") > 0 ? Y.num("bag-size") : 25;
    var bags = exact > 0 ? Math.ceil(exact / bagSize - 1e-9) : 0;
    var leftover = bags * bagSize - exact;
    var coveragePerBag = per1000 > 0 ? bagSize / per1000 * 1000 : 0;
    var pTotal = exact * pPct / 100, kTotal = exact * kPct / 100;
    var annualExact = exact * apps;
    var annualBags = annualExact > 0 ? Math.ceil(annualExact / bagSize - 1e-9) : 0;
    var currency = document.getElementById("currency").value;
    function money(n) { return currency + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
    var priceBag = Math.max(0, Y.num("price-bag"));
    var cost = bags * priceBag;
    var costPerLbN = priceBag > 0 && bagSize * nPct / 100 > 0 ? priceBag / (bagSize * nPct / 100) : 0;
    var grade = lb(nPct) + "-" + lb(pPct) + "-" + lb(kPct);

    // Spreader calibration check: what a weighed test pass really applied.
    var testArea = Math.max(0, Y.num("test-area"));
    var testUsed = Math.max(0, Y.num("test-used"));
    var actualPer1000 = testArea > 0 ? testUsed / (testArea / 1000) : 0;
    var actualN = actualPer1000 * nPct / 100;
    var offPct = per1000 > 0 && actualPer1000 > 0 ? (actualPer1000 / per1000 - 1) * 100 : 0;
    var adjust = actualPer1000 > 0 ? per1000 / actualPer1000 : 0;

    var warn = "";
    if (targetN > 2) warn = "Warning: " + lb(targetN) + " lb of nitrogen per 1,000 sq ft in one pass is above even the slow-release ceiling. Split it into separate applications weeks apart.";
    else if (targetN > 1 && slowPct <= 50) warn = "Warning: above 1 lb of nitrogen per 1,000 sq ft in one pass, Purdue Extension allows it only when more than half the nitrogen is slow-release. Yours is set to " + lb(slowPct) + "% slow-release — lower the rate or split the feeding.";
    else if (targetN > 1) warn = "Rate check: above 1 lb, but with " + lb(slowPct) + "% slow-release nitrogen this stays inside Purdue's 2 lb ceiling for mostly slow-release products. The bag label still wins.";
    else if (targetN > 0) warn = "Rate check: " + lb(targetN) + " lb of nitrogen per 1,000 sq ft is inside the usual 0.5–1 lb single-feeding range.";
    if (pPct > 0) warn += " This product also applies phosphate: many lawns need none without a soil test showing a deficiency, and some states and cities restrict phosphorus on lawns — check your local rules before spreading.";

    document.getElementById("r-buy").textContent = area > 0 && nPct > 0
      ? "Spread " + lb(exact) + " lb of " + grade + " — buy " + bags + " × " + lb(bagSize) + " lb bag" + (bags === 1 ? "" : "s")
      : "Enter your lawn measurements and the bag numbers above";
    document.getElementById("r-buy-sub").textContent = area > 0 && nPct > 0
      ? "That is " + lb(per1000) + " lb of product per 1,000 sq ft to deliver " + lb(targetN) + " lb of nitrogen per 1,000 sq ft on " + Y.fmt(area, 0) + " sq ft, leaving about " + lb(leftover) + " lb in the bag. For even coverage, spread half (" + lb(exact / 2) + " lb) in one direction and half at right angles to it."
      : "Pounds to spread, bags to buy and leftover will appear here.";
    document.getElementById("r-area").textContent = Y.fmt(area, 0) + " sq ft";
    document.getElementById("r-per1000").textContent = lb(per1000) + " lb / 1,000 sq ft";
    document.getElementById("r-exact").textContent = lb(exact) + " lb";
    document.getElementById("r-bags").textContent = bags + " bag" + (bags === 1 ? "" : "s");
    document.getElementById("r-leftover").textContent = lb(leftover) + " lb";
    document.getElementById("r-coverage").textContent = Y.fmt(coveragePerBag, 0) + " sq ft";
    document.getElementById("r-pk").textContent = lb(pTotal) + " lb P₂O₅ · " + lb(kTotal) + " lb K₂O";
    document.getElementById("r-metric").textContent = lb(per1000 * 4.88243) + " g/m²";
    document.getElementById("r-annual").textContent = lb(annualExact) + " lb (" + annualBags + " bags)";
    document.getElementById("r-warn").textContent = warn;
    document.getElementById("r-calib").textContent = actualPer1000 > 0
      ? "Calibration check: your test pass really applied " + lb(actualPer1000) + " lb of product per 1,000 sq ft = " + lb(actualN) + " lb of nitrogen per 1,000 sq ft, which is " + lb(Math.abs(offPct)) + "% " + (offPct >= 0 ? "over" : "under") + " your target. Multiply your spreader setting by about " + adjust.toFixed(2) + " (settings are not perfectly linear, so re-weigh after adjusting)."
      : "Calibration check: weigh the product before and after spreading a measured test area, enter both numbers above, and this line tells you the rate your spreader really applied.";

    var costEl = document.getElementById("r-cost");
    costEl.innerHTML = priceBag > 0
      ? "Estimated cost: <strong>" + money(cost) + "</strong> (" + bags + " × " + lb(bagSize) + " lb bags at the price you entered, before tax) — that is " + money(costPerLbN) + " per pound of actual nitrogen, the honest way to compare two bags."
      : "Enter your store's price per bag above to see the cost and the cost per pound of nitrogen — we never invent prices for you.";

    var lines = [
      "FERTILIZER SHOPPING LIST — yard.devtechlabs.xyz",
      "Lawn: " + desc + (subtract > 0 ? ", minus " + Y.fmt(subtract, 0) + " sq ft not fertilized" : "") + " = " + Y.fmt(area, 0) + " sq ft",
      "Product: " + grade + " at " + lb(targetN) + " lb nitrogen per 1,000 sq ft (" + lb(slowPct) + "% slow-release)",
      "Spread: " + lb(per1000) + " lb per 1,000 sq ft = " + lb(exact) + " lb total, in two half-rate passes of " + lb(exact / 2) + " lb",
      "Buy: " + bags + " × " + lb(bagSize) + " lb bags (" + lb(bags * bagSize) + " lb total, about " + lb(leftover) + " lb leftover; one bag covers about " + Y.fmt(coveragePerBag, 0) + " sq ft at this rate)" +
        (priceBag > 0 ? " ≈ " + money(cost) + " before tax" : ""),
      "Also applied: " + lb(pTotal) + " lb phosphate (P₂O₅) and " + lb(kTotal) + " lb potash (K₂O) in this feeding",
      "Year plan: " + apps + " feeding" + (apps === 1 ? "" : "s") + " = " + lb(annualExact) + " lb of product (" + annualBags + " bags) and " + lb(targetN * apps) + " lb nitrogen per 1,000 sq ft for the year",
      "Follow the bag label and local fertilizer rules — they win over any calculator. Sweep granules off paths and driveways back onto the lawn."
    ];
    document.getElementById("shopping-list").textContent = lines.join("\n");
  }
  Y.bind(["area-mode", "length", "width", "area", "subtract", "npk-n", "npk-p", "npk-k",
    "target-n", "slow-release", "applications", "bag-size", "price-bag", "currency",
    "test-area", "test-used"], calc);
  Y.wireShop();
})();
