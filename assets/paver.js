"use strict";
/* Paver calculator — yard.devtechlabs.xyz
   Area first, then pavers: pavers = area x (144 / (paver L x paver W)),
   exact count and buy count (pattern waste) shown separately.
   Base depths follow CMHA/ICPI-style guidance: 4-6 in compacted base for
   patios/walkways, 8-12 in for driveways, 1 in bedding sand.
   Densities are labelled assumptions: base gravel 1.40 tons/cu yd,
   bedding sand 1.35 tons/cu yd. Excavated soil bulks when loosened;
   loose spoil is estimated at +25% over in-ground volume.
   Joint-sand coverage varies widely by maker, joint width and paver
   size, so the coverage rate is a user input, not a fixed claim. */
(function () {
  var Y = window.YardCalc;
  function $(id) { return document.getElementById(id); }
  /* Guard against float dust: 450 x 1.1 = 495.00000000000006 must buy
     495 pavers, not 496. */
  function ceil(x) { return Math.ceil(x - 1e-9); }

  var GRAVEL_TONS_PER_CUYD = 1.40;
  var SAND_TONS_PER_CUYD = 1.35;
  var SPOIL_BULKING = 1.25;

  var PATTERNS = {
    running: { label: "running bond", waste: 10 },
    herringbone: { label: "herringbone", waste: 15 },
    diagonal: { label: "diagonal", waste: 15 },
    custom: { label: "custom", waste: null }
  };
  var PROJECTS = {
    patio: { label: "patio", base: 6 },
    walkway: { label: "walkway", base: 4 },
    driveway: { label: "driveway", base: 10 }
  };

  /* Side-effect listeners are registered before Y.bind adds update(),
     so the dependent input is set before the recalculation runs. */
  $("pattern").addEventListener("change", function () {
    var p = PATTERNS[this.value];
    if (p && p.waste !== null) $("waste").value = p.waste;
  });
  $("project").addEventListener("change", function () {
    var p = PROJECTS[this.value];
    if (p) $("base-depth").value = p.base;
  });
  $("paver-preset").addEventListener("change", function () {
    if (this.value === "custom") return;
    var parts = this.value.split("x");
    $("paver-length").value = parts[0];
    $("paver-width").value = parts[1];
  });

  function update() {
    var L = Y.num("length"), W = Y.num("width");
    var pL = Y.num("paver-length"), pW = Y.num("paver-width");
    var thick = Y.num("paver-thickness");
    var waste = Math.max(0, Y.num("waste"));
    var baseDepth = Math.max(0, Y.num("base-depth"));
    var sandDepth = Math.max(0, Y.num("sand-depth"));
    var pattern = PATTERNS[$("pattern").value] || PATTERNS.custom;
    var project = PROJECTS[$("project").value] || PROJECTS.patio;

    var area = L * W;
    if (!(area > 0) || !(pL > 0) || !(pW > 0)) {
      $("r-buy").textContent = "Enter your dimensions";
      $("r-buy-sub").textContent = "Patio length and width, and paver length and width, must all be above zero.";
      return;
    }

    var perSqFt = 144 / (pL * pW);
    var exactRaw = area * perSqFt;
    var exact = ceil(exactRaw);
    var buy = ceil(exactRaw * (1 + waste / 100));

    /* Pallet math: pavers-per-pallet input wins if given, otherwise
       convert sq ft per pallet at this paver size. */
    var palletSqFt = Y.num("pallet-sqft");
    var palletCountInput = Y.num("pallet-pavers");
    var paversPerPallet = 0, palletDesc = "";
    if (palletCountInput > 0) {
      paversPerPallet = Math.floor(palletCountInput);
      palletDesc = paversPerPallet.toLocaleString("en-US") + " pavers/pallet";
    } else if (palletSqFt > 0) {
      paversPerPallet = Math.floor(palletSqFt * perSqFt);
      palletDesc = Y.fmt(palletSqFt, 0) + " sq ft/pallet";
    }
    var pallets = 0, leftover = 0, leftoverSqFt = 0;
    if (paversPerPallet > 0) {
      pallets = ceil(buy / paversPerPallet);
      leftover = pallets * paversPerPallet - buy;
      leftoverSqFt = leftover / perSqFt;
    }

    var digDepth = baseDepth + sandDepth + thick;
    var excavationCuYd = area * digDepth / 12 / 27;
    var looseSpoilCuYd = excavationCuYd * SPOIL_BULKING;
    var gravelCuYd = area * baseDepth / 12 / 27;
    var gravelTons = gravelCuYd * GRAVEL_TONS_PER_CUYD;
    var beddingCuYd = area * sandDepth / 12 / 27;
    var beddingTons = beddingCuYd * SAND_TONS_PER_CUYD;

    var jointCoverage = Y.num("joint-coverage");
    var jointBags = jointCoverage > 0 ? ceil(area / jointCoverage) : 0;

    var perimeter = 2 * (L + W);
    var pieceLength = Y.num("edge-piece");
    var edgePieces = pieceLength > 0 ? ceil(perimeter / pieceLength) : 0;

    var paverSizeText = Y.fmt(pL, pL % 1 ? 2 : 0) + " × " + Y.fmt(pW, pW % 1 ? 2 : 0) + " in";

    $("r-buy").textContent = "Buy " + buy.toLocaleString("en-US") + " pavers (" + paverSizeText + ")";
    $("r-buy-sub").textContent = "Exact need is " + exact.toLocaleString("en-US") + " pavers for " +
      Y.fmt(area, 0) + " sq ft (" + Y.fmt(perSqFt, 2).replace(/\.?0+$/, "") + " per sq ft); " +
      buy.toLocaleString("en-US") + " includes " + waste + "% for " + pattern.label + " cuts and breakage." +
      (pallets > 0
        ? " By the pallet that is " + pallets + (pallets === 1 ? " pallet" : " pallets") +
          ", leaving about " + leftover.toLocaleString("en-US") + " pavers (≈" + Y.fmt(leftoverSqFt, 1) +
          " sq ft) spare — ask about split pallets or returns before ordering full pallets."
        : "");
    $("r-area").textContent = Y.fmt(area, 0) + " sq ft";
    $("r-exact").textContent = exact.toLocaleString("en-US") + " pavers";
    $("r-pallets").textContent = pallets > 0 ? pallets + (pallets === 1 ? " pallet" : " pallets") : "—";
    $("r-leftover").textContent = pallets > 0 ? leftover.toLocaleString("en-US") + " pavers" : "—";
    $("r-base").textContent = Y.fmt(gravelCuYd, 2) + " cu yd · " + Y.fmt(gravelTons, 2) + " tons";
    $("r-bedding").textContent = Y.fmt(beddingCuYd, 2) + " cu yd · " + Y.fmt(beddingTons, 2) + " tons";
    $("r-joint").textContent = jointBags > 0 ? jointBags + (jointBags === 1 ? " bag" : " bags") : "—";
    $("r-dig").textContent = Y.fmt(digDepth, 2) + " in";
    $("r-excavation").textContent = Y.fmt(excavationCuYd, 2) + " cu yd (" + Y.fmt(looseSpoilCuYd, 2) + " loose)";
    $("r-edge").textContent = Y.fmt(perimeter, 0) + " ft" +
      (edgePieces > 0 ? " (" + edgePieces + " × " + Y.fmt(pieceLength, 0) + " ft pieces)" : "");
    $("r-assump").textContent = "Assumes compacted base gravel at " + GRAVEL_TONS_PER_CUYD.toFixed(2) +
      " tons/cu yd and bedding sand at " + SAND_TONS_PER_CUYD.toFixed(2) +
      " tons/cu yd (typical range about 1.35–1.40 — your supplier's material may differ), " +
      "loose spoil at +25% bulking over in-ground volume, and joint sand at your coverage rate. " +
      "Dig depth puts the finished paver surface level with the surrounding grade; dig less if the patio will sit proud.";

    /* Cost: only from prices the user entered. Pallet price, if given,
       replaces per-paver pricing. */
    var currency = $("currency").value;
    var pricePaver = Y.num("price-paver"), pricePallet = Y.num("price-pallet");
    var priceGravel = Y.num("price-gravel"), priceSand = Y.num("price-sand");
    var priceJoint = Y.num("price-joint");
    var parts = [], total = 0;
    if (pricePallet > 0 && pallets > 0) {
      total += pallets * pricePallet;
      parts.push(pallets + " pallets × " + currency + pricePallet.toFixed(2));
    } else if (pricePaver > 0) {
      total += buy * pricePaver;
      parts.push(buy.toLocaleString("en-US") + " pavers × " + currency + pricePaver.toFixed(2));
    }
    if (priceGravel > 0) { total += gravelTons * priceGravel; parts.push(Y.fmt(gravelTons, 2) + " tons base gravel × " + currency + priceGravel.toFixed(2)); }
    if (priceSand > 0) { total += beddingTons * priceSand; parts.push(Y.fmt(beddingTons, 2) + " tons bedding sand × " + currency + priceSand.toFixed(2)); }
    if (priceJoint > 0 && jointBags > 0) { total += jointBags * priceJoint; parts.push(jointBags + " joint-sand bags × " + currency + priceJoint.toFixed(2)); }
    var costText = "";
    if (parts.length) {
      costText = "Estimated cost at your prices: " + currency +
        total.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) +
        " (" + parts.join(" + ") + ", before tax and delivery). Only the items you priced are included.";
    }
    $("r-cost").textContent = costText;

    $("shopping-list").textContent =
      "PAVER SHOPPING LIST — yard.devtechlabs.xyz\n" +
      Y.fmt(L, L % 1 ? 1 : 0) + " × " + Y.fmt(W, W % 1 ? 1 : 0) + " ft " + project.label + " = " +
        Y.fmt(area, 0) + " sq ft, " + paverSizeText + " pavers (" +
        Y.fmt(perSqFt, 2).replace(/\.?0+$/, "") + " per sq ft)\n" +
      "Pavers: buy " + buy.toLocaleString("en-US") + " (exact need " + exact.toLocaleString("en-US") +
        ", includes " + waste + "% " + pattern.label + " waste)" +
        (pallets > 0
          ? " — or " + pallets + (pallets === 1 ? " pallet" : " pallets") + " at " + palletDesc +
            ", leaving ≈" + leftover.toLocaleString("en-US") + " pavers spare"
          : "") + "\n" +
      "Base gravel (" + Y.fmt(baseDepth, baseDepth % 1 ? 1 : 0) + " in compacted): " +
        Y.fmt(gravelCuYd, 2) + " cu yd ≈ " + Y.fmt(gravelTons, 2) + " tons at " +
        GRAVEL_TONS_PER_CUYD.toFixed(2) + " tons/cu yd\n" +
      "Bedding sand (" + Y.fmt(sandDepth, sandDepth % 1 ? 1 : 0) + " in): " +
        Y.fmt(beddingCuYd, 2) + " cu yd ≈ " + Y.fmt(beddingTons, 2) + " tons at " +
        SAND_TONS_PER_CUYD.toFixed(2) + " tons/cu yd\n" +
      (jointBags > 0
        ? "Joint / polymeric sand: " + jointBags + (jointBags === 1 ? " bag" : " bags") + " at " +
          Y.fmt(jointCoverage, 0) + " sq ft coverage per bag (check the maker's rate for your joint width)\n"
        : "") +
      "Edge restraint: " + Y.fmt(perimeter, 0) + " ft of perimeter" +
        (edgePieces > 0 ? " = " + edgePieces + " × " + Y.fmt(pieceLength, 0) + " ft pieces" : "") +
        " (subtract sides against a house/wall)\n" +
      "Excavation: dig " + Y.fmt(digDepth, 2) + " in deep (" + Y.fmt(baseDepth, baseDepth % 1 ? 1 : 0) +
        " base + " + Y.fmt(sandDepth, sandDepth % 1 ? 1 : 0) + " sand + " + Y.fmt(thick, 2) +
        " paver) = " + Y.fmt(excavationCuYd, 2) + " cu yd in the ground, ≈" +
        Y.fmt(looseSpoilCuYd, 2) + " cu yd loose spoil to haul\n" +
      (costText ? costText + "\n" : "") +
      "Tip: call 811 (US) before digging, and confirm pallet size and returns with your supplier.";
  }

  Y.bind(["project", "length", "width", "paver-preset", "paver-length", "paver-width",
    "paver-thickness", "pattern", "waste", "base-depth", "sand-depth",
    "pallet-sqft", "pallet-pavers", "joint-coverage", "edge-piece",
    "price-paver", "price-pallet", "price-gravel", "price-sand", "price-joint",
    "currency"], update);
  Y.wireShop();
})();
