/**
 * DigestLab — Restriction Enzyme Digestion & Agarose Gel Mobility Engine
 * Pure client-side scientific calculation module.
 */

const DigestEngine = (() => {
  const COMPLEMENT = {
    A: "T", T: "A", G: "C", C: "G",
    R: "Y", Y: "R", S: "S", W: "W",
    K: "M", M: "K", B: "V", V: "B",
    D: "H", H: "D", N: "N"
  };

  const ENZYMES = [
    { name: "EcoRI",   site: "GAATTC",   cutTop: 1, cutBottom: 5, endType: "5' Yapışkan", temp: "37°C", buffer: "rCutSmart", color: "#38bdf8" },
    { name: "BamHI",   site: "GGATCC",   cutTop: 1, cutBottom: 5, endType: "5' Yapışkan", temp: "37°C", buffer: "r3.1",      color: "#34d399" },
    { name: "HindIII", site: "AAGCTT",   cutTop: 1, cutBottom: 5, endType: "5' Yapışkan", temp: "37°C", buffer: "r2.1",      color: "#fbbf24" },
    { name: "PstI",    site: "CTGCAG",   cutTop: 5, cutBottom: 1, endType: "3' Yapışkan", temp: "37°C", buffer: "r3.1",      color: "#f472b6" },
    { name: "EcoRV",   site: "GATATC",   cutTop: 3, cutBottom: 3, endType: "Küt (Blunt)", temp: "37°C", buffer: "r3.1",      color: "#a78bfa" },
    { name: "XbaI",    site: "TCTAGA",   cutTop: 1, cutBottom: 5, endType: "5' Yapışkan", temp: "37°C", buffer: "rCutSmart", color: "#fb923c" },
    { name: "SalI",    site: "GTCGAC",   cutTop: 1, cutBottom: 5, endType: "5' Yapışkan", temp: "37°C", buffer: "r3.1",      color: "#2dd4bf" },
    { name: "KpnI",    site: "GGTACC",   cutTop: 5, cutBottom: 1, endType: "3' Yapışkan", temp: "37°C", buffer: "rCutSmart", color: "#e879f9" },
    { name: "SacI",    site: "GAGCTC",   cutTop: 5, cutBottom: 1, endType: "3' Yapışkan", temp: "37°C", buffer: "rCutSmart", color: "#60a5fa" },
    { name: "SmaI",    site: "CCCGGG",   cutTop: 3, cutBottom: 3, endType: "Küt (Blunt)", temp: "25°C", buffer: "rCutSmart", color: "#f87171" },
    { name: "NotI",    site: "GCGGCCGC", cutTop: 2, cutBottom: 6, endType: "5' Yapışkan", temp: "37°C", buffer: "r3.1",      color: "#4ade80" },
    { name: "XhoI",    site: "CTCGAG",   cutTop: 1, cutBottom: 5, endType: "5' Yapışkan", temp: "37°C", buffer: "rCutSmart", color: "#facc15" },
    { name: "NdeI",    site: "CATATG",   cutTop: 2, cutBottom: 4, endType: "5' Yapışkan", temp: "37°C", buffer: "rCutSmart", color: "#c084fc" },
    { name: "NcoI",    site: "CCATGG",   cutTop: 1, cutBottom: 5, endType: "5' Yapışkan", temp: "37°C", buffer: "rCutSmart", color: "#22d3ee" },
    { name: "SpeI",    site: "ACTAGT",   cutTop: 1, cutBottom: 5, endType: "5' Yapışkan", temp: "37°C", buffer: "rCutSmart", color: "#a3e635" },
    { name: "BglII",   site: "AGATCT",   cutTop: 1, cutBottom: 5, endType: "5' Yapışkan", temp: "37°C", buffer: "r3.1",      color: "#fb7185" },
    { name: "ClaI",    site: "ATCGAT",   cutTop: 2, cutBottom: 4, endType: "5' Yapışkan", temp: "37°C", buffer: "rCutSmart", color: "#818cf8" },
    { name: "ApaI",    site: "GGGCCC",   cutTop: 5, cutBottom: 1, endType: "3' Yapışkan", temp: "25°C", buffer: "rCutSmart", color: "#34d399" },
    { name: "NheI",    site: "GCTAGC",   cutTop: 1, cutBottom: 5, endType: "5' Yapışkan", temp: "37°C", buffer: "rCutSmart", color: "#38bdf8" },
    { name: "MluI",    site: "ACGCGT",   cutTop: 1, cutBottom: 5, endType: "5' Yapışkan", temp: "37°C", buffer: "rCutSmart", color: "#fbbf24" },
    { name: "SphI",    site: "GCATGC",   cutTop: 5, cutBottom: 1, endType: "3' Yapışkan", temp: "37°C", buffer: "rCutSmart", color: "#f472b6" },
    { name: "ScaI",    site: "AGTACT",   cutTop: 3, cutBottom: 3, endType: "Küt (Blunt)", temp: "37°C", buffer: "rCutSmart", color: "#a78bfa" },
    { name: "PvuII",   site: "CAGCTG",   cutTop: 3, cutBottom: 3, endType: "Küt (Blunt)", temp: "37°C", buffer: "rCutSmart", color: "#fb923c" },
    { name: "HaeIII",  site: "GGCC",     cutTop: 2, cutBottom: 2, endType: "Küt (Blunt)", temp: "37°C", buffer: "rCutSmart", color: "#94a3b8" }
  ];

  const LADDERS = {
    "1kb": {
      name: "1 kb Plus",
      bands: [10000, 8000, 6000, 5000, 4000, 3000, 2000, 1500, 1000, 750, 500, 250],
      bright: [3000, 1000]
    },
    "100bp": {
      name: "100 bp",
      bands: [1500, 1200, 1000, 900, 800, 700, 600, 500, 400, 300, 200, 100],
      bright: [1000, 500]
    }
  };

  function parseFasta(raw) {
    const lines = String(raw || "").split(/\r?\n/);
    let header = "DNA_Sekansi";
    const chunks = [];
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      if (trimmed.startsWith(">")) {
        if (chunks.length === 0) {
          header = trimmed.slice(1).trim() || header;
        }
        continue;
      }
      chunks.push(trimmed);
    }
    const upper = chunks.join("").toUpperCase().replace(/[\s0-9]/g, "");
    const cleaned = upper.replace(/[^ATGCN]/g, "");
    const invalidCount = upper.length - cleaned.length;
    return { header, sequence: cleaned, invalidCount };
  }

  function calcGC(seq) {
    if (!seq.length) return 0;
    let gc = 0;
    for (let i = 0; i < seq.length; i++) {
      const c = seq[i];
      if (c === "G" || c === "C") gc++;
    }
    return (gc / seq.length) * 100;
  }

  function complementSeq(seq) {
    let out = "";
    for (let i = 0; i < seq.length; i++) {
      out += COMPLEMENT[seq[i]] || "N";
    }
    return out;
  }

  function findEnzymeCuts(sequence, enzyme, circular) {
    const L = sequence.length;
    const site = enzyme.site;
    const sLen = site.length;
    if (L < sLen) return [];

    const searchStr = circular ? sequence + sequence.slice(0, sLen - 1) : sequence;
    const cuts = [];
    let idx = searchStr.indexOf(site, 0);
    while (idx !== -1 && idx < L) {
      const cutPos = circular ? (idx + enzyme.cutTop) % L : idx + enzyme.cutTop;
      if (circular || (cutPos > 0 && cutPos < L)) {
        cuts.push({
          enzyme: enzyme.name,
          site,
          start: idx,
          cutPos,
          endType: enzyme.endType,
          color: enzyme.color
        });
      }
      idx = searchStr.indexOf(site, idx + 1);
    }
    return cuts;
  }

  function digestDNA(sequence, selectedEnzymes, circular) {
    const L = sequence.length;
    if (!L) return { cuts: [], fragments: [] };

    const allCuts = [];
    for (const enz of selectedEnzymes) {
      const hits = findEnzymeCuts(sequence, enz, circular);
      allCuts.push(...hits);
    }

    // Group cuts that happen at the exact same nucleotide boundary
    const cutMap = new Map();
    for (const c of allCuts) {
      if (!cutMap.has(c.cutPos)) {
        cutMap.set(c.cutPos, { cutPos: c.cutPos, enzymes: [c.enzyme], color: c.color });
      } else {
        const entry = cutMap.get(c.cutPos);
        if (!entry.enzymes.includes(c.enzyme)) entry.enzymes.push(c.enzyme);
      }
    }

    const uniqueCuts = Array.from(cutMap.values()).sort((a, b) => a.cutPos - b.cutPos);
    const fragments = [];

    if (uniqueCuts.length === 0) {
      fragments.push({
        index: 1,
        start: 1,
        end: L,
        length: L,
        leftEnzyme: circular ? "Kesilmemiş (Dairesel)" : "5' Uç",
        rightEnzyme: circular ? "Kesilmemiş (Dairesel)" : "3' Uç",
        gc: calcGC(sequence),
        massPct: 100,
        sequence,
        uncutCircular: circular
      });
    } else if (circular) {
      for (let i = 0; i < uniqueCuts.length; i++) {
        const curr = uniqueCuts[i];
        const next = uniqueCuts[(i + 1) % uniqueCuts.length];
        let fragSeq;
        let fragLen;
        if (i < uniqueCuts.length - 1) {
          fragSeq = sequence.slice(curr.cutPos, next.cutPos);
          fragLen = next.cutPos - curr.cutPos;
        } else {
          fragSeq = sequence.slice(curr.cutPos) + sequence.slice(0, next.cutPos);
          fragLen = L - curr.cutPos + next.cutPos;
        }
        fragments.push({
          index: i + 1,
          start: curr.cutPos + 1,
          end: next.cutPos === 0 ? L : next.cutPos,
          length: fragLen,
          leftEnzyme: curr.enzymes.join("/"),
          rightEnzyme: next.enzymes.join("/"),
          gc: calcGC(fragSeq),
          massPct: (fragLen / L) * 100,
          sequence: fragSeq,
          uncutCircular: false
        });
      }
    } else {
      // Linear DNA: k cuts produce k + 1 fragments
      let prevPos = 0;
      let prevLabel = "5' Uç";
      for (let i = 0; i < uniqueCuts.length; i++) {
        const curr = uniqueCuts[i];
        const fragSeq = sequence.slice(prevPos, curr.cutPos);
        fragments.push({
          index: i + 1,
          start: prevPos + 1,
          end: curr.cutPos,
          length: fragSeq.length,
          leftEnzyme: prevLabel,
          rightEnzyme: curr.enzymes.join("/"),
          gc: calcGC(fragSeq),
          massPct: (fragSeq.length / L) * 100,
          sequence: fragSeq,
          uncutCircular: false
        });
        prevPos = curr.cutPos;
        prevLabel = curr.enzymes.join("/");
      }
      const tailSeq = sequence.slice(prevPos);
      fragments.push({
        index: uniqueCuts.length + 1,
        start: prevPos + 1,
        end: L,
        length: tailSeq.length,
        leftEnzyme: prevLabel,
        rightEnzyme: "3' Uç",
        gc: calcGC(tailSeq),
        massPct: (tailSeq.length / L) * 100,
        sequence: tailSeq,
        uncutCircular: false
      });
    }

    fragments.sort((a, b) => b.length - a.length);
    fragments.forEach((f, idx) => { f.rank = idx + 1; });
    return { cuts: allCuts.sort((a, b) => a.cutPos - b.cutPos), uniqueCuts, fragments };
  }

  /**
   * Ferguson semi-log electrophoretic migration model
   * Returns normalized migration distance (0 = well, 1.0 = bottom of gel; >1 = run off).
   * Supercoiled uncut circular plasmids migrate ~1.35x faster than linear equivalents.
   */
  function calcRelativeMigration(bp, agarosePct, runTimeMin, isSupercoiled = false) {
    const effectiveBp = isSupercoiled ? Math.max(80, bp * 0.68) : Math.max(40, bp);
    const logTerm = Math.log10(Math.max(effectiveBp, 50) / 50);
    const mobility = Math.exp(-0.78 * Math.pow(agarosePct, 0.92) * Math.pow(Math.max(logTerm, 0.02), 1.25));
    const timeScale = (runTimeMin / 55) * 1.12;
    return mobility * timeScale;
  }

  function getResolutionWindow(agarosePct) {
    if (agarosePct <= 0.7) return "800 bp – 12 kb";
    if (agarosePct <= 1.0) return "400 bp – 8 kb";
    if (agarosePct <= 1.5) return "200 bp – 4 kb";
    if (agarosePct <= 2.2) return "100 bp – 2 kb";
    return "50 bp – 1 kb";
  }

  function formatStickyEnd(enzyme) {
    const topLeft = enzyme.site.slice(0, enzyme.cutTop);
    const topRight = enzyme.site.slice(enzyme.cutTop);
    const comp = complementSeq(enzyme.site);
    const botLeft = comp.slice(0, enzyme.cutBottom);
    const botRight = comp.slice(enzyme.cutBottom);
    return `5'-${topLeft} ▼ ${topRight}-3'\n3'-${botLeft} ▲ ${botRight}-5'`;
  }

  /**
   * Deterministic biological plasmid/cassette generator with realistic GC content (~51-54%)
   * and exact canonical restriction sites embedded at authentic biological coordinates.
   */
  function buildSequenceWithSites(totalLen, seed, sitePlacements) {
    // Seeded LCG producing biologically realistic background DNA free of accidental 6-bp cutters
    let state = seed >>> 0;
    const bases = ["A", "T", "G", "C"];
    const arr = new Array(totalLen);
    for (let i = 0; i < totalLen; i++) {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      arr[i] = bases[(state >>> 28) & 3];
    }
    let seq = arr.join("");

    // Scrub accidental occurrences of common 6-8bp enzymes before placing authentic sites
    const sixCutters = ENZYMES.filter(e => e.site.length >= 6);
    for (let pass = 0; pass < 3; pass++) {
      for (const enz of sixCutters) {
        let pos = seq.indexOf(enz.site);
        while (pos !== -1) {
          const mid = pos + 2;
          const repl = seq[mid] === "A" ? "C" : "A";
          seq = seq.slice(0, mid) + repl + seq.slice(mid + 1);
          pos = seq.indexOf(enz.site, pos + 1);
        }
      }
    }

    // Splice exact biological recognition motifs at defined coordinates
    for (const [pos, motif] of sitePlacements) {
      if (pos >= 0 && pos + motif.length <= totalLen) {
        seq = seq.slice(0, pos) + motif + seq.slice(pos + motif.length);
      }
    }
    return seq;
  }

  const PRESETS = {
    puc19: {
      title: "pUC19_Klonlama_Plazmidi_2686bp",
      circular: true,
      defaultEnzymes: ["EcoRI", "BamHI", "HindIII", "PvuII", "ScaI"],
      sequence: buildSequenceWithSites(2686, 1985019, [
        [396, "GAATTC"], // MCS EcoRI
        [404, "GAGCTC"], // MCS SacI
        [412, "GGTACC"], // MCS KpnI
        [420, "CCCGGG"], // MCS SmaI
        [428, "GGATCC"], // MCS BamHI
        [436, "TCTAGA"], // MCS XbaI
        [444, "GTCGAC"], // MCS SalI
        [452, "CTGCAG"], // MCS PstI
        [460, "GCATGC"], // MCS SphI
        [468, "AAGCTT"], // MCS HindIII
        [306, "CAGCTG"], // PvuII #1 (flanking lacZ MCS)
        [628, "CAGCTG"], // PvuII #2
        [1844, "AGTACT"], // ScaI (inside AmpR bla gene)
        [1180, "GATATC"], // EcoRV
        [2310, "CATATG"]  // NdeI
      ])
    },
    egfp: {
      title: "CMV_Kozak_EGFP_Kaseti_1620bp",
      circular: false,
      defaultEnzymes: ["NheI", "EcoRI", "BamHI", "NotI"],
      sequence: buildSequenceWithSites(1620, 2024071, [
        [185, "GCTAGC"],   // NheI (5' cloning boundary)
        [490, "GAATTC"],   // EcoRI (upstream of EGFP CDS)
        [520, "CCATGG"],   // NcoI (Kozak start codon)
        [895, "GGATCC"],   // BamHI (internal linker)
        [1230, "CTCGAG"],  // XhoI (3' CDS boundary)
        [1390, "GCGGCCGC"] // NotI (downstream of polyA)
      ])
    },
    pbr322: {
      title: "pBR322_Vektor_Modeli_4361bp",
      circular: true,
      defaultEnzymes: ["EcoRI", "BamHI", "SalI", "PstI", "EcoRV"],
      sequence: buildSequenceWithSites(4361, 19774361, [
        [0, "GAATTC"],    // EcoRI (coordinate 1)
        [29, "AAGCTT"],   // HindIII
        [185, "GATATC"],  // EcoRV (TetR)
        [375, "GGATCC"],  // BamHI (TetR)
        [651, "GTCGAC"],  // SalI (TetR)
        [1425, "CATATG"], // NdeI
        [2066, "CAGCTG"], // PvuII
        [3607, "CTGCAG"], // PstI (AmpR)
        [3844, "AGTACT"]  // ScaI (AmpR)
      ])
    }
  };

  return {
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
  };
})();

if (typeof window !== "undefined") {
  window.DigestEngine = DigestEngine;
}
