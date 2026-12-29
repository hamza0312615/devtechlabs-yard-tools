"use strict";
/* Concrete calculator — yard.devtechlabs.xyz
   Volume first, then bags: bags = volume / yield per bag, rounded up.
   Yields are the typical manufacturer figures (QUIKRETE / Sakrete data
   sheets): 80 lb ≈ 0.60 cu ft, 60 lb ≈ 0.45, 40 lb ≈ 0.30.
   Metric yields scale by bag weight from the same figure and are
   labelled approximate — always check the yield printed on your bag. */
(function () {
  var Y = window.YardCalc;
  function $(id) { return document.getElementById(id); }
  function radio(name) {
    var el = document.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : "";
  }
  var BAGS = {
    imperial: [
      { label: "80 lb", weight: 80, yieldCuFt: 0.60 },
      { label: "60 lb", weight: 60, yieldCuFt: 0.45 },
      { label: "40 lb", weight: 40, yieldCuFt: 0.30 }
    ],
    metric: [
      { label: "30 kg", weight: 30, yieldM3: 0.0140 },
      { label: "25 kg", weight: 25, yieldM3: 0.0117 },
      { label: "20 kg", weight: 20, yieldM3: 0.0094 }
    ]
  };

  function update() {
    var units = radio("units") || "imperial";
    var shape = radio("shape") || "slab";
    var metric = units === "metric";

    document.querySelectorAll("[data-unit-len]").forEach(function (el) {
      el.textContent = metric ? "meters" : "feet";
    });
    document.querySelectorAll("[data-unit-thick]").forEach(function (el) {
      el.textContent = metric ? "cm" : "inches";
    });
    document.querySelectorAll("[data-unit-dia]").forEach(function (el) {
      el.textContent = metric ? "cm" : "inches";
    });
    $("slab-fields").hidden = shape !== "slab";
    $("round-fields").hidden = shape !== "round";

    var bagSelect = $("bag-size");
    var wanted = metric ? "30 kg" : "80 lb";
    if (bagSelect.getAttribute("data-units") !== units) {
      bagSelect.innerHTML = BAGS[units].map(function (b) {
        return '<option value="' + b.label + '"' + (b.label === wanted ? " selected" : "") + ">" +
          b.label + " bags</option>";
      }).join("");
      bagSelect.setAttribute("data-units", units);
    }
    var bag = BAGS[units].filter(function (b) { return b.label === bagSelect.value; })[0] || BAGS[units][0];

    var waste = Math.max(0, Y.num("waste"));
    var volume; /* cu ft imperial, m3 metric */
    var desc;
    if (shape === "slab") {
      var L = Y.num("length"), W = Y.num("width"), T = Y.num("thickness");
      if (metric) {
        volume = L * W * (T / 100);
        desc = L + " × " + W + " m slab, " + T + " cm thick";
      } else {
        volume = L * W * (T / 12);
        desc = L + " × " + W + " ft slab, " + T + " in thick";
      }
    } else {
      var D = Y.num("diameter"), depth = Y.num("depth"), count = Math.max(1, Math.round(Y.num("count")) || 1);
      if (metric) {
        var rM = (D / 100) / 2;
        volume = Math.PI * rM * rM * (depth / 100) * count;
        desc = count + " round hole(s)/tube(s), " + D + " cm diameter × " + depth + " cm deep";
      } else {
        var rFt = (D / 12) / 2;
        volume = Math.PI * rFt * rFt * (depth / 12) * count;
        desc = count + " round hole(s)/tube(s), " + D + " in diameter × " + depth + " in deep";
      }
    }

    if (!(volume > 0)) {
      $("r-buy").textContent = "Enter your dimensions";
      $("r-buy-sub").textContent = "Length, width and thickness must all be above zero.";
      return;
    }

    var yieldPerBag = metric ? bag.yieldM3 : bag.yieldCuFt;
    var exactBags = Math.ceil(volume / yieldPerBag);
    var buyBags = Math.ceil(volume * (1 + waste / 100) / yieldPerBag);
    var totalWeight = buyBags * bag.weight;

    var volumeText, readyMixText, coverageText;
    if (metric) {
      volumeText = Y.fmt(volume, 2) + " m³";
      var orderM3 = Math.ceil(volume * (1 + waste / 100) * 10) / 10;
      readyMixText = Y.fmt(orderM3, 1) + " m³";
      coverageText = shape === "slab" && Y.num("thickness") > 0
        ? Y.fmt(bag.yieldM3 / (Y.num("thickness") / 100), 2) + " m² per bag at this thickness"
        : "≈ " + bag.yieldM3 + " m³ per bag";
    } else {
      volumeText = Y.fmt(volume, 1) + " cu ft (" + Y.fmt(volume / 27, 2) + " cu yd)";
      var orderYd = Math.ceil(volume * (1 + waste / 100) / 27 * 4) / 4;
      readyMixText = Y.fmt(orderYd, 2) + " cu yd";
      coverageText = shape === "slab" && Y.num("thickness") > 0
        ? Y.fmt(bag.yieldCuFt / (Y.num("thickness") / 12), 1) + " sq ft per bag at this thickness"
        : "≈ " + bag.yieldCuFt + " cu ft per bag";
    }

    $("r-buy").textContent = "Buy " + buyBags + " × " + bag.label + " bags";
    $("r-buy-sub").textContent = "Exact need is " + exactBags + " bags with no allowance; " +
      buyBags + " includes " + waste + "% for waste, spillage and uneven ground. " +
      "Both numbers are shown so you can see what the allowance is doing.";
    $("r-volume").textContent = volumeText;
    $("r-exact").textContent = exactBags + " bags";
    $("r-readymix").textContent = readyMixText;
    $("r-weight").textContent = totalWeight.toLocaleString("en-US") + (metric ? " kg" : " lb");
    $("r-assump").textContent = "Assumes a typical yield of " +
      (metric ? "≈ " + bag.yieldM3 + " m³" : "≈ " + bag.yieldCuFt + " cu ft") +
      " per " + bag.label + " bag (" + coverageText + "). Check the yield printed on your bag — brands vary slightly. " +
      (volume / (metric ? 1 : 27) >= (metric ? 0.75 : 1)
        ? "At this volume, compare a ready-mix delivery: past roughly a cubic yard it is often cheaper and far less lifting."
        : "At this volume, bags are usually the practical choice.");

    var price = Y.num("price");
    var currency = $("currency").value;
    var costText = "";
    if (price > 0) {
      costText = "Estimated cost at your price: " + currency +
        (buyBags * price).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) +
        " (" + buyBags + " bags × " + currency + price.toFixed(2) + ", before tax).";
    }
    $("r-cost").textContent = costText;

    $("shopping-list").textContent =
      "CONCRETE SHOPPING LIST — yard.devtechlabs.xyz\n" +
      desc + " = " + volumeText + " of concrete\n" +
      "Bags: buy " + buyBags + " × " + bag.label + " (exact need " + exactBags +
      ", includes " + waste + "% waste allowance)\n" +
      "Total weight to transport: " + totalWeight.toLocaleString("en-US") + (metric ? " kg" : " lb") + "\n" +
      "Ready-mix equivalent: order " + readyMixText + "\n" +
      (costText ? costText + "\n" : "") +
      "Tip: unopened bags can usually be returned — keep the receipt, and check the yield printed on the bag.";
  }

  Y.bind(["length", "width", "thickness", "diameter", "depth", "count", "waste", "price", "currency", "bag-size"], update);
  Y.wireShop();
})();
