"use strict";
/* Fence calculator — yard.devtechlabs.xyz
   Exact vs buy counts, with gates and corners handled visibly.
   Effective fence length = total length - (gates x gate width).
   Sections are rounded up PER RUN (enter run lengths like 40,30,30 for
   exact per-run rounding; otherwise the total is treated as one run and
   the corner count is used only for the post-type breakdown).
   Posts = sections + 1 + gates (each gate inside a run splits it and
   adds one post; the two gate posts are shown separately).
   Concrete is NOT a magic bags-per-post number: it is the cylindrical
   hole volume minus the square post displacing part of it,
     net cu ft/post = [pi x (dia/2)^2 x depth - postWidth^2 x depth] / 1728
   Bag yields are typical manufacturer figures (50 lb ~0.375 cu ft,
   60 lb ~0.45, 80 lb ~0.60 — confirm the yield printed on your bag).
   Hardware counts are labeled rough estimates, not a specification. */
(function () {
  var Y = window.YardCalc;
  function $(id) { return document.getElementById(id); }
  /* Guard against float dust: 12 x 1.0 must stay 12, not 13. */
  function ceil(x) { return Math.ceil(x - 1e-9); }

  var BAG_YIELD = { "50": 0.375, "60": 0.45, "80": 0.60 };
  var STYLES = {
    "panel-8":        { mode: "panel",  label: "8 ft prebuilt panels", panelWidth: 8, spacing: 8, waste: 0 },
    "panel-6":        { mode: "panel",  label: "6 ft prebuilt panels", panelWidth: 6, spacing: 6, waste: 0 },
    "picket-privacy": { mode: "picket", label: "privacy pickets", picketWidth: 5.5, picketGap: 0,   spacing: 8, rails: 3, waste: 10 },
    "picket-spaced":  { mode: "picket", label: "spaced pickets",  picketWidth: 3.5, picketGap: 1.5, spacing: 8, rails: 2, waste: 10 }
  };

  /* Side-effect listener registered before Y.bind adds update(), so the
     dependent inputs are set before the recalculation runs. */
  $("style").addEventListener("change", function () {
    var s = STYLES[this.value];
    if (!s) return;
    if (s.panelWidth) $("panel-width").value = s.panelWidth;
    if (s.picketWidth) $("picket-width").value = s.picketWidth;
    if (s.picketGap !== undefined) $("picket-gap").value = s.picketGap;
    if (s.rails) $("rails-per").value = s.rails;
    $("spacing").value = s.spacing;
    $("waste").value = s.waste;
  });

  function parseRuns() {
    var raw = ($("runs").value || "").trim();
    if (!raw) return null;
    var parts = raw.split(/[,\s]+/).map(parseFloat).filter(function (n) { return isFinite(n) && n > 0; });
    return parts.length ? parts : null;
  }

  function update() {
    var style = STYLES[$("style").value] || STYLES["panel-8"];
    var runs = parseRuns();
    var total = runs ? runs.reduce(function (a, b) { return a + b; }, 0) : Y.num("length");
    var closedLoop = $("layout").value === "closed";
    var corners = runs ? (closedLoop ? runs.length : runs.length - 1)
                       : Math.max(0, Math.floor(Y.num("corners")));
    var gates = Math.max(0, Math.floor(Y.num("gates")));
    var gateWidth = Math.max(0, Y.num("gate-width"));
    var spacing = Y.num("spacing");
    var waste = Math.max(0, Y.num("waste"));
    var gateTotal = gates * gateWidth;
    var effective = total - gateTotal;

    if (!(total > 0) || !(effective > 0) || !(spacing > 0)) {
      $("r-buy").textContent = "Enter your fence length";
      $("r-buy-sub").textContent = "Total length and post spacing must be above zero, and the gates together must be narrower than the whole fence.";
      return;
    }

    /* Sections, rounded up per run. Gate width is deducted from the
       longest run (gate position changes per-run rounding — this is
       the stated assumption; a gate in a short run can add a section). */
    var sections, runNote = "", actualSpacing;
    if (runs) {
      var adj = runs.slice();
      var longest = adj.indexOf(Math.max.apply(null, adj));
      adj[longest] = Math.max(0, adj[longest] - gateTotal);
      var perRun = adj.map(function (r) { return r > 0 ? ceil(r / spacing) : 0; });
      sections = perRun.reduce(function (a, b) { return a + b; }, 0);
      actualSpacing = Math.max.apply(null, adj.map(function (r, i) { return perRun[i] ? r / perRun[i] : 0; }));
      runNote = "Runs " + runs.join(" + ") + " ft" + (closedLoop ? " (closed loop)" : "") +
        ", gate width deducted from the longest run, sections rounded up per run: " +
        perRun.join(" + ") + " = " + sections + " sections. ";
    } else {
      sections = ceil(effective / spacing);
      actualSpacing = effective / sections;
    }

    /* Posts: sections + 1, plus one extra post per gate (a gate inside
       a run splits it). Breakdown: 2 ends, corners, 2 per gate, rest line. */
    var endPosts = closedLoop ? 0 : 2, gatePosts = 2 * gates;
    var posts = closedLoop ? sections + gates : sections + 1 + gates;
    var linePosts = posts - endPosts - corners - gatePosts;
    if (linePosts < 0) { linePosts = 0; posts = endPosts + corners + gatePosts; }

    /* Panels or pickets: exact vs buy. */
    var panelWidth = Y.num("panel-width");
    var picketWidth = Y.num("picket-width"), picketGap = Math.max(0, Y.num("picket-gap"));
    var railsPer = Math.max(0, Math.floor(Y.num("rails-per")));
    var exactUnits, buyUnits, unitName, railsExact = 0, railsBuy = 0, hardware, hardwareText;
    if (style.mode === "panel") {
      if (!(panelWidth > 0)) { $("r-buy").textContent = "Enter a panel width"; return; }
      exactUnits = effective / panelWidth;
      /* One panel per section minimum (the last is cut to fit); waste
         on top only if the user asks for a spare. */
      buyUnits = Math.max(sections, ceil(exactUnits * (1 + waste / 100)));
      unitName = "panels";
      hardware = buyUnits * 12;
      hardwareText = hardware.toLocaleString("en-US") + " panel screws (12 per panel)";
    } else {
      var pitch = picketWidth + picketGap;
      if (!(pitch > 0)) { $("r-buy").textContent = "Enter a picket width"; return; }
      exactUnits = effective * 12 / pitch;
      buyUnits = ceil(exactUnits * (1 + waste / 100));
      unitName = "pickets";
      railsExact = sections * railsPer;
      railsBuy = ceil(railsExact * (1 + waste / 100));
      hardware = buyUnits * railsPer * 2 + railsBuy * 4;
      hardwareText = hardware.toLocaleString("en-US") + " screws (2 per picket per rail + 4 per rail)";
    }

    /* Concrete from hole dimensions, minus post displacement. */
    var holeDia = Y.num("hole-dia"), holeDepth = Y.num("hole-depth"), postWidth = Y.num("post-width");
    var bagSize = $("bag-size").value, yieldCuFt = BAG_YIELD[bagSize] || 0.60;
    var holeCuFt = Math.PI * Math.pow(holeDia / 2, 2) * holeDepth / 1728;
    var postCuFt = postWidth * postWidth * holeDepth / 1728;
    var netPerPost = Math.max(0, holeCuFt - postCuFt);
    var concreteChoice = $("concrete-posts").value;
    var concretedPosts = concreteChoice === "none" ? 0
      : concreteChoice === "structural" ? Math.min(posts, endPosts + corners + gatePosts)
      : posts;
    var concreteCuFt = netPerPost * concretedPosts;
    /* Post length: fence height above ground + burial depth, rounded
       up to a standard lumber length. */
    var fenceHeight = Y.num("height");
    var postLengthExact = fenceHeight + holeDepth / 12;
    var standardLengths = [6, 8, 9, 10, 12, 14, 16];
    var postLengthBuy = standardLengths.filter(function (n) { return n >= postLengthExact - 1e-9; })[0] || ceil(postLengthExact);
    var bagsExact = yieldCuFt > 0 ? concreteCuFt / yieldCuFt : 0;
    var bagsBuy = ceil(bagsExact);
    var perPostBags = yieldCuFt > 0 ? netPerPost / yieldCuFt : 0;

    $("r-buy").textContent = "Buy " + buyUnits.toLocaleString("en-US") + " " + unitName + ", " +
      posts + " posts and " + bagsBuy + " × " + bagSize + " lb concrete bags";
    $("r-buy-sub").textContent = runNote +
      "Effective fence length is " + Y.fmt(effective, effective % 1 ? 1 : 0) + " ft (" +
      Y.fmt(total, total % 1 ? 1 : 0) + " ft total" +
      (gates ? " minus " + gates + " × " + Y.fmt(gateWidth, gateWidth % 1 ? 1 : 0) + " ft gate" + (gates === 1 ? "" : "s") : "") +
      "). Exact need is " + Y.fmt(exactUnits, 2).replace(/\.?0+$/, "") + " " + unitName +
      "; buy " + buyUnits.toLocaleString("en-US") + (waste ? " including " + waste + "% waste" : " (rounding up per section, no spare — raise the waste % if you want one)") + ".";
    $("r-effective").textContent = Y.fmt(effective, effective % 1 ? 1 : 0) + " ft";
    $("r-exact").textContent = Y.fmt(exactUnits, 2).replace(/\.?0+$/, "") + " " + unitName;
    $("r-buy-units").textContent = buyUnits.toLocaleString("en-US") + " " + unitName;
    $("r-sections").textContent = sections + " sections";
    $("r-posts").textContent = posts + " posts";
    $("r-post-break").textContent = endPosts + " end · " + corners + " corner · " + gatePosts + " gate · " + linePosts + " line";
    $("r-rails").textContent = style.mode === "panel" ? "Included in panels" :
      railsBuy.toLocaleString("en-US") + " rails (exact " + railsExact + ")";
    $("r-concrete").textContent = bagsBuy + " × " + bagSize + " lb bags";
    $("r-perpost").textContent = Y.fmt(perPostBags, 2) + " bags/post · " + Y.fmt(netPerPost, 2) + " cu ft/post";
    $("r-hardware").textContent = hardware.toLocaleString("en-US") + " screws est." +
      (gates ? " + " + gates + " gate kit" + (gates === 1 ? "" : "s") : "");
    $("r-post-length").textContent = postLengthBuy + " ft posts";
    $("r-actual-spacing").textContent = (runs ? "≤ " : "") + Y.fmt(actualSpacing, 2).replace(/\.?0+$/, "") + " ft";
    $("r-assump").textContent = "Concrete math: hole " + Y.fmt(holeDia, holeDia % 1 ? 1 : 0) + " in diameter × " +
      Y.fmt(holeDepth, holeDepth % 1 ? 1 : 0) + " in deep = " + Y.fmt(holeCuFt, 2) + " cu ft, minus the " +
      Y.fmt(postWidth, postWidth % 1 ? 1 : 0) + " in square post displacing " + Y.fmt(postCuFt, 2) +
      " cu ft, = " + Y.fmt(netPerPost, 2) + " cu ft per post × " + posts + " posts = " + Y.fmt(concreteCuFt, 2) +
      " cu ft. At about " + yieldCuFt.toFixed(3).replace(/0$/, "") + " cu ft per " + bagSize + " lb bag that is " +
      Y.fmt(bagsExact, 2) + " bags exactly, so buy " + bagsBuy + ". Assumes every post is set in concrete, " +
      "gates sit inside a run (not at an end), and post spacing matches your panel/rail length" +
      (style.mode === "panel" && spacing > panelWidth ? " — WARNING: your post spacing is wider than your panel width, so a panel will not span between posts; align them." : ".") +
      " Hardware is a rough estimate only — round up to the next box.";

    /* Cost: only from prices the user entered. */
    var currency = $("currency").value;
    var parts = [], totalCost = 0;
    function addPrice(id, qty, label) {
      var p = Y.num(id);
      if (p > 0 && qty > 0) { totalCost += qty * p; parts.push(qty.toLocaleString("en-US") + " " + label + " × " + currency + p.toFixed(2)); }
    }
    addPrice("price-unit", buyUnits, unitName);
    addPrice("price-post", posts, "posts");
    if (style.mode === "picket") addPrice("price-rail", railsBuy, "rails");
    addPrice("price-bag", bagsBuy, "concrete bags");
    addPrice("price-gate", gates, gates === 1 ? "gate" : "gates");
    var costText = "";
    if (parts.length) {
      costText = "Estimated cost at your prices: " + currency +
        totalCost.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) +
        " (" + parts.join(" + ") + ", before tax and delivery). Only the items you priced are included.";
    }
    $("r-cost").textContent = costText;

    $("shopping-list").textContent =
      "FENCE SHOPPING LIST — yard.devtechlabs.xyz\n" +
      Y.fmt(total, total % 1 ? 1 : 0) + " ft fence (" + style.label + ")" +
      (runs ? ", runs " + runs.join(" + ") + " ft" : "") +
      (gates ? ", " + gates + " × " + Y.fmt(gateWidth, gateWidth % 1 ? 1 : 0) + " ft gate" + (gates === 1 ? "" : "s") : ", no gate") +
      " — effective length " + Y.fmt(effective, effective % 1 ? 1 : 0) + " ft, " + sections + " sections at " +
      Y.fmt(spacing, spacing % 1 ? 1 : 0) + " ft post spacing\n" +
      (style.mode === "panel"
        ? "Panels (" + Y.fmt(panelWidth, panelWidth % 1 ? 1 : 0) + " ft): buy " + buyUnits + " (exact need " +
          Y.fmt(exactUnits, 2).replace(/\.?0+$/, "") + (waste ? ", includes " + waste + "% waste" : ", no spare") + ")\n"
        : "Pickets (" + Y.fmt(picketWidth, picketWidth % 1 ? 1 : 0) + " in wide, " + Y.fmt(picketGap, picketGap % 1 ? 1 : 0) +
          " in gap): buy " + buyUnits.toLocaleString("en-US") + " (exact need " + Y.fmt(exactUnits, 1) +
          ", includes " + waste + "% waste)\n" +
          "Rails: buy " + railsBuy + " (exact " + railsExact + " = " + sections + " sections × " + railsPer + " rails)\n") +
      "Posts: " + posts + " × " + postLengthBuy + " ft (" + endPosts + " end, " + corners + " corner, " + gatePosts + " gate, " + linePosts +
      " line; " + Y.fmt(fenceHeight, fenceHeight % 1 ? 1 : 0) + " ft fence buried " + Y.fmt(holeDepth, holeDepth % 1 ? 1 : 0) +
      " in) — gate/corner posts are usually heavier duty; post caps optional × " + posts + "\n" +
      "Concrete: " + bagsBuy + " × " + bagSize + " lb bags for " + concretedPosts + " posts (" + Y.fmt(netPerPost, 2) + " cu ft per post from a " +
      Y.fmt(holeDia, holeDia % 1 ? 1 : 0) + " × " + Y.fmt(holeDepth, holeDepth % 1 ? 1 : 0) + " in hole minus post, " +
      Y.fmt(perPostBags, 2) + " bags/post, exact total " + Y.fmt(bagsExact, 2) + " bags)\n" +
      "Hardware (rough estimate): " + hardwareText +
      (gates ? "; " + gates + " gate hinge/latch kit" + (gates === 1 ? "" : "s") : "") + "\n" +
      (costText ? costText + "\n" : "") +
      "Before digging: call 811 (US) for buried utilities, and check permit, HOA and property-line rules.";
  }

  Y.bind(["length", "runs", "corners", "layout", "height", "style", "panel-width", "picket-width", "picket-gap",
    "rails-per", "spacing", "gates", "gate-width", "hole-dia", "hole-depth", "post-width",
    "bag-size", "concrete-posts", "waste", "price-unit", "price-post", "price-rail", "price-bag", "price-gate",
    "currency"], update);
  Y.wireShop();
})();
