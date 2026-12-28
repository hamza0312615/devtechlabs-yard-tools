"use strict";
(function () {
  /* Pure calculation core (canonical units: sq ft, US gallons).
     Exported for Node spot-checks; the browser code below feeds it. */
  function buyImperial(gallons) {
    var pints = gallons > 0 ? Math.ceil(gallons * 8 - 1e-9) : 0;
    return {
      gallons: Math.floor(pints / 8),
      quarts: Math.floor((pints % 8) / 2),
      pints: pints % 2,
      totalGallons: pints / 8
    };
  }
  function buyMetric(litres) {
    var halfUnits = litres > 0 ? Math.ceil(litres * 2 - 1e-9) : 0;
    var sizes = [5, 2.5, 1, 0.5], tins = [], left = halfUnits;
    sizes.forEach(function (size) {
      var units = size * 2, count = Math.floor(left / units);
      if (count > 0) tins.push({ count: count, size: size });
      left -= count * units;
    });
    return { tins: tins, totalLitres: halfUnits / 2 };
  }
  function computePaint(o) {
    var grossSqFt = o.mode === "area"
      ? o.wallAreaSqFt
      : 2 * (o.lengthFt + o.widthFt) * o.heightFt + (o.ceiling ? o.lengthFt * o.widthFt : 0);
    var openingsSqFt = o.doors * o.doorWidthFt * o.doorHeightFt +
      o.windows * o.windowWidthFt * o.windowHeightFt;
    var paintableSqFt = Math.max(0, grossSqFt - openingsSqFt);
    var extra = 1 + Math.max(0, o.extraPct || 0) / 100;
    var perCoatGallons = o.coverageSqFtPerGal > 0 ? paintableSqFt / o.coverageSqFtPerGal : 0;
    var totalGallons = perCoatGallons * o.coats * extra;
    var primerGallons = o.primer && o.primerCoverageSqFtPerGal > 0
      ? (paintableSqFt / o.primerCoverageSqFtPerGal) * extra : 0;
    return {
      grossSqFt: grossSqFt, openingsSqFt: openingsSqFt, paintableSqFt: paintableSqFt,
      perCoatGallons: perCoatGallons, totalGallons: totalGallons, primerGallons: primerGallons,
      buy: buyImperial(totalGallons), primerBuy: buyImperial(primerGallons)
    };
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { computePaint: computePaint, buyImperial: buyImperial, buyMetric: buyMetric };
    return;
  }

  var Y = window.YardCalc;
  var FT_PER_M = 3.28084, SQFT_PER_M2 = 10.7639, L_PER_GAL = 3.78541;
  var COV_FACTOR = SQFT_PER_M2 * L_PER_GAL; /* 1 m²/L = 40.75 sq ft/gal */
  var PRESETS = {
    smooth: { imperial: 375, metric: 11 },
    textured: { imperial: 300, metric: 8 },
    primercoat: { imperial: 300, metric: 8 },
    masonry: { imperial: 200, metric: 5 }
  };
  var prevUnits = "imperial";

  function units() { return document.querySelector('input[name="units"]:checked').value; }
  function setVal(id, v, dp) {
    var el = document.getElementById(id);
    if (el && isFinite(v)) el.value = String(Math.round(v * Math.pow(10, dp)) / Math.pow(10, dp));
  }

  /* Convert the numbers already typed when the unit toggle flips,
     so a 12 ft room becomes a 3.66 m room instead of a 12 m room. */
  document.querySelectorAll('input[name="units"]').forEach(function (r) {
    r.addEventListener("change", function () {
      var next = units();
      if (next === prevUnits) return;
      var toMetric = next === "metric";
      ["length", "width", "height", "door-w", "door-h", "win-w", "win-h"].forEach(function (id) {
        var v = Y.num(id);
        if (v > 0) setVal(id, toMetric ? v / FT_PER_M : v * FT_PER_M, 2);
      });
      var area = Y.num("wall-area");
      if (area > 0) setVal("wall-area", toMetric ? area / SQFT_PER_M2 : area * SQFT_PER_M2, 1);
      var preset = document.getElementById("coverage-preset").value;
      if (PRESETS[preset]) {
        setVal("coverage", PRESETS[preset][next], toMetric ? 1 : 0);
      } else {
        var cov = Y.num("coverage");
        if (cov > 0) setVal("coverage", toMetric ? cov / COV_FACTOR : cov * COV_FACTOR, toMetric ? 1 : 0);
      }
      var pcov = Y.num("primer-coverage");
      if (pcov > 0) setVal("primer-coverage", toMetric ? pcov / COV_FACTOR : pcov * COV_FACTOR, toMetric ? 1 : 0);
      var price = Y.num("price");
      if (price > 0) setVal("price", toMetric ? price / L_PER_GAL : price * L_PER_GAL, 2);
      prevUnits = next;
    });
  });

  /* A preset fills the coverage box; typing your own tin figure switches to Custom. */
  document.getElementById("coverage-preset").addEventListener("change", function () {
    var preset = PRESETS[this.value];
    if (preset) setVal("coverage", preset[units()], units() === "metric" ? 1 : 0);
  });
  document.getElementById("coverage").addEventListener("input", function () {
    document.getElementById("coverage-preset").value = "custom";
  });

  function buyTextImperial(buy) {
    var parts = [];
    if (buy.gallons) parts.push(buy.gallons + (buy.gallons === 1 ? " gallon" : " gallons"));
    if (buy.quarts) parts.push(buy.quarts + (buy.quarts === 1 ? " quart" : " quarts"));
    if (buy.pints) parts.push(buy.pints + (buy.pints === 1 ? " pint" : " pints"));
    return parts.length ? parts.join(" + ") : "nothing yet — check your measurements";
  }
  function buyTextMetric(buy) {
    if (!buy.tins.length) return "nothing yet — check your measurements";
    return buy.tins.map(function (t) {
      return t.count + " × " + t.size + " L" + (t.count === 1 ? " tin" : " tins");
    }).join(" + ");
  }

  function calc() {
    var metric = units() === "metric";
    var mode = document.querySelector('input[name="mode"]:checked').value;
    var coats = parseInt(document.querySelector('input[name="coats"]:checked').value, 10);
    var primerOn = document.getElementById("primer").checked;
    document.getElementById("room-fields").hidden = mode !== "room";
    document.getElementById("area-fields").hidden = mode !== "area";
    document.getElementById("primer-fields").hidden = !primerOn;
    document.querySelectorAll("[data-unit-len]").forEach(function (el) { el.textContent = metric ? "metres" : "feet"; });
    document.querySelectorAll("[data-area-unit]").forEach(function (el) { el.textContent = metric ? "m²" : "sq ft"; });
    document.querySelectorAll("[data-cov-unit]").forEach(function (el) { el.textContent = metric ? "m² per litre" : "sq ft per gallon"; });
    document.querySelectorAll("[data-price-unit]").forEach(function (el) { el.textContent = metric ? "litre" : "gallon"; });

    var lenF = metric ? FT_PER_M : 1;
    var r = computePaint({
      mode: mode,
      lengthFt: Y.num("length") * lenF, widthFt: Y.num("width") * lenF, heightFt: Y.num("height") * lenF,
      ceiling: document.getElementById("ceiling").checked,
      wallAreaSqFt: Y.num("wall-area") * (metric ? SQFT_PER_M2 : 1),
      doors: Math.max(0, Y.num("doors")), doorWidthFt: Y.num("door-w") * lenF, doorHeightFt: Y.num("door-h") * lenF,
      windows: Math.max(0, Y.num("windows")), windowWidthFt: Y.num("win-w") * lenF, windowHeightFt: Y.num("win-h") * lenF,
      coats: coats,
      coverageSqFtPerGal: Y.num("coverage") * (metric ? COV_FACTOR : 1),
      primer: primerOn,
      primerCoverageSqFtPerGal: Y.num("primer-coverage") * (metric ? COV_FACTOR : 1),
      extraPct: Y.num("extra")
    });

    var areaDisp = metric ? r.paintableSqFt / SQFT_PER_M2 : r.paintableSqFt;
    var areaUnit = metric ? "m²" : "sq ft";
    var perCoatDisp = metric ? r.perCoatGallons * L_PER_GAL : r.perCoatGallons;
    var totalDisp = metric ? r.totalGallons * L_PER_GAL : r.totalGallons;
    var volUnit = metric ? "L" : "gal";
    var metricBuy = buyMetric(r.totalGallons * L_PER_GAL);
    var primerBuyMetric = buyMetric(r.primerGallons * L_PER_GAL);
    var buyLine = metric ? buyTextMetric(metricBuy) : buyTextImperial(r.buy);
    var primerLine = metric ? buyTextMetric(primerBuyMetric) : buyTextImperial(r.primerBuy);
    var boughtDisp = metric ? metricBuy.totalLitres : r.buy.totalGallons;
    var leftover = Math.max(0, boughtDisp - totalDisp);
    var leftoverText = metric
      ? Y.fmt(leftover * 1000, 0) + " ml"
      : Y.fmt(leftover * 128, 0) + " fl oz";

    document.getElementById("r-buy").textContent = buyLine;
    document.getElementById("r-buy-sub").textContent = r.totalGallons > 0
      ? "Exact need " + Y.fmt(totalDisp, 2) + " " + volUnit + " for " + coats + (coats === 1 ? " coat" : " coats") +
        " — rounded up to whole tins, leaving about " + leftoverText + " for touch-ups."
      : "Enter a room size or wall area to see how much to buy.";
    document.getElementById("r-area").textContent = Y.fmt(areaDisp, metric ? 1 : 0) + " " + areaUnit;
    document.getElementById("r-percoat").textContent = Y.fmt(perCoatDisp, 2) + " " + volUnit;
    document.getElementById("r-total").textContent = Y.fmt(totalDisp, 2) + " " + volUnit;
    document.getElementById("r-primer-stat").hidden = !primerOn;
    if (primerOn) {
      document.getElementById("r-primer").textContent =
        Y.fmt(metric ? r.primerGallons * L_PER_GAL : r.primerGallons, 2) + " " + volUnit;
    }
    document.getElementById("r-assump").textContent =
      "Assumes " + Y.num("coverage") + " " + (metric ? "m²/L" : "sq ft/gal") + " per coat (typical — check your tin), " +
      coats + (coats === 1 ? " coat" : " coats") +
      (Y.num("extra") > 0 ? ", +" + Y.num("extra") + "% extra" : "") +
      ", after subtracting " + Y.num("doors") + (Y.num("doors") === 1 ? " door" : " doors") +
      " and " + Y.num("windows") + (Y.num("windows") === 1 ? " window" : " windows") + "." +
      (primerOn ? " Primer: 1 coat, buy " + primerLine + "." : "");

    var price = Y.num("price"), currency = document.getElementById("currency").value;
    var cost = boughtDisp * price;
    var verdict = document.getElementById("r-cost");
    if (price > 0 && r.totalGallons > 0) {
      verdict.innerHTML = "Estimated paint cost at your price: <strong>" + currency +
        Y.fmt(cost, 2) + "</strong> (" + Y.fmt(boughtDisp, metric ? 1 : 2) + " " + volUnit + " bought × " +
        currency + Y.fmt(price, 2) + " per " + (metric ? "litre" : "gallon") + "). " +
        "Small tins usually cost more per " + volUnit + ", and primer, rollers and tape are not included.";
    } else {
      verdict.textContent = "Add your local price per " + (metric ? "litre" : "gallon") +
        " above for a cost estimate — we never invent prices for you.";
    }

    var sizeDesc = mode === "room"
      ? Y.num("length") + " × " + Y.num("width") + (metric ? " m" : " ft") + " room, " +
        Y.num("height") + (metric ? " m" : " ft") + " walls" +
        (document.getElementById("ceiling").checked ? " + ceiling" : "")
      : Y.num("wall-area") + " " + areaUnit + " of wall";
    var lines = [
      "PAINT SHOPPING LIST — yard.devtechlabs.xyz",
      sizeDesc + " = " + Y.fmt(areaDisp, metric ? 1 : 0) + " " + areaUnit + " to paint (after " +
        Y.num("doors") + " door(s), " + Y.num("windows") + " window(s))",
      "Coats: " + coats + " · Coverage assumed: " + Y.num("coverage") + " " +
        (metric ? "m²/L" : "sq ft/gal") + " per coat (typical — check your tin)" +
        (Y.num("extra") > 0 ? " · +" + Y.num("extra") + "% extra" : ""),
      "Paint needed: " + Y.fmt(perCoatDisp, 2) + " " + volUnit + " per coat, " +
        Y.fmt(totalDisp, 2) + " " + volUnit + " total",
      "Buy: " + buyLine
    ];
    if (primerOn) {
      lines.push("Primer (1 coat): " + Y.fmt(metric ? r.primerGallons * L_PER_GAL : r.primerGallons, 2) +
        " " + volUnit + " needed → buy " + primerLine);
    }
    if (price > 0 && r.totalGallons > 0) {
      lines.push("Estimated paint cost at your price: " + currency + Y.fmt(cost, 2) + " (primer and supplies not included)");
    }
    lines.push("Tip: buy all tins from the same batch/tint, and keep the leftover labelled for touch-ups.");
    document.getElementById("shopping-list").textContent = lines.join("\n");
  }

  Y.bind(["length", "width", "height", "wall-area", "ceiling", "doors", "door-w", "door-h",
    "windows", "win-w", "win-h", "coverage", "coverage-preset", "primer", "primer-coverage",
    "extra", "price", "currency"], calc);
  Y.wireShop();
})();
