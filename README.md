# KodonKripto — Biyokimyasal DNA Veri Depolama & Dizileme Hata Kurtarma Stüdyosu

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-1D4ED8?style=flat-square)](https://sefayilmaz-bio.github.io/kodonkripto/)
[![Repository](https://img.shields.io/badge/GitHub-sefayilmaz--bio%2Fkodonkripto-0F172A?style=flat-square)](https://github.com/sefayilmaz-bio/kodonkripto)
[![Zero Dependencies](https://img.shields.io/badge/Stack-Pure%20HTML5%20%2F%20CSS3%20%2F%20ES6-0F766E?style=flat-square)](#)

**Canlı Uygulama / Live Studio:** [https://sefayilmaz-bio.github.io/kodonkripto/](https://sefayilmaz-bio.github.io/kodonkripto/)  
**Kaynak Kod / Repository:** [https://github.com/sefayilmaz-bio/kodonkripto](https://github.com/sefayilmaz-bio/kodonkripto)

---

## Türkçe (TR)

**KodonKripto**, sentetik biyoloji ve biyoinformatik prensipleriyle çalışan, **sıfır bağımlılıklı (pure HTML5 / CSS3 / ES6 Modules)** etkileşimli bir **DNA Veri Depolama Kodeği ve Dizileme Hata Kanalı Simülatörüdür**.

### Temel Bilimsel Özellikler
- **Homopolimer-Yok Dönen Üçlü (Trit) Kodek:** Goldman ve ark. (*Nature*, 2013) ile Erlich & Zielinski (*Science*, 2017) yaklaşımlarından esinlenen dönen baz tablosu (`prevBase → [opt0, opt1, opt2]`), her UTF-8 baytını 6 adet base-3 (trit) nükleotide dönüştürerek tüm 64-nt oligo boyunca **sıfır homopolimer (`maks. tekrar = 1 nt`)** garantisi verir.
- **64-nt Senteze Hazır Oligo Paket Mimarisi:**  
  `[5' İndeks Barkodu 6 nt] + [Veri Yükü 48 nt (8 bayt)] + [GC-Denge Etiketi 4 nt] + [CRC-8 Sağlama 6 nt]`
  - Deterministik XOR beyazlatma maskeleri ve 81 adet homopolimer-yok 4-nt etiket taranarak her oligo **%40–%60 biyokimyasal GC güvenli bandında** tutulur.
- **XOR Fountain Parite & Bantlı Needleman–Wunsch Konsensüsü:**
  - Illumina SBS, Oxford Nanopore R10 ve 1000-Yıl Depürinasyon (zincir kaybı) kanallarını simüle eder.
  - Çoklu okumalar bantlı Needleman–Wunsch hizalaması ile konsensüse indirgenir, dönen-kod + CRC-8 denetiminden geçirilir; kayıp (dropout) oligolar Luby/Fountain tarzı XOR parite damlacıklarından iteratif soyma (peeling) algoritmasıyla kurtarılır.
- **Karşılaştırmalı Saf 2-Bit Modu:** Tek tıkla **"KodonKripto (Homopolimer-Yok + Parite)"** ile **"Saf 2-Bit Kodlama (Kontrolsüz)"** karşılaştırması yaparak tekrarlı verilerde biyokimyasal sentez risklerini canlı olarak gösterir.
- **Etkileşimli Akış Hücresi & Analitik Grafikler:**
  - 60 FPS lazer taramalı koyu akış hücresi monitörü; herhangi bir oligoya tıklayarak **manuel zincir kaybı (knockout)** enjekte edip XOR parite kurtarmasını gerçek zamanlı gözlemleyebilirsiniz.
  - 2 panelli HiDPI analitik tuval: **Oligo Bazlı GC% Dağılımı (%40–%60 bandı)** ve **Okuma Derinliğine (1×–12×) Göre Veri Kurtarma Eğrisi**.
- **Dışa Aktarım & Çift Dil:** Senteze hazır `.fasta` oligo havuzu, `.csv` QC denetim tablosu ve `.json` tam kodek raporu indirilebilir; tek tıkla `TR / EN` dil geçişi desteklenir.

---

## English (EN)

**KodonKripto** is an interactive, zero-dependency (**pure HTML5 / CSS3 / ES6 Modules**) computational biology studio for **Biochemical DNA Data Storage** and **Nanopore / Illumina Sequencing Error Channel Recovery**.

### Key Scientific Capabilities
- **Homopolymer-Free Rotating Base-3 (Trit) Codec:** Inspired by Goldman et al. (*Nature*, 2013) and Erlich & Zielinski (*Science*, 2017), UTF-8 bytes are mapped to 6 trits via a rotating transition table (`prevBase → [opt0, opt1, opt2]`), mathematically eliminating homopolymer runs (**max homopolymer length = 1 nt** across the entire oligo).
- **Synthesis-Ready 64-nt Oligo Architecture:**  
  `[5' Index Barcode 6 nt] + [Payload 48 nt (8 bytes)] + [GC-Balance Tag 4 nt] + [CRC-8 Checksum 6 nt]`
  - Screens deterministic XOR whitening masks and all 81 homopolymer-free 4-nt GC tags to hold every oligo cleanly inside the **40%–60% biochemical GC window**.
- **XOR Fountain Parity & Banded Needleman–Wunsch Consensus:**
  - Simulates **Illumina SBS**, **Oxford Nanopore R10**, and **1000-Year Archival Depurination** channels (substitutions, indels with homopolymer slippage penalty, strand dropout, coverage depth `1×–12×`).
  - Reconstructs consensus reads via banded NW realignment + rotating-code/CRC-8 validation and recovers lost strands byte-for-byte through iterative peeling over Fountain-style XOR parity droplets.
- **Head-to-Head Naive 2-Bit Comparison:** Instantly switch between **KodonKripto** and **Naive 2-Bit Encoding** (`00=A, 01=C, 10=G, 11=T`) to inspect homopolymer failures, GC drift, and recovery resilience.
- **Interactive Flow-Cell & Analytical QC Canvases:**
  - 60 FPS dark flow-cell monitor with animated laser scan, hover telemetry, and **click-to-knockout** manual strand dropout injection.
  - Synchronized 2-panel HiDPI analytical chart: **Per-Oligo GC% Distribution (40%–60% Safe Band)** and **Error Tolerance Recovery Curve (`1×–12×`)**.
- **Exports & Bilingual UI:** Export `.fasta` oligo pools, `.csv` synthesis QC tables, and `.json` full codec reports; seamless 1-click `TR / EN` switching.

---

## Dosya Mimarisi / Project Structure

```text
kodonkripto/
├── index.html             # Semantic studio layout, modal & references
├── styles.css             # Archival ivory & cobalt blueprint design system
├── js/
│   ├── dna_codec.js       # Rotating trit codec, GC screening, CRC-8, XOR parity, banded NW consensus & channel sim
│   ├── presets.js         # 5 curated archival payloads + Illumina/Nanopore/1000-Year channel presets
│   ├── canvas_flowcell.js # 60 FPS interactive dark sequencing flow-cell monitor
│   ├── canvas_qc.js       # Synchronized 2-panel HiDPI GC% & recovery curve canvas
│   ├── i18n.js            # Complete Turkish (default) + English dictionary
│   └── main.js            # Reactive UI controller, char-level diff & FASTA/CSV/JSON exporters
├── README.md
└── .gitignore
```

## Referanslar / Literature References
1. Church, G. M., Gao, Y., & Kosuri, S. (2012). Next-Generation Digital Information Storage in DNA. *Science*, 337(6102), 1628.
2. Goldman, N., Bertone, P., Chen, S., Dessimoz, C., LeProust, E. M., Sipos, B., & Birney, E. (2013). Towards practical, high-capacity, low-maintenance information storage in synthesized DNA. *Nature*, 494(7435), 77–80.
3. Erlich, Y., & Zielinski, D. (2017). DNA Fountain enables a robust and efficient storage architecture. *Science*, 355(6328), 950–954.
4. Organick, L., et al. (2018). Random access in large-scale DNA data storage. *Nature Biotechnology*, 36(3), 242–248.
