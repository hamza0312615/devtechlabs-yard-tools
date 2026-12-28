"use strict";
(function () {
  var Y = window.YardCalc;
  function calc() {
    var mode = document.querySelector('input[name="mode"]:checked').value;
    document.getElementById("bed-fields").hidden = mode !== "bed";
    document.getElementById("area-fields").hidden = mode !== "area";
    var settle = Math.max(0, Y.num("settle")) / 100;
    var cuFt, desc;
    if (mode === "bed") {
      var beds = Math.max(1, Math.round(Y.num("beds") || 1));
      var perBed = Y.num("bed-length") * Y.num("bed-width") * (Y.num("bed-depth") / 12);
      cuFt = perBed * beds * (1 + settle);
      desc = beds + " raised bed" + (beds === 1 ? "" : "s") + ", " + Y.num("bed-length") + " × " + Y.num("bed-width") + " ft, " + Y.num("bed-depth") + " in deep";
      document.getElementById("r-perbed").textContent = Y.fmt(perBed, 1) + " cu ft per bed";
    } else {
      cuFt = Y.num("area") * (Y.num("area-depth") / 12) * (1 + settle);
      desc = Y.fmt(Y.num("area"), 0) + " sq ft at " + Y.num("area-depth") + " in deep";
      document.getElementById("r-perbed").textContent = "—";
    }
    var cuYd = cuFt / 27;
    var bags1 = cuFt > 0 ? Math.ceil(cuFt / 1) : 0;       // 1 cu ft bags
    var bags40 = cuFt > 0 ? Math.ceil(cuFt / 0.75) : 0;   // 40 lb bags, typically ~0.75 cu ft
    var bagPrice = Y.num("bag-price"), bulkPrice = Y.num("bulk-price"), delivery = Y.num("delivery");
    var bagsCost = bags1 * bagPrice;
    var bulkCost = cuYd * bulkPrice + (bulkPrice > 0 ? delivery : 0);
    document.getElementById("r-cuft").textContent = Y.fmt(cuFt, 1) + " cu ft";
    document.getElementById("r-cuft-sub").textContent = desc + (settle > 0 ? " (includes " + Y.num("settle") + "% settling allowance)" : "");
    document.getElementById("r-cuyd").textContent = Y.fmt(cuYd, 2) + " cu yd";
    document.getElementById("r-bags1").textContent = bags1 + " bags";
    document.getElementById("r-bags40").textContent = bags40 + " bags";
    var verdict = document.getElementById("r-cost");
    if (bagPrice > 0 && bulkPrice > 0) {
      var diff = Math.abs(bagsCost - bulkCost);
      verdict.innerHTML = "1 cu ft bags: <strong>" + Y.money(bagsCost) + "</strong> &nbsp;·&nbsp; Bulk: <strong>" + Y.money(bulkCost) + "</strong>" +
        (delivery > 0 ? " (incl. " + Y.money(delivery) + " delivery)" : "") + "<br>" +
        (diff < 0.01 ? "Both options cost about the same at your prices." :
          "<strong>" + (bagsCost < bulkCost ? "Bags" : "Bulk") + " save you " + Y.money(diff) + "</strong> at the prices you entered.");
    } else if (bagPrice > 0) {
      verdict.innerHTML = "Bags at your price: <strong>" + Y.money(bagsCost) + "</strong>. Add a bulk price per cubic yard to compare.";
    } else if (bulkPrice > 0) {
      verdict.innerHTML = "Bulk at your price: <strong>" + Y.money(bulkCost) + "</strong>. Add a bag price to compare.";
    } else {
      verdict.textContent = "Enter your local bag and bulk prices above to compare — we never invent prices for you.";
    }
    var lines = [
      "TOPSOIL SHOPPING LIST — yard.devtechlabs.xyz",
      "Project: " + desc + (settle > 0 ? ", +" + Y.num("settle") + "% settling allowance" : ""),
      "You need: " + Y.fmt(cuFt, 1) + " cu ft = " + Y.fmt(cuYd, 2) + " cubic yards",
      "Option A (bags): " + bags1 + " × 1 cu ft bags" + (bagPrice > 0 ? " ≈ " + Y.money(bagsCost) : "") + "  — or " + bags40 + " × 40 lb bags (typically ~0.75 cu ft each; check the label)",
      "Option B (bulk): " + Y.fmt(cuYd, 2) + " cubic yards" + (bulkPrice > 0 ? " ≈ " + Y.money(bulkCost) + (delivery > 0 ? " incl. delivery" : "") : " (ask about delivery fee + minimum order)"),
      "Tip: soil settles after watering — confirm quantity and price with your supplier."
    ];
    document.getElementById("shopping-list").textContent = lines.join("\n");
  }
  Y.bind(["bed-length", "bed-width", "bed-depth", "beds", "area", "area-depth", "settle", "bag-price", "bulk-price", "delivery"], calc);
  Y.wireShop();
})();
