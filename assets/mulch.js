"use strict";
(function () {
  var Y = window.YardCalc;
  function calc() {
    var metric = document.querySelector('input[name="units"]:checked').value === "metric";
    var shape = document.querySelector('input[name="shape"]:checked').value;
    document.getElementById("rect-fields").hidden = shape !== "rectangle";
    document.getElementById("circle-fields").hidden = shape !== "circle";
    document.querySelectorAll("[data-unit-len]").forEach(function (el) { el.textContent = metric ? "metres" : "feet"; });
    document.querySelectorAll("[data-unit-depth]").forEach(function (el) { el.textContent = metric ? "centimetres" : "inches"; });
    var areaSqFt;
    if (shape === "circle") {
      var d = Y.num("diameter"); var r = d / 2; areaSqFt = Math.PI * r * r;
    } else { areaSqFt = Y.num("length") * Y.num("width"); }
    var depthIn = Y.num("depth");
    if (metric) { areaSqFt = areaSqFt * 10.7639; depthIn = depthIn / 2.54; }
    var waste = Math.max(0, Y.num("waste")) / 100;
    var bagSize = Y.num("bag-size") || 2;
    var cuFt = areaSqFt * (depthIn / 12) * (1 + waste);
    var cuYd = cuFt / 27;
    var bags = cuFt > 0 ? Math.ceil(cuFt / bagSize) : 0;
    var bagPrice = Y.num("bag-price"), bulkPrice = Y.num("bulk-price"), delivery = Y.num("delivery");
    var bagsCost = bags * bagPrice;
    var bulkCost = cuYd * bulkPrice + (bulkPrice > 0 ? delivery : 0);
    document.getElementById("r-bags").textContent = bags + (bags === 1 ? " bag" : " bags");
    document.getElementById("r-bags-sub").textContent = "of " + bagSize + " cu ft mulch" + (waste > 0 ? " (includes " + Y.num("waste") + "% extra)" : "");
    document.getElementById("r-cuft").textContent = Y.fmt(cuFt, 1) + " cu ft";
    document.getElementById("r-cuyd").textContent = Y.fmt(cuYd, 2) + " cu yd";
    document.getElementById("r-area").textContent = Y.fmt(areaSqFt, 0) + " sq ft";
    var verdict = document.getElementById("r-cost");
    if (bagPrice > 0 && bulkPrice > 0) {
      var diff = Math.abs(bagsCost - bulkCost);
      verdict.innerHTML = "Bags: <strong>" + Y.money(bagsCost) + "</strong> &nbsp;·&nbsp; Bulk: <strong>" + Y.money(bulkCost) + "</strong>" +
        (delivery > 0 ? " (incl. " + Y.money(delivery) + " delivery)" : "") + "<br>" +
        (diff < 0.01 ? "Both options cost about the same at your prices." :
          "<strong>" + (bagsCost < bulkCost ? "Bags" : "Bulk") + " save you " + Y.money(diff) + "</strong> at the prices you entered.");
    } else if (bagPrice > 0) {
      verdict.innerHTML = "Bags at your price: <strong>" + Y.money(bagsCost) + "</strong>. Add a bulk price per cubic yard to compare.";
    } else if (bulkPrice > 0) {
      verdict.innerHTML = "Bulk at your price: <strong>" + Y.money(bulkCost) + "</strong>. Add a bag price to compare.";
    } else {
      verdict.textContent = "Enter your local bag and bulk prices above to compare the true cost — we never invent prices for you.";
    }
    var shapeDesc = shape === "circle"
      ? "Circle, " + Y.num("diameter") + (metric ? " m" : " ft") + " diameter"
      : Y.num("length") + " × " + Y.num("width") + (metric ? " m" : " ft") + " rectangle";
    var lines = [
      "MULCH SHOPPING LIST — yard.devtechlabs.xyz",
      "Bed: " + shapeDesc + " (" + Y.fmt(areaSqFt, 0) + " sq ft), " + Y.num("depth") + (metric ? " cm" : " in") + " deep" + (waste > 0 ? ", +" + Y.num("waste") + "% extra" : ""),
      "You need: " + Y.fmt(cuFt, 1) + " cu ft = " + Y.fmt(cuYd, 2) + " cubic yards",
      "Option A (bags): " + bags + " × " + bagSize + " cu ft bags" + (bagPrice > 0 ? " ≈ " + Y.money(bagsCost) : ""),
      "Option B (bulk): " + Y.fmt(cuYd, 2) + " cubic yards" + (bulkPrice > 0 ? " ≈ " + Y.money(bulkCost) + (delivery > 0 ? " incl. delivery" : "") : " (ask about delivery fee + minimum order)"),
      "Tip: confirm quantity and price with your supplier before ordering."
    ];
    document.getElementById("shopping-list").textContent = lines.join("\n");
  }
  Y.bind(["length", "width", "diameter", "depth", "bag-size", "waste", "bag-price", "bulk-price", "delivery"], calc);
  Y.wireShop();
})();
