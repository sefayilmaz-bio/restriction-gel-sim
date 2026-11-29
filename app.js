/**
 * DigestLab — UI Controller, Agarose Gel Canvas & Restriction Map SVG Renderer
 */
(() => {
  const {
    ENZYMES,
    LADDERS,
    PRESETS,
    parseFasta,
    calcGC,
    findEnzymeCuts,
    digestDNA,
    calcRelativeMigration,
    getResolutionWindow,
    formatStickyEnd
  } = window.DigestEngine;

  const state = {
    header: "pUC19_Klonlama_Plazmidi_2686bp",
    sequence: "",
    circular: true,
    selectedEnzymes: new Set(["EcoRI", "BamHI", "HindIII", "PvuII", "ScaI"]),
    agarosePct: 1.0,
    runTime: 55,
    ladderId: "1kb",
    stain: "sybr",
    cuttersOnly: false,
    searchQuery: "",
    lastResult: null,
    bandHitboxes: []
  };

  // DOM References
  const el = {
    dnaInput: document.getElementById("dnaInput"),
    seqWarning: document.getElementById("seqWarning"),
    badgeLength: document.getElementById("badgeLength"),
    badgeGC: document.getElementById("badgeGC"),
    topoCircular: document.getElementById("topoCircular"),
    topoLinear: document.getElementById("topoLinear"),
    btnClearSeq: document.getElementById("btnClearSeq"),
    btnLoadSample: document.getElementById("btnLoadSample"),
    presetSelect: document.getElementById("presetSelect"),
    enzymeGrid: document.getElementById("enzymeGrid"),
    enzymeSearch: document.getElementById("enzymeSearch"),
    chkCuttersOnly: document.getElementById("chkCuttersOnly"),
    btnClearEnzymes: document.getElementById("btnClearEnzymes"),
    selectedCount: document.getElementById("selectedCount"),
    agarosePct: document.getElementById("agarosePct"),
    agarosePctVal: document.getElementById("agarosePctVal"),
    runTime: document.getElementById("runTime"),
    runTimeVal: document.getElementById("runTimeVal"),
    ladderSelect: document.getElementById("ladderSelect"),
    stainSelect: document.getElementById("stainSelect"),
    btnRunDigest: document.getElementById("btnRunDigest"),
    kpiCuts: document.getElementById("kpiCuts"),
    kpiFragments: document.getElementById("kpiFragments"),
    kpiRange: document.getElementById("kpiRange"),
    kpiWindow: document.getElementById("kpiWindow"),
    gelCanvas: document.getElementById("gelCanvas"),
    gelTooltip: document.getElementById("gelTooltip"),
    mapContainer: document.getElementById("mapContainer"),
    mapTopoBadge: document.getElementById("mapTopoBadge"),
    overhangList: document.getElementById("overhangList"),
    fragmentTableBody: document.getElementById("fragmentTableBody"),
    btnExportPNG: document.getElementById("btnExportPNG"),
    btnExportCSV: document.getElementById("btnExportCSV"),
    btnExportFASTA: document.getElementById("btnExportFASTA")
  };

  function formatFastaText(header, seq) {
    const wrapped = seq.match(/.{1,70}/g) || [];
    return `>${header}\n${wrapped.join("\n")}`;
  }

  function loadPreset(presetKey) {
    const preset = PRESETS[presetKey] || PRESETS.puc19;
    state.circular = preset.circular;
    state.selectedEnzymes = new Set(preset.defaultEnzymes);
    el.dnaInput.value = formatFastaText(preset.title, preset.sequence);
    syncTopologyButtons();
    parseAndRefresh();
  }

  function syncTopologyButtons() {
    el.topoCircular.classList.toggle("active", state.circular);
    el.topoLinear.classList.toggle("active", !state.circular);
    el.mapTopoBadge.textContent = state.circular ? "Dairesel" : "Lineer";
  }

  function parseAndRefresh() {
    const parsed = parseFasta(el.dnaInput.value);
    state.header = parsed.header;
    state.sequence = parsed.sequence;

    el.badgeLength.textContent = `${state.sequence.length.toLocaleString("tr-TR")} bp`;
    el.badgeGC.textContent = `GC: ${calcGC(state.sequence).toFixed(1)}%`;

    if (parsed.invalidCount > 0) {
      el.seqWarning.textContent = `${parsed.invalidCount} adet geçersiz karakter (A/T/G/C/N dışı) otomatik temizlendi.`;
      el.seqWarning.classList.remove("hidden");
    } else {
      el.seqWarning.classList.add("hidden");
    }

    renderEnzymeGrid();
    runSimulation();
  }

  function renderEnzymeGrid() {
    const query = state.searchQuery.trim().toLowerCase();
    el.selectedCount.textContent = String(state.selectedEnzymes.size);

    const frag = document.createDocumentFragment();
    for (const enz of ENZYMES) {
      const hits = state.sequence ? findEnzymeCuts(state.sequence, enz, state.circular).length : 0;
      if (state.cuttersOnly && hits === 0) continue;
      if (
        query &&
        !enz.name.toLowerCase().includes(query) &&
        !enz.site.toLowerCase().includes(query) &&
        !enz.endType.toLowerCase().includes(query)
      ) {
        continue;
      }

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "enzyme-chip" + (state.selectedEnzymes.has(enz.name) ? " selected" : "");
      btn.dataset.enzyme = enz.name;
      btn.innerHTML = `
        <div class="enzyme-chip-top">
          <span class="enzyme-name">${enz.name}</span>
          <span class="enzyme-hits ${hits > 0 ? "has-hits" : ""}">${hits} kesim</span>
        </div>
        <div class="enzyme-meta">${enz.site} · ${enz.endType}</div>
      `;
      btn.addEventListener("click", () => {
        if (state.selectedEnzymes.has(enz.name)) {
          state.selectedEnzymes.delete(enz.name);
        } else {
          state.selectedEnzymes.add(enz.name);
        }
        renderEnzymeGrid();
        runSimulation();
      });
      frag.appendChild(btn);
    }

    el.enzymeGrid.innerHTML = "";
    if (!frag.childNodes.length) {
      el.enzymeGrid.innerHTML = `<div style="grid-column:1/-1;color:var(--text-muted);font-size:0.8rem;padding:10px;">Kriterlere uygun enzim bulunamadı.</div>`;
    } else {
      el.enzymeGrid.appendChild(frag);
    }
  }

  function runSimulation() {
    const selected = ENZYMES.filter(e => state.selectedEnzymes.has(e.name));
    const result = digestDNA(state.sequence, selected, state.circular);
    state.lastResult = { selected, ...result };

    // KPIs
    el.kpiCuts.textContent = String(result.cuts.length);
    el.kpiFragments.textContent = String(result.fragments.length);
    if (result.fragments.length > 0) {
      const maxBp = result.fragments[0].length;
      const minBp = result.fragments[result.fragments.length - 1].length;
      el.kpiRange.textContent = `${maxBp.toLocaleString("tr-TR")} / ${minBp.toLocaleString("tr-TR")} bp`;
    } else {
      el.kpiRange.textContent = "—";
    }
    el.kpiWindow.textContent = getResolutionWindow(state.agarosePct);

    renderGel(selected, result);
    renderMap(result);
    renderOverhangs(selected);
    renderTable(result.fragments);
  }

  function renderGel(selected, combinedResult) {
    const canvas = el.gelCanvas;
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    state.bandHitboxes = [];

    // Stain Palette
    const palettes = {
      sybr: {
        bgTop: "#050a0e",
        bgBot: "#08141a",
        gelBox: "#091820",
        bandColor: "52, 211, 153",
        ladderColor: "56, 189, 248",
        textColor: "#cbe6f7",
        wellFill: "#020508",
        wellStroke: "#1e3a4c"
      },
      etbr: {
        bgTop: "#0c070a",
        bgBot: "#1a0b10",
        gelBox: "#190c12",
        bandColor: "251, 146, 60",
        ladderColor: "251, 191, 36",
        textColor: "#fde6d2",
        wellFill: "#050203",
        wellStroke: "#4d2332"
      },
      invert: {
        bgTop: "#f8fafc",
        bgBot: "#eef2f6",
        gelBox: "#ffffff",
        bandColor: "15, 23, 42",
        ladderColor: "30, 64, 175",
        textColor: "#0f172a",
        wellFill: "#cbd5e1",
        wellStroke: "#64748b"
      }
    };
    const pal = palettes[state.stain] || palettes.sybr;

    // Clear & Background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, pal.bgTop);
    bgGrad.addColorStop(1, pal.bgBot);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Gel slab boundaries
    const padLeft = 74;
    const padRight = 22;
    const padTop = 56;
    const padBot = 26;
    const gelX = padLeft;
    const gelY = padTop;
    const gelW = W - padLeft - padRight;
    const gelH = H - padTop - padBot;

    ctx.fillStyle = pal.gelBox;
    ctx.strokeStyle = pal.wellStroke;
    ctx.lineWidth = 1.5;
    ctx.fillRect(gelX, gelY, gelW, gelH);
    ctx.strokeRect(gelX, gelY, gelW, gelH);

    // Build Lanes: Ladder, Uncut, Combined Digest, + up to 3 individual enzymes
    const ladder = LADDERS[state.ladderId] || LADDERS["1kb"];
    const lanes = [
      {
        label: ladder.name,
        isLadder: true,
        bands: ladder.bands.map(bp => ({
          bp,
          bright: ladder.bright.includes(bp),
          info: `${ladder.name} Ladder · ${bp.toLocaleString("tr-TR")} bp`
        }))
      }
    ];

    if (state.sequence.length > 0) {
      lanes.push({
        label: "Kesilmemiş",
        isLadder: false,
        bands: [{
          bp: state.sequence.length,
          supercoiled: state.circular,
          massRatio: 1.0,
          info: `Kesilmemiş kontrol (${state.circular ? "süpersarmal plazmid" : "lineer"}) · ${state.sequence.length.toLocaleString("tr-TR")} bp`
        }]
      });

      lanes.push({
        label: selected.length > 1 ? "Çoklu Kesim" : (selected[0]?.name || "Kesim"),
        isLadder: false,
        bands: combinedResult.fragments.map(f => ({
          bp: f.length,
          supercoiled: f.uncutCircular,
          massRatio: Math.max(0.18, f.length / state.sequence.length),
          info: `Fragment #${f.rank}: ${f.length.toLocaleString("tr-TR")} bp (${f.leftEnzyme} – ${f.rightEnzyme}, ${f.start}..${f.end})`
        }))
      });

      // Add up to 3 single-enzyme comparison lanes when multiple enzymes selected
      if (selected.length > 1) {
        const previewEnzymes = selected.slice(0, 3);
        for (const enz of previewEnzymes) {
          const singleRes = digestDNA(state.sequence, [enz], state.circular);
          lanes.push({
            label: enz.name,
            isLadder: false,
            bands: singleRes.fragments.map(f => ({
              bp: f.length,
              supercoiled: f.uncutCircular,
              massRatio: Math.max(0.18, f.length / state.sequence.length),
              info: `${enz.name} tekli kesim: ${f.length.toLocaleString("tr-TR")} bp (${f.start}..${f.end})`
            }))
          });
        }
      }
    }

    const laneCount = lanes.length;
    const laneSlot = gelW / laneCount;
    const wellW = Math.min(54, laneSlot * 0.62);
    const wellH = 11;
    const wellY = gelY + 12;
    const trackStartY = wellY + wellH + 8;
    const trackHeight = gelH - (trackStartY - gelY) - 12;

    // Header Title + Metadata
    ctx.fillStyle = pal.textColor;
    ctx.font = "600 11px Consolas, monospace";
    ctx.textAlign = "left";
    ctx.fillText(`Agaroz: ${state.agarosePct.toFixed(1)}%   Süre: ${state.runTime} dk (100 V)`, gelX, 20);
    ctx.textAlign = "right";
    ctx.fillText("(-) Katot → (+) Anot", gelX + gelW, 20);

    let lastLadderLabelY = -999;

    // Draw each lane
    lanes.forEach((lane, i) => {
      const cx = gelX + laneSlot * (i + 0.5);
      const bx = cx - wellW / 2;

      // Lane label above well
      ctx.fillStyle = pal.textColor;
      ctx.font = "600 10.5px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(lane.label, cx, gelY - 9);

      // Well rectangle
      ctx.fillStyle = pal.wellFill;
      ctx.strokeStyle = pal.wellStroke;
      ctx.lineWidth = 1;
      ctx.fillRect(bx, wellY, wellW, wellH);
      ctx.strokeRect(bx, wellY, wellW, wellH);

      // Co-migrating band grouping (bands within 3px sum intensity)
      const rgb = lane.isLadder ? pal.ladderColor : pal.bandColor;
      for (const band of lane.bands) {
        const rel = calcRelativeMigration(band.bp, state.agarosePct, state.runTime, Boolean(band.supercoiled));
        if (rel > 1.03) continue; // ran off gel
        const clampedRel = Math.max(0.02, Math.min(0.99, rel));
        const by = trackStartY + clampedRel * trackHeight;

        const alpha = lane.isLadder
          ? (band.bright ? 0.96 : 0.68)
          : Math.min(0.98, 0.32 + Math.sqrt(band.massRatio || 0.5) * 0.72);
        const thickness = lane.isLadder
          ? (band.bright ? 4.2 : 2.6)
          : Math.max(2.2, Math.min(5.2, 2.0 + (band.massRatio || 0.4) * 3.4));

        // UV glow effect (non-inverted modes)
        ctx.save();
        if (state.stain !== "invert") {
          ctx.shadowColor = `rgba(${rgb}, ${alpha * 0.85})`;
          ctx.shadowBlur = 9;
        }
        ctx.fillStyle = `rgba(${rgb}, ${alpha})`;
        ctx.beginPath();
        ctx.roundRect(bx + 2, by - thickness / 2, wellW - 4, thickness, 2);
        ctx.fill();
        ctx.restore();

        // Left scale ticks for ladder bands (with collision avoidance)
        if (lane.isLadder) {
          ctx.strokeStyle = pal.wellStroke;
          ctx.beginPath();
          ctx.moveTo(gelX - 5, by);
          ctx.lineTo(gelX, by);
          ctx.stroke();

          if (by - lastLadderLabelY >= 12 || band.bright) {
            const drawY = Math.max(by, lastLadderLabelY + 11.5);
            ctx.fillStyle = pal.textColor;
            ctx.font = band.bright ? "700 10px Consolas, monospace" : "10px Consolas, monospace";
            ctx.textAlign = "right";
            const labelTxt = band.bp >= 1000
              ? `${(band.bp / 1000).toFixed(band.bp % 1000 === 0 ? 0 : 1)} kb`
              : `${band.bp}`;
            ctx.fillText(labelTxt, gelX - 8, drawY + 3.5);
            lastLadderLabelY = drawY;
          }
        }

        state.bandHitboxes.push({
          x: bx,
          y: by - 6,
          w: wellW,
          h: 12,
          bp: band.bp,
          lane: lane.label,
          info: band.info,
          mm: (clampedRel * 80).toFixed(1)
        });
      }
    });

    // Polarity signs on left edge
    ctx.fillStyle = pal.textColor;
    ctx.font = "700 12px Consolas, monospace";
    ctx.textAlign = "center";
    ctx.fillText("−", 18, wellY + 10);
    ctx.fillText("+", 18, gelY + gelH - 6);
  }

  function renderMap(result) {
    const container = el.mapContainer;
    const L = state.sequence.length;
    if (!L) {
      container.innerHTML = `<div style="color:var(--text-muted);font-size:0.82rem;">Harita için DNA sekansı girin.</div>`;
      return;
    }

    if (state.circular) {
      // Circular Plasmid SVG Map with generous horizontal label room & collision spacing
      const W = 430;
      const H = 310;
      const cx = W / 2;
      const cy = H / 2;
      const r = 82;

      let markersSvg = "";
      const cuts = result.cuts;
      const maxLabels = 16;
      const displayCuts = cuts.slice(0, maxLabels);
      const placedYRight = [];
      const placedYLeft = [];

      displayCuts.forEach((c) => {
        const angle = (c.cutPos / L) * Math.PI * 2 - Math.PI / 2;
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        const x1 = cx + cosA * (r - 7);
        const y1 = cy + sinA * (r - 7);
        const x2 = cx + cosA * (r + 12);
        const y2 = cy + sinA * (r + 12);

        const isRight = cosA >= 0;
        const list = isRight ? placedYRight : placedYLeft;
        let ly = cy + sinA * (r + 22);
        ly = Math.max(18, Math.min(H - 18, ly));
        for (let iter = 0; iter < 8; iter++) {
          const clash = list.find(py => Math.abs(py - ly) < 14);
          if (clash === undefined) break;
          ly += ly >= cy ? 14 : -14;
          ly = Math.max(16, Math.min(H - 16, ly));
        }
        list.push(ly);

        const elbowX = isRight ? Math.max(x2 + 8, cx + r + 24) : Math.min(x2 - 8, cx - r - 24);
        const anchor = isRight ? "start" : "end";
        const textX = isRight ? elbowX + 4 : elbowX - 4;

        markersSvg += `
          <polyline points="${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)} ${elbowX.toFixed(1)},${ly.toFixed(1)}" fill="none" stroke="${c.color}" stroke-width="1.6" />
          <circle cx="${(cx + cosA * r).toFixed(1)}" cy="${(cy + sinA * r).toFixed(1)}" r="3.2" fill="${c.color}" />
          <text x="${textX.toFixed(1)}" y="${ly.toFixed(1)}" fill="${c.color}" font-size="10" font-family="Consolas, monospace" text-anchor="${anchor}" dominant-baseline="middle">${c.enzyme} (${c.cutPos})</text>
        `;
      });

      const truncNote = cuts.length > maxLabels
        ? `<text x="${cx}" y="${H - 6}" fill="#93a6c4" font-size="9" text-anchor="middle">+${cuts.length - maxLabels} ek kesim noktası</text>`
        : "";
      const shortTitle = state.header.length > 15 ? state.header.slice(0, 14) + "…" : state.header;

      container.innerHTML = `
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Dairesel plazmid restriksiyon haritası">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#263c5e" stroke-width="11" />
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="4 3" opacity="0.5" />
          ${markersSvg}
          <text x="${cx}" y="${cy - 10}" fill="#f1f5f9" font-size="11" font-weight="700" text-anchor="middle">${escapeXml(shortTitle)}</text>
          <text x="${cx}" y="${cy + 7}" fill="#38bdf8" font-size="11" font-family="Consolas, monospace" text-anchor="middle">${L.toLocaleString("tr-TR")} bp</text>
          <text x="${cx}" y="${cy + 23}" fill="#93a6c4" font-size="9.5" text-anchor="middle">${result.fragments.length} fragment</text>
          ${truncNote}
        </svg>
      `;
    } else {
      // Linear Restriction Map
      const W = 400;
      const H = 190;
      const startX = 28;
      const endX = W - 28;
      const trackY = 98;
      const trackW = endX - startX;

      let marks = "";
      result.cuts.slice(0, 20).forEach((c, idx) => {
        const x = startX + (c.cutPos / L) * trackW;
        const above = idx % 2 === 0;
        const yEnd = above ? trackY - 26 : trackY + 26;
        const yTxt = above ? trackY - 34 : trackY + 38;
        marks += `
          <line x1="${x.toFixed(1)}" y1="${trackY}" x2="${x.toFixed(1)}" y2="${yEnd}" stroke="${c.color}" stroke-width="2" />
          <circle cx="${x.toFixed(1)}" cy="${trackY}" r="3.5" fill="${c.color}" />
          <text x="${x.toFixed(1)}" y="${yTxt}" fill="${c.color}" font-size="9.5" font-family="Consolas, monospace" text-anchor="middle">${c.enzyme} (${c.cutPos})</text>
        `;
      });

      container.innerHTML = `
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Lineer DNA restriksiyon haritası">
          <text x="${startX}" y="22" fill="#f1f5f9" font-size="11" font-weight="700">${escapeXml(state.header.slice(0, 32))}</text>
          <text x="${endX}" y="22" fill="#38bdf8" font-size="10.5" font-family="Consolas, monospace" text-anchor="end">${L.toLocaleString("tr-TR")} bp</text>
          <rect x="${startX}" y="${trackY - 5}" width="${trackW}" height="10" rx="5" fill="#1e3454" stroke="#38bdf8" stroke-width="1.2" />
          <text x="${startX}" y="${trackY + 20}" fill="#93a6c4" font-size="9" font-family="Consolas, monospace">5' (1)</text>
          <text x="${endX}" y="${trackY + 20}" fill="#93a6c4" font-size="9" font-family="Consolas, monospace" text-anchor="end">3' (${L})</text>
          ${marks}
        </svg>
      `;
    }
  }

  function renderOverhangs(selected) {
    if (!selected.length) {
      el.overhangList.innerHTML = `<div style="color:var(--text-muted);font-size:0.78rem;">Uç yapısını görmek için en az bir enzim seçin.</div>`;
      return;
    }
    el.overhangList.innerHTML = selected.map(enz => `
      <div class="overhang-item">
        <div>
          <strong style="color:${enz.color}">${enz.name}</strong>
          <div class="overhang-diagram">${escapeXml(formatStickyEnd(enz))}</div>
        </div>
        <span class="overhang-tag">${enz.endType}</span>
      </div>
    `).join("");
  }

  function renderTable(fragments) {
    if (!fragments.length) {
      el.fragmentTableBody.innerHTML = `<tr><td colspan="8" style="text-align:center;color:var(--text-muted);">DNA sekansı bekleniyor.</td></tr>`;
      return;
    }

    el.fragmentTableBody.innerHTML = fragments.map(f => {
      const rel = calcRelativeMigration(f.length, state.agarosePct, state.runTime, Boolean(f.uncutCircular));
      const mmText = rel > 1.03 ? "Jelden çıktı" : `${(Math.max(0.02, rel) * 80).toFixed(1)} mm`;
      return `
        <tr>
          <td>#${f.rank}</td>
          <td><strong>${f.length.toLocaleString("tr-TR")}</strong></td>
          <td>${f.start.toLocaleString("tr-TR")} – ${f.end.toLocaleString("tr-TR")}</td>
          <td>${escapeXml(f.leftEnzyme)}</td>
          <td>${escapeXml(f.rightEnzyme)}</td>
          <td>${f.gc.toFixed(1)}%</td>
          <td>${f.massPct.toFixed(1)}%</td>
          <td>${mmText}</td>
        </tr>
      `;
    }).join("");
  }

  function escapeXml(str) {
    return String(str).replace(/[&<>"']/g, ch => (
      { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[ch]
    ));
  }

  // Export helpers
  function downloadBlob(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function exportCSV() {
    if (!state.lastResult || !state.lastResult.fragments.length) return;
    const header = "Rank,Length_bp,Start,End,Left_Enzyme,Right_Enzyme,GC_Percent,Mass_Percent,Est_Migration_mm\n";
    const rows = state.lastResult.fragments.map(f => {
      const rel = calcRelativeMigration(f.length, state.agarosePct, state.runTime, Boolean(f.uncutCircular));
      const mm = rel > 1.03 ? "RunOff" : (Math.max(0.02, rel) * 80).toFixed(1);
      return [
        f.rank, f.length, f.start, f.end,
        `"${f.leftEnzyme}"`, `"${f.rightEnzyme}"`,
        f.gc.toFixed(2), f.massPct.toFixed(2), mm
      ].join(",");
    }).join("\n");
    downloadBlob(header + rows, `${state.header}_digest_fragments.csv`, "text/csv;charset=utf-8");
  }

  function exportFASTA() {
    if (!state.lastResult || !state.lastResult.fragments.length) return;
    const fasta = state.lastResult.fragments.map(f => {
      const wrapped = (f.sequence.match(/.{1,70}/g) || []).join("\n");
      return `>${state.header}_frag${f.rank}_${f.length}bp_${f.leftEnzyme}-${f.rightEnzyme}_${f.start}-${f.end}\n${wrapped}`;
    }).join("\n");
    downloadBlob(fasta, `${state.header}_fragments.fasta`, "text/plain;charset=utf-8");
  }

  function exportPNG() {
    const link = document.createElement("a");
    link.download = `${state.header}_agarose_gel.png`;
    link.href = el.gelCanvas.toDataURL("image/png");
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  // Interactive Canvas Tooltip
  el.gelCanvas.addEventListener("mousemove", (evt) => {
    const rect = el.gelCanvas.getBoundingClientRect();
    const scaleX = el.gelCanvas.width / rect.width;
    const scaleY = el.gelCanvas.height / rect.height;
    const mx = (evt.clientX - rect.left) * scaleX;
    const my = (evt.clientY - rect.top) * scaleY;

    const hit = state.bandHitboxes.find(b => mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h);
    if (hit) {
      el.gelTooltip.innerHTML = `<strong>${hit.lane}</strong><br>${escapeXml(hit.info)}<br>Göç: ~${hit.mm} mm`;
      el.gelTooltip.style.left = `${Math.min(rect.width - 210, Math.max(8, evt.clientX - rect.left + 12))}px`;
      el.gelTooltip.style.top = `${Math.max(8, evt.clientY - rect.top - 52)}px`;
      el.gelTooltip.classList.remove("hidden");
    } else {
      el.gelTooltip.classList.add("hidden");
    }
  });

  el.gelCanvas.addEventListener("mouseleave", () => {
    el.gelTooltip.classList.add("hidden");
  });

  // Event Listeners
  el.btnLoadSample.addEventListener("click", () => loadPreset(el.presetSelect.value));
  el.presetSelect.addEventListener("change", () => loadPreset(el.presetSelect.value));
  el.dnaInput.addEventListener("input", parseAndRefresh);
  el.btnClearSeq.addEventListener("click", () => {
    el.dnaInput.value = "";
    parseAndRefresh();
  });

  el.topoCircular.addEventListener("click", () => {
    state.circular = true;
    syncTopologyButtons();
    renderEnzymeGrid();
    runSimulation();
  });

  el.topoLinear.addEventListener("click", () => {
    state.circular = false;
    syncTopologyButtons();
    renderEnzymeGrid();
    runSimulation();
  });

  el.enzymeSearch.addEventListener("input", (e) => {
    state.searchQuery = e.target.value;
    renderEnzymeGrid();
  });

  el.chkCuttersOnly.addEventListener("change", (e) => {
    state.cuttersOnly = e.target.checked;
    renderEnzymeGrid();
  });

  el.btnClearEnzymes.addEventListener("click", () => {
    state.selectedEnzymes.clear();
    renderEnzymeGrid();
    runSimulation();
  });

  el.agarosePct.addEventListener("input", (e) => {
    state.agarosePct = parseFloat(e.target.value);
    el.agarosePctVal.textContent = `${state.agarosePct.toFixed(1)}%`;
    runSimulation();
  });

  el.runTime.addEventListener("input", (e) => {
    state.runTime = parseInt(e.target.value, 10);
    el.runTimeVal.textContent = `${state.runTime} dk`;
    runSimulation();
  });

  el.ladderSelect.addEventListener("change", (e) => {
    state.ladderId = e.target.value;
    runSimulation();
  });

  el.stainSelect.addEventListener("change", (e) => {
    state.stain = e.target.value;
    runSimulation();
  });

  el.btnRunDigest.addEventListener("click", parseAndRefresh);
  el.btnExportPNG.addEventListener("click", exportPNG);
  el.btnExportCSV.addEventListener("click", exportCSV);
  el.btnExportFASTA.addEventListener("click", exportFASTA);

  // Initial load with pUC19 preset
  loadPreset("puc19");
})();
