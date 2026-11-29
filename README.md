# DigestLab — In-Silico Restriction Digest & Agarose Gel Electrophoresis Simulator

**Live Demo:** [https://sefayilmaz-bio.github.io/restriction-gel-sim/](https://sefayilmaz-bio.github.io/restriction-gel-sim/)

DigestLab is a zero-dependency, client-side molecular biology web studio for simulating Type II restriction endonuclease digestion, mapping cleavage sites on circular plasmids or linear DNA amplicons, and visualizing fragment separation on a physics-grounded agarose gel.

---

## Features

- **24 Curated Type II Restriction Enzymes** with exact 5'/3' sticky-end and blunt-end cut coordinates (`EcoRI`, `BamHI`, `HindIII`, `PstI`, `EcoRV`, `XbaI`, `SalI`, `KpnI`, `SacI`, `SmaI`, `NotI`, `XhoI`, `NdeI`, `NcoI`, `SpeI`, `BglII`, `ClaI`, `ApaI`, `NheI`, `MluI`, `SphI`, `ScaI`, `PvuII`, `HaeIII`).
- **Circular & Linear DNA Topology**: Accurately detects wrap-around cleavage sites spanning the origin ($L \to 1$) on circular plasmids and distinguishes uncut supercoiled mobility from linearized DNA.
- **Interactive Agarose Gel Simulator (HTML5 Canvas)**:
  - Adjustable agarose gel concentration (`0.5% – 3.0% w/v`) and electrophoresis duration (`25 – 100 min` at 100 V).
  - Selectable `1 kb Plus` and `100 bp` DNA ladders with reference bright bands.
  - Multi-lane comparison: Ladder, Uncut Control, Multi-Enzyme Digest, and Single-Enzyme Control lanes.
  - Three fluorescence/visualization palettes: SYBR Safe (UV green), Ethidium Bromide (UV orange), and inverted publication print mode.
  - Hover inspection tooltips reporting exact fragment size, flanking enzymes, coordinates, and estimated migration distance.
- **Interactive SVG Restriction Map & Sticky-End Geometry**: Displays circular plasmid or linear track cleavage markers alongside double-stranded overhang diagrams.
- **Built-in Biological Presets**: One-click loading for `pUC19` (2,686 bp circular), `CMV-EGFP` expression cassette (1,620 bp linear), and `pBR322` (4,361 bp circular).
- **One-Click Exports**: Download digested fragments as `CSV`, multi-`FASTA`, or high-resolution gel `PNG`.

---

## Scientific Methodology & Equations

### 1. Restriction Cleavage & Fragment Topology

For a sequence $S$ of length $L$ and a Type II enzyme recognizing motif $M$ of length $k$ with top-strand cut offset $\delta_{\text{top}}$:

- **Circular DNA**: Pattern matching is performed on the circularized string $S \Vert S[0 \dots k-2]$ so origin-spanning motifs are detected. Given $n \ge 1$ sorted unique cleavage coordinates $c_0 < c_1 < \dots < c_{n-1}$, digestion yields exactly $n$ fragments with lengths:
  $$\ell_i = c_{i+1} - c_i \quad (0 \le i < n-1), \qquad \ell_{n-1} = (L - c_{n-1}) + c_0$$
  satisfying $\sum_{i=0}^{n-1} \ell_i = L$.
- **Linear DNA**: $n$ internal cuts ($0 < c_i < L$) produce $n + 1$ fragments covering $[0, c_0), [c_0, c_1), \dots, [c_{n-1}, L)$.

### 2. Ferguson-Model Electrophoretic Mobility

DNA migration through an agarose hydrogel obeys the semi-logarithmic Ferguson relationship, where electrophoretic mobility decreases exponentially with agarose concentration $C$ (% w/v) and log fragment length $L$ (bp):

$$\mu(L, C) = \exp\left(-0.78 \, C^{0.92} \left[\log_{10}\!\left(\frac{\max(L_{\text{eff}}, 50)}{50}\right)\right]^{1.25}\right)$$

Normalized migration distance scales linearly with electrophoresis duration $t$ at constant field strength ($100\,\text{V}$):

$$d_{\text{rel}}(L, C, t) = 1.12 \cdot \frac{t}{55} \cdot \mu(L, C)$$

Uncut covalently closed circular (supercoiled) plasmids experience reduced hydrodynamic drag and are modeled with an effective migration length $L_{\text{eff}} = 0.68\,L$.

### 3. Mass-Proportional Fluorescence Intensity

Intercalating dyes (SYBR Safe, EtBr) bind stoichiometrically along double-stranded DNA. For equimolar digestion products, band fluorescence intensity scales with fragment mass fraction $w_i = \ell_i / L$:

$$I_i \propto \sqrt{\frac{\ell_i}{L}}$$

---

## Running Locally

No build tools or backend servers are required. Open `index.html` directly in any modern browser or serve via a static local server:

```bash
python -m http.server 8000
```

## License

MIT License — developed by Sefa Yılmaz (`sefayilmaz-bio`).
