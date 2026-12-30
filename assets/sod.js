"use strict";
(function () {
  var Y = window.YardCalc;
  function calc() {
    var shape = document.getElementById("shape").value;
    ["rect", "circle", "triangle", "direct"].forEach(function (s) {
      document.getElementById(s + "-fields").hidden = shape !== s;
    });
    var gross = 0, desc = "";
    if (shape === "rect") {
      var l = Math.max(0, Y.num("length")), w = Math.max(0, Y.num("width"));
      gross = l * w; desc = Y.fmt(l, 0) + " × " + Y.fmt(w, 0) + " ft rectangle";
    } else if (shape === "circle") {
      var d = Math.max(0, Y.num("diameter"));
      gross = Math.PI * Math.pow(d / 2, 2); desc = "circle, " + Y.fmt(d, 0) + " ft diameter";
    } else if (shape === "triangle") {
      var b = Math.max(0, Y.num("base")), h = Math.max(0, Y.num("height"));
      gross = 0.5 * b * h; desc = "triangle, " + Y.fmt(b, 0) + " ft base × " + Y.fmt(h, 0) + " ft height";
    } else {
      gross = Math.max(0, Y.num("area")); desc = Y.fmt(gross, 0) + " sq ft entered directly";
    }
    var subtract = Math.min(gross, Math.max(0, Y.num("subtract")));
    var exact = Math.max(0, gross - subtract);
    var waste = Math.max(0, Y.num("waste"));
    var buyArea = exact * (1 + waste / 100);
    var rollCov = Y.num("roll-coverage") > 0 ? Y.num("roll-coverage") : 10;
    var palletCov = Y.num("pallet-coverage") > 0 ? Y.num("pallet-coverage") : 450;
    var rollsExact = buyArea / rollCov;
    var rollsBuy = buyArea > 0 ? Math.ceil(rollsExact - 1e-9) : 0;
    var palletsExact = buyArea / palletCov;
    var palletsBuy = buyArea > 0 ? Math.ceil(palletsExact - 1e-9) : 0;
    var fullPallets = Math.floor(palletsExact + 1e-9);
    var looseArea = buyArea - fullPallets * palletCov;
    var looseRolls = looseArea > 0.001 ? Math.ceil(looseArea / rollCov - 1e-9) : 0;
    var sqYdExact = exact / 9, sqYdBuy = buyArea / 9;
    var currency = document.getElementById("currency").value;
    function money(n) { return currency + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
    var priceRoll = Math.max(0, Y.num("price-roll")), pricePallet = Math.max(0, Y.num("price-pallet")), delivery = Math.max(0, Y.num("delivery"));
    var rollCost = rollsBuy * priceRoll + (priceRoll > 0 ? delivery : 0);
    var palletCost = palletsBuy * pricePallet + (pricePallet > 0 ? delivery : 0);
    var mixedCost = (pricePallet > 0 && priceRoll > 0) ? fullPallets * pricePallet + looseRolls * priceRoll + delivery : 0;

    document.getElementById("r-buy").textContent = buyArea > 0
      ? "Buy " + Y.fmt(buyArea, 0) + " sq ft of sod — " + rollsBuy + " rolls or " + palletsBuy + " whole pallet" + (palletsBuy === 1 ? "" : "s")
      : "Enter your lawn measurements above";
    document.getElementById("r-buy-sub").textContent = buyArea > 0
      ? "Exact lawn area is " + Y.fmt(exact, 0) + " sq ft" + (subtract > 0 ? " (" + Y.fmt(gross, 0) + " sq ft minus " + Y.fmt(subtract, 0) + " sq ft subtracted)" : "") +
        "; with " + waste + "% waste allowance, order " + Y.fmt(buyArea, 0) + " sq ft (" + Y.fmt(sqYdBuy, 1) + " sq yd). Rolls and pallets below are two ways to buy the same sod — not both."
      : "Exact area, waste allowance, rolls and pallets will appear here.";
    document.getElementById("r-exact").textContent = Y.fmt(exact, 0) + " sq ft";
    document.getElementById("r-buy-area").textContent = Y.fmt(buyArea, 0) + " sq ft";
    document.getElementById("r-sqyd").textContent = Y.fmt(sqYdExact, 1) + " exact · " + Y.fmt(sqYdBuy, 1) + " to buy";
    document.getElementById("r-rolls").textContent = rollsBuy + " rolls";
    document.getElementById("r-rolls-exact").textContent = Y.fmt(rollsExact, 2) + " rolls exact";
    document.getElementById("r-pallets").textContent = palletsBuy + " pallet" + (palletsBuy === 1 ? "" : "s");
    document.getElementById("r-pallets-exact").textContent = Y.fmt(palletsExact, 2) + " pallets exact";
    document.getElementById("r-mixed").textContent = looseRolls > 0
      ? fullPallets + " pallet" + (fullPallets === 1 ? "" : "s") + " + " + looseRolls + " loose rolls"
      : fullPallets + " full pallet" + (fullPallets === 1 ? "" : "s") + ", no loose rolls";
    document.getElementById("r-leftover").textContent = rollsBuy > 0
      ? Y.fmt(rollsBuy * rollCov - buyArea, 1) + " sq ft spare (rolls)"
      : "—";
    document.getElementById("r-assump").textContent =
      "Assumes " + rollCov + " sq ft per roll and " + palletCov + " sq ft per pallet — typical figures (rolls are commonly 9–10 sq ft; pallets commonly about 450 sq ft), but both vary by supplier and grass type, so confirm the coverage on your quote and edit the fields above if yours differ. Exact counts are shown before rounding up; buy counts round up once, at the end.";

    var costEl = document.getElementById("r-cost");
    var parts = [];
    if (priceRoll > 0) parts.push("By the roll: <strong>" + money(rollCost) + "</strong> (" + rollsBuy + " rolls" + (delivery > 0 ? ", incl. delivery" : "") + ")");
    if (pricePallet > 0) parts.push("By whole pallets: <strong>" + money(palletCost) + "</strong> (" + palletsBuy + " pallets" + (delivery > 0 ? ", incl. delivery" : "") + ")");
    if (mixedCost > 0 && looseRolls > 0) parts.push("Full pallets + loose rolls: <strong>" + money(mixedCost) + "</strong> (" + fullPallets + " pallets + " + looseRolls + " rolls" + (delivery > 0 ? ", incl. delivery" : "") + ")");
    costEl.innerHTML = parts.length
      ? parts.join("<br>") + "<br><span class=\"small\">At the prices you entered, before tax. Ask about pallet deposits, delivery minimums and whether loose rolls are sold.</span>"
      : "Enter your supplier's price per roll and/or per pallet above to compare — we never invent prices for you.";

    var lines = [
      "SOD SHOPPING LIST — yard.devtechlabs.xyz",
      "Lawn: " + desc + (subtract > 0 ? ", minus " + Y.fmt(subtract, 0) + " sq ft not turfed" : "") + " = " + Y.fmt(exact, 0) + " sq ft exact (" + Y.fmt(sqYdExact, 1) + " sq yd)",
      "Order with " + waste + "% waste: " + Y.fmt(buyArea, 0) + " sq ft (" + Y.fmt(sqYdBuy, 1) + " sq yd)",
      "Option A (rolls): " + rollsBuy + " rolls at " + rollCov + " sq ft each (exact " + Y.fmt(rollsExact, 2) + ")" + (priceRoll > 0 ? " ≈ " + money(rollCost) + (delivery > 0 ? " incl. delivery" : "") : ""),
      "Option B (pallets): " + palletsBuy + " whole pallets at " + palletCov + " sq ft each (exact " + Y.fmt(palletsExact, 2) + ")" + (pricePallet > 0 ? " ≈ " + money(palletCost) + (delivery > 0 ? " incl. delivery" : "") : "") +
        (looseRolls > 0 ? " — or " + fullPallets + " full pallet" + (fullPallets === 1 ? "" : "s") + " + " + looseRolls + " loose rolls if your supplier sells loose rolls" : ""),
      "Confirm roll/pallet coverage, grass type, delivery timing and pallet deposit with your supplier. Prep and grade the soil before delivery day — sod should be laid promptly, not left sitting on the pallet."
    ];
    document.getElementById("shopping-list").textContent = lines.join("\n");
  }
  Y.bind(["shape", "length", "width", "diameter", "base", "height", "area", "subtract", "waste",
    "roll-coverage", "pallet-coverage", "price-roll", "price-pallet", "delivery", "currency"], calc);
  Y.wireShop();
})();
