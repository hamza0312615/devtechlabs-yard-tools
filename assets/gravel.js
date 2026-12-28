"use strict";
(function () {
  var Y = window.YardCalc;
  function calc() {
    var mode = document.querySelector('input[name="mode"]:checked').value;
    document.getElementById("dims-fields").hidden = mode !== "dims";
    document.getElementById("area-fields").hidden = mode !== "area";
    var areaSqFt = mode === "area" ? Y.num("area") : Y.num("length") * Y.num("width");
    var depthIn = Y.num("depth");
    var compaction = Math.max(0, Y.num("compaction")) / 100;
    var typeSel = document.getElementById("gravel-type");
    var density = parseFloat(typeSel.value); // tons per cubic yard, typical estimate
    var typeName = typeSel.options[typeSel.selectedIndex].text.replace(/\s*\(.*\)\s*$/, "");
    var cuFt = areaSqFt * (depthIn / 12) * (1 + compaction);
    var cuYd = cuFt / 27;
    var tons = cuYd * density;
    var bags = cuFt > 0 ? Math.ceil(cuFt / 0.5) : 0;
    var bagPrice = Y.num("bag-price"), bulkPrice = Y.num("bulk-price"), delivery = Y.num("delivery");
    var bagsCost = bags * bagPrice;
    var bulkCost = tons * bulkPrice + (bulkPrice > 0 ? delivery : 0);
    document.getElementById("r-tons").textContent = Y.fmt(tons, 2) + " tons";
    document.getElementById("r-tons-sub").textContent = typeName + " at a typical " + density + " tons per cubic yard";
    document.getElementById("r-cuyd").textContent = Y.fmt(cuYd, 2) + " cu yd";
    document.getElementById("r-cuft").textContent = Y.fmt(cuFt, 1) + " cu ft";
    document.getElementById("r-bags").textContent = bags + " bags";
    var verdict = document.getElementById("r-cost");
    if (bagPrice > 0 && bulkPrice > 0) {
      var diff = Math.abs(bagsCost - bulkCost);
      verdict.innerHTML = "Bags (0.5 cu ft): <strong>" + Y.money(bagsCost) + "</strong> &nbsp;·&nbsp; Bulk by the ton: <strong>" + Y.money(bulkCost) + "</strong>" +
        (delivery > 0 ? " (incl. " + Y.money(delivery) + " delivery)" : "") + "<br>" +
        (diff < 0.01 ? "Both options cost about the same at your prices." :
          "<strong>" + (bagsCost < bulkCost ? "Bags" : "Bulk") + " save you " + Y.money(diff) + "</strong> at the prices you entered.");
    } else if (bagPrice > 0) {
      verdict.innerHTML = "Bags at your price: <strong>" + Y.money(bagsCost) + "</strong>. Add a bulk price per ton to compare.";
    } else if (bulkPrice > 0) {
      verdict.innerHTML = "Bulk at your price: <strong>" + Y.money(bulkCost) + "</strong>. Add a bag price to compare.";
    } else {
      verdict.textContent = "Enter your local bag and bulk prices above to compare — we never invent prices for you.";
    }
    var lines = [
      "GRAVEL SHOPPING LIST — yard.devtechlabs.xyz",
      "Area: " + Y.fmt(areaSqFt, 0) + " sq ft, " + depthIn + " in deep" + (compaction > 0 ? ", +" + Y.num("compaction") + "% compaction allowance" : ""),
      "Material: " + typeName + " (typical " + density + " tons/cu yd — confirm with supplier)",
      "You need: " + Y.fmt(cuYd, 2) + " cubic yards = " + Y.fmt(tons, 2) + " tons (" + Y.fmt(cuFt, 1) + " cu ft)",
      "Option A (bags): " + bags + " × 0.5 cu ft bags" + (bagPrice > 0 ? " ≈ " + Y.money(bagsCost) : ""),
      "Option B (bulk): " + Y.fmt(tons, 2) + " tons" + (bulkPrice > 0 ? " ≈ " + Y.money(bulkCost) + (delivery > 0 ? " incl. delivery" : "") : " (ask about delivery fee + minimum order)"),
      "Tip: densities vary by quarry and moisture — confirm tonnage with your supplier."
    ];
    document.getElementById("shopping-list").textContent = lines.join("\n");
  }
  Y.bind(["length", "width", "area", "depth", "gravel-type", "compaction", "bag-price", "bulk-price", "delivery"], calc);
  Y.wireShop();
})();
