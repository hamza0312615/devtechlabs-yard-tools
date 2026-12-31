"use strict";
(function () {
  var Y = window.YardCalc;
  // New-lawn seeding rates, lb per 1,000 sq ft (extension ranges; see page sources).
  var GRASSES = {
    "tall-fescue": { name: "Tall fescue", low: 6, high: 8 },
    "kentucky-bluegrass": { name: "Kentucky bluegrass", low: 2, high: 3 },
    "perennial-ryegrass": { name: "Perennial ryegrass", low: 4, high: 5 },
    "fine-fescue": { name: "Fine fescue", low: 4, high: 5 },
    "hulled-bermuda": { name: "Hulled bermuda", low: 0.5, high: 2 },
    "zoysia": { name: "Zoysia", low: 1, high: 2 },
    "centipede": { name: "Centipede", low: 0.25, high: 0.5 },
    "bahia": { name: "Bahia", low: 5, high: 5 }
  };
  var JOBS = {
    "new": { name: "new lawn", factor: 1 },
    "overseed-thin": { name: "overseeding a thin lawn (75% of the new-lawn rate)", factor: 0.75 },
    "overseed-fair": { name: "overseeding a fair lawn (50% of the new-lawn rate)", factor: 0.5 }
  };
  function lb(n) { return Y.fmt(n, n < 10 && n % 1 !== 0 ? 2 : 1).replace(/\.0$/, ""); }
  function range(a, b) { return a === b ? lb(a) : lb(a) + "–" + lb(b); }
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
    var grass = GRASSES[document.getElementById("grass").value] || GRASSES["tall-fescue"];
    var job = JOBS[document.getElementById("job").value] || JOBS["new"];
    var custom = Math.max(0, Y.num("custom-rate"));
    var rateLow = custom > 0 ? custom : grass.low;
    var rateHigh = custom > 0 ? custom : grass.high;
    var germ = Y.num("germination");
    var germApplied = germ > 0 && germ < 100;
    var germFactor = germApplied ? 100 / germ : 1;
    var units = area / 1000;
    var exactLow = units * rateLow * job.factor * germFactor;
    var exactHigh = units * rateHigh * job.factor * germFactor;
    var target = (exactLow + exactHigh) / 2;
    var bagSize = Y.num("bag-size") > 0 ? Y.num("bag-size") : 10;
    var bags = target > 0 ? Math.ceil(target / bagSize - 1e-9) : 0;
    var bagsHigh = exactHigh > 0 ? Math.ceil(exactHigh / bagSize - 1e-9) : 0;
    var leftover = bags * bagSize - target;
    var currency = document.getElementById("currency").value;
    function money(n) { return currency + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
    var priceBag = Math.max(0, Y.num("price-bag"));
    var cost = bags * priceBag;
    var rateUsedLow = rateLow * job.factor * germFactor;
    var rateUsedHigh = rateHigh * job.factor * germFactor;

    document.getElementById("r-buy").textContent = area > 0
      ? "Buy " + bags + " × " + lb(bagSize) + " lb bag" + (bags === 1 ? "" : "s") + " (" + lb(bags * bagSize) + " lb) of " + grass.name.toLowerCase() + " seed"
      : "Enter your lawn measurements above";
    document.getElementById("r-buy-sub").textContent = area > 0
      ? "Exact need for " + Y.fmt(area, 0) + " sq ft, " + job.name + ", is " + range(exactLow, exactHigh) + " lb" +
        (custom > 0 ? " at your bag-label rate of " + lb(custom) + " lb per 1,000 sq ft" : " at " + range(rateLow, rateHigh) + " lb per 1,000 sq ft") +
        (germApplied ? ", adjusted for " + germ + "% germination on the tag" : "") +
        ". Bags above cover the planning target of " + lb(target) + " lb (the middle of the range), leaving about " + lb(leftover) + " lb over."
      : "Exact pounds, bags to buy and leftover will appear here.";
    document.getElementById("r-area").textContent = Y.fmt(area, 0) + " sq ft";
    document.getElementById("r-range").textContent = range(exactLow, exactHigh) + " lb";
    document.getElementById("r-target").textContent = lb(target) + " lb";
    document.getElementById("r-bags").textContent = bags + " bag" + (bags === 1 ? "" : "s");
    document.getElementById("r-leftover").textContent = lb(leftover) + " lb";
    document.getElementById("r-bags-high").textContent = bagsHigh + " bag" + (bagsHigh === 1 ? "" : "s");
    document.getElementById("r-rate").textContent = range(rateUsedLow, rateUsedHigh) + " lb / 1,000 sq ft";
    document.getElementById("r-germ").textContent = germApplied ? germ + "% (÷ " + (germ / 100) + ")" : "Not applied";
    document.getElementById("r-assump").textContent =
      (custom > 0
        ? "Using your bag-label rate of " + lb(custom) + " lb per 1,000 sq ft instead of the generic " + grass.name.toLowerCase() + " range — the label on the seed you actually buy always wins. "
        : "Using the extension range for " + grass.name.toLowerCase() + " (" + range(grass.low, grass.high) + " lb per 1,000 sq ft for a new lawn). If your bag prints a different rate, enter it above and it replaces this range. ") +
      "Overseeding uses " + Math.round(job.factor * 100) + "% of the new-lawn rate. " +
      (germApplied
        ? "Germination adjustment is on: pounds are divided by " + (germ / 100) + " so the live seed matches the target. Do not apply it twice if your label rate already accounts for the tag. "
        : "Germination adjustment is off; add the tag percentage above only if you want a pure-live-seed adjustment. ") +
      "Coated seed weighs more per seed, so follow the coated bag's own rate and coverage.";

    var costEl = document.getElementById("r-cost");
    costEl.innerHTML = priceBag > 0
      ? "Estimated cost: <strong>" + money(cost) + "</strong> (" + bags + " × " + lb(bagSize) + " lb bags at the price you entered, before tax)."
      : "Enter your store's price per bag above to see the cost — we never invent prices for you.";

    var lines = [
      "GRASS SEED SHOPPING LIST — yard.devtechlabs.xyz",
      "Lawn: " + desc + (subtract > 0 ? ", minus " + Y.fmt(subtract, 0) + " sq ft not seeded" : "") + " = " + Y.fmt(area, 0) + " sq ft",
      "Grass: " + grass.name + " — " + job.name,
      "Rate: " + (custom > 0 ? lb(custom) + " lb per 1,000 sq ft (your bag label)" : range(grass.low, grass.high) + " lb per 1,000 sq ft (extension range)") +
        (job.factor !== 1 ? " × " + Math.round(job.factor * 100) + "% for overseeding" : "") +
        (germApplied ? ", germination-adjusted at " + germ + "%" : ""),
      "Exact seed needed: " + range(exactLow, exactHigh) + " lb; planning target " + lb(target) + " lb",
      "Buy: " + bags + " × " + lb(bagSize) + " lb bags (" + lb(bags * bagSize) + " lb total, about " + lb(leftover) + " lb leftover)" +
        (bagsHigh !== bags ? "; " + bagsHigh + " bags would cover the top of the range" : "") +
        (priceBag > 0 ? " ≈ " + money(cost) + " before tax" : ""),
      "Check the bag label rate, germination % and test date before buying — the label wins over any generic rate. St. Augustine is planted from sod or plugs, not seed."
    ];
    document.getElementById("shopping-list").textContent = lines.join("\n");
  }
  Y.bind(["area-mode", "length", "width", "area", "subtract", "grass", "job",
    "custom-rate", "germination", "bag-size", "price-bag", "currency"], calc);
  Y.wireShop();
})();
