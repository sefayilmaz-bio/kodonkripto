// KodonKripto Bilingual Dictionary (TR default + EN)

export const DICTIONARY = {
  tr: {
    brandTitle: 'KodonKripto',
    brandSubtitle: 'Biyokimyasal DNA Veri Depolama & Dizileme Hata Kurtarma Stüdyosu',
    presetLabel: 'Arşiv Örneği',
    btnCustomInput: 'Özel Metin / Yükle',
    btnExport: 'Dışa Aktar',
    exportFasta: 'Oligo Havuzu (.fasta)',
    exportCsv: 'Oligo QC Tablosu (.csv)',
    exportJson: 'Tam Kodek Raporu (.json)',
    langToggle: 'EN',
    langToggleTitle: 'Switch to English',

    // Codec toolbar
    codecModeLabel: 'Kodlama Mimarisi',
    modeKodonKripto: 'KodonKripto (Homopolimer-Yok + Parite)',
    modeNaive2Bit: 'Saf 2-Bit Kodlama (Kontrolsüz)',
    redundancyLabel: 'XOR Parite Yedekliliği',
    redundancyDisabledHint: 'Saf 2-Bit modunda parite kapalıdır',
    statOligos: 'Oligo',
    statBases: 'Toplam Baz',
    statParity: 'Parite',
    statEstCost: 'Dizi Sentezi',

    // KPI Cards
    kpiHomopolymerTitle: 'Maks. Homopolimer Uzunluğu',
    kpiHomopolymerSub: 'Hedef: ≤ 3 nt (İdeal: 1 nt)',
    kpiGcTitle: 'Havuz GC% & Sentez QC Geçişi',
    kpiGcSub: 'Biyokimyasal güvenli bant: %40–%60',
    kpiDensityTitle: 'Net Bilgi Yoğunluğu',
    kpiDensitySub: 'Shannon üst sınırı: 2.00 bit/nt',
    kpiRecoveryTitle: 'Kanal Veri Kurtarma',
    kpiRecoverySubPrefix: 'BER',

    badgeIdeal: 'HOMOPOLİMER YOK',
    badgeAcceptable: 'KABUL EDİLEBİLİR',
    badgeDanger: 'SENTEZ RİSKİ',
    badgePassAll: 'TÜMÜ GEÇTİ',
    badgePartialQc: 'KISMİ QC UYARISI',
    badgeFailQc: 'YÜKSEK GC SAPMASI',
    badgePerfect: 'TAM KURTARMA',
    badgeParitySaved: 'PARİTE KURTARDI',
    badgeDegraded: 'VERİ KAYBI',
    badgeDensityHigh: 'YÜKSEK VERİM',
    badgeDensityBalanced: 'GÜVENLİ DENGE',
    badgeDensityOverhead: 'YÜKSEK YEDEKLİLİK',

    // Flowcell stage
    flowcellTitle: 'Dizileme Akış Hücresi & Oligo Havuzu Monitörü',
    flowcellSubtitle: 'Her şerit sentezlenmiş 64-nt DNA oligosudur. İncelemek için üzerine gelin, manuel zincir kaybı (dropout) enjekte etmek için tıklayın.',
    btnPauseScan: 'Lazeri Duraklat',
    btnResumeScan: 'Lazeri Başlat',
    btnClearManual: 'Manuel Kayıpları Temizle',
    legendA: 'A (Adenin)',
    legendC: 'C (Sitozin)',
    legendG: 'G (Guanin)',
    legendT: 'T (Timin)',
    legendParityOk: 'XOR Parite Kurtardı',
    legendError: 'Hata / Kayıp',
    legendManual: 'Manuel Knockout',

    // Channel simulator
    channelTitle: 'Dizileme & Yaşlanma Hata Kanalı',
    channelSubtitle: 'Platform gürültü profilini seçin veya hata parametrelerini anlık ayarlayın.',
    presetIdeal: 'İdeal (Hatasız)',
    presetIllumina: 'Illumina SBS',
    presetNanopore: 'Oxford Nanopore R10',
    presetArchive: '1000-Yıl Depürinasyon',
    sliderSub: 'Baz Yer Değiştirme (Sub)',
    sliderIndel: 'Ekleme / Silme (Indel)',
    sliderDropout: 'Zincir Kaybı (Dropout)',
    sliderCoverage: 'Okuma Derinliği (Coverage)',
    btnRunSim: 'Yeni Kanal Simülasyonu Çalıştır',
    simSeedLabel: 'Kanal Tohumu',

    // Live Editor & Decoded Output
    editorTitle: 'Canlı Arşiv Metni (UTF-8 Kaynak)',
    editorPlaceholder: 'DNA olarak sentezlenecek metni buraya yazın...',
    editorByteCounter: 'bayt UTF-8',
    editorLimitHint: 'Maks. 1024 bayt',
    decodedTitle: 'Dizileme Sonrası Kurtarılan Çıktı',
    diffLegendMatch: 'Doğru Kurtarılan',
    diffLegendError: 'Bozulan Karakter',
    diffLegendLost: 'Kayıp Blok',
    statMatchedBytes: 'Doğru Bayt',
    statBitErrors: 'Hatalı Bit',
    statParityRescued: 'Parite Kurtardı',
    statLostOligos: 'Kayıp Oligo',

    // Analytical QC Canvas
    qcSectionTitle: 'Biyokimyasal Sentez QC & Hata Tolerans Analizi',
    qcSectionSubtitle: 'KodonKripto dönen tabanlı kodlama ile kontrolsüz Saf 2-Bit kodlamanın karşılaştırmalı analizi.',
    qcLeftTitle: 'Oligo Bazlı GC% Dağılımı ve %40–%60 Güvenli Bant',
    qcRightTitle: 'Okuma Derinliğine Göre Veri Kurtarma Eğrisi (1×–12×)',
    qcLeftAxis: 'Oligo Havuzu İndeksi',
    qcRightAxis: 'Dizileme Okuma Derinliği (×)',
    qcNaiveLegend: 'Saf 2-Bit',

    // Oligo Table
    tableTitle: 'Sentez Oligo Havuzu Denetçisi',
    tableSubtitle: 'Paket yapısı: [5\' İndeks 6nt] + [Veri Yükü 48nt] + [GC Denge 4nt] + [CRC-8 6nt] = 64 nt. Tıklayarak manuel zincir kaybı test edebilirsiniz.',
    tableColId: 'Oligo ID',
    tableColRole: 'Tip',
    tableColSeq: 'Sentez Dizisi (5\' → 3\')',
    tableColGc: 'GC%',
    tableColRun: 'Maks. Run',
    tableColQc: 'QC',
    tableColChannel: 'Kanal Durumu',
    roleData: 'Veri',
    roleParity: 'XOR Parite',
    roleNaive: 'Saf 2-Bit',
    statusIntact: 'Sağlam',
    statusConsensus: 'Konsensüs OK',
    statusParityRecovered: 'XOR Kurtardı',
    statusCorrupted: 'Bozuk',
    statusLost: 'Kayıp (Dropout)',
    statusManualLost: 'Manuel Kayıp',
    qcPass: 'GEÇTİ',
    qcFail: 'RİSK',

    // Tooltips
    ttOligo: 'Oligo',
    ttRole: 'Rol',
    ttGc: 'GC Oranı',
    ttWinGc: '20nt Pencere GC',
    ttMaxRun: 'Maks. Homopolimer',
    ttReads: 'Alınan Okuma',
    ttErrors: 'Toplam Kanal Hatası',
    ttStatus: 'Kurtarma Durumu',
    ttClickHint: 'Tıkla: Manuel zincir kaybı aç/kapat',
    ttParityCovers: 'Kapsadığı Veri Oligoları',
    ttCoverage: 'Derinlik',
    ttKodonRec: 'KodonKripto Kurtarma',
    ttNaiveRec: 'Saf 2-Bit Kurtarma',

    // Modal
    modalTitle: 'Özel Arşiv Verisi Gir / Dosya Yükle',
    modalDesc: 'UTF-8 metin, JSON biyobanka kaydı veya FASTA başlığı yapıştırın (1–1024 bayt).',
    modalFileLabel: 'Veya .txt / .json / .fasta dosyası seçin:',
    modalApply: 'DNA Havuzuna Kodla',
    modalCancel: 'İptal',
    modalErrEmpty: 'Lütfen kodlamak için en az 1 karakter girin.',
    modalErrTooLong: 'Metin 1024 UTF-8 bayt sınırını aşıyor. Lütfen metni kısaltın.',

    // Methodology
    methodTitle: 'Bilimsel Metodoloji & Referanslar',
    methodSubtitle: 'Sentetik biyoloji sentezi, dönen üçlü kodlama ve fountain parite kurtarma kuramı.',
    methodCards: [
      {
        title: '1. Homopolimer-Yok Dönen Üçlü (Trit) Kodek',
        body: 'Her UTF-8 baytı 6 adet base-3 (trit) basamağına dönüştürülür. Dönen baz tablosu (prevBase → [opt0, opt1, opt2]) bir önceki nükleotidi seçenek havuzundan çıkardığı için tüm 64-nt oligo boyunca AA, CC, GG, TT homopolimer oluşumu matematiksel olarak imkânsızdır (maks. tekrar = 1 nt).'
      },
      {
        title: '2. 64-nt Paket Mimarisi & GC Dengeleme',
        body: 'Her oligo [6nt İndeks] + [48nt Veri (8 bayt)] + [4nt GC-Denge Etiketi] + [6nt CRC-8] bloklarından oluşur. Deterministik XOR beyazlatma maskesi ve 81 adet homopolimer-yok 4-nt etiket taranarak her oligonun %40–%60 biyokimyasal GC bandında kalması sağlanır.'
      },
      {
        title: '3. XOR Fountain Parite & Şeritli Konsensüs',
        body: 'Illumina ve Nanopore okumaları bantlı Needleman–Wunsch hizalaması ile konsensüse indirgenir; CRC-8 ve dönen-kod bütünlük kontrolünden geçer. Zincir kaybına (dropout) uğrayan oligolar, Luby/Fountain tarzı XOR parite damlacıklarından iteratif soyma (peeling) algoritmasıyla tam kurtarılır.'
      },
      {
        title: '4. Dizileme & 1000-Yıl Yaşlanma Kanalı',
        body: 'Simülatör; yer değiştirme (substitution), ekleme/silme (indel) ve depürinasyon kaynaklı zincir kaybını modeller. 3 nt üzeri homopolimer taşıyan kontrolsüz Saf 2-Bit oligolarda gerçek dizileme polimeraz/por kayma (slippage) cezası uygulanır.'
      }
    ],
    refsTitle: 'Temel Literatür Referansları',
    footerNote: 'KodonKripto — Açık Kaynak Hesaplamalı Biyoloji & DNA Depolama Laboratuvarı',
    toastCopied: 'Dışa aktarma dosyası indirildi:',
    toastManualCleared: 'Manuel zincir kayıpları temizlendi.',
  },

  en: {
    brandTitle: 'KodonKripto',
    brandSubtitle: 'Biochemical DNA Data Storage & Sequencing Error Channel Recovery Studio',
    presetLabel: 'Archival Preset',
    btnCustomInput: 'Custom Input / Load',
    btnExport: 'Export',
    exportFasta: 'Oligo Pool (.fasta)',
    exportCsv: 'Oligo QC Table (.csv)',
    exportJson: 'Full Codec Report (.json)',
    langToggle: 'TR',
    langToggleTitle: 'Türkçeye geç',

    // Codec toolbar
    codecModeLabel: 'Encoding Architecture',
    modeKodonKripto: 'KodonKripto (Homopolymer-Free + Parity)',
    modeNaive2Bit: 'Naive 2-Bit Encoding (Unconstrained)',
    redundancyLabel: 'XOR Parity Redundancy',
    redundancyDisabledHint: 'Parity disabled in Naive 2-Bit mode',
    statOligos: 'Oligos',
    statBases: 'Total Bases',
    statParity: 'Parity',
    statEstCost: 'Array Synth',

    // KPI Cards
    kpiHomopolymerTitle: 'Max Homopolymer Run',
    kpiHomopolymerSub: 'Target: ≤ 3 nt (Ideal: 1 nt)',
    kpiGcTitle: 'Pool GC% & Synth QC Pass',
    kpiGcSub: 'Biochemical safe band: 40%–60%',
    kpiDensityTitle: 'Net Information Density',
    kpiDensitySub: 'Shannon limit: 2.00 bits/nt',
    kpiRecoveryTitle: 'Channel Data Recovery',
    kpiRecoverySubPrefix: 'BER',

    badgeIdeal: 'HOMOPOLYMER-FREE',
    badgeAcceptable: 'ACCEPTABLE',
    badgeDanger: 'SYNTHESIS RISK',
    badgePassAll: '100% PASS',
    badgePartialQc: 'PARTIAL QC WARN',
    badgeFailQc: 'HIGH GC DRIFT',
    badgePerfect: 'FULL RECOVERY',
    badgeParitySaved: 'PARITY RESCUED',
    badgeDegraded: 'DATA LOSS',
    badgeDensityHigh: 'HIGH EFFICIENCY',
    badgeDensityBalanced: 'SAFE BALANCE',
    badgeDensityOverhead: 'HIGH REDUNDANCY',

    // Flowcell stage
    flowcellTitle: 'Sequencing Flow-Cell & Oligo Pool Monitor',
    flowcellSubtitle: 'Each lane is a synthesized 64-nt DNA oligo. Hover for telemetry; click any oligo to inject manual strand dropout.',
    btnPauseScan: 'Pause Laser',
    btnResumeScan: 'Resume Laser',
    btnClearManual: 'Clear Manual Dropouts',
    legendA: 'A (Adenine)',
    legendC: 'C (Cytosine)',
    legendG: 'G (Guanine)',
    legendT: 'T (Thymine)',
    legendParityOk: 'XOR Parity Rescued',
    legendError: 'Error / Dropout',
    legendManual: 'Manual Knockout',

    // Channel simulator
    channelTitle: 'Sequencing & Archival Aging Channel',
    channelSubtitle: 'Select a platform error profile or tune biophysical noise parameters live.',
    presetIdeal: 'Ideal (Noise-Free)',
    presetIllumina: 'Illumina SBS',
    presetNanopore: 'Oxford Nanopore R10',
    presetArchive: '1000-Year Depurination',
    sliderSub: 'Substitution Rate (Sub)',
    sliderIndel: 'Insertion / Deletion (Indel)',
    sliderDropout: 'Strand Dropout Rate',
    sliderCoverage: 'Sequencing Depth (Coverage)',
    btnRunSim: 'Run New Channel Simulation',
    simSeedLabel: 'Channel Seed',

    // Live Editor & Decoded Output
    editorTitle: 'Live Archival Payload (UTF-8 Source)',
    editorPlaceholder: 'Type or paste UTF-8 text to synthesize into DNA...',
    editorByteCounter: 'bytes UTF-8',
    editorLimitHint: 'Max 1024 bytes',
    decodedTitle: 'Post-Sequencing Recovered Output',
    diffLegendMatch: 'Exact Match',
    diffLegendError: 'Corrupted Char',
    diffLegendLost: 'Lost Block',
    statMatchedBytes: 'Matched Bytes',
    statBitErrors: 'Bit Errors',
    statParityRescued: 'Parity Rescued',
    statLostOligos: 'Lost Oligos',

    // Analytical QC Canvas
    qcSectionTitle: 'Biochemical Synthesis QC & Error Tolerance Analytics',
    qcSectionSubtitle: 'Head-to-head comparison of KodonKripto rotating ternary codec vs. unconstrained Naive 2-Bit encoding.',
    qcLeftTitle: 'Per-Oligo GC% Distribution & 40%–60% Safe Band',
    qcRightTitle: 'Recovery Rate vs. Read Coverage Depth (1×–12×)',
    qcLeftAxis: 'Oligo Pool Index',
    qcRightAxis: 'Sequencing Coverage Depth (×)',
    qcNaiveLegend: 'Naive 2-Bit',

    // Oligo Table
    tableTitle: 'Synthesized Oligo Pool Auditor',
    tableSubtitle: 'Packet layout: [5\' Index 6nt] + [Payload 48nt] + [GC Tag 4nt] + [CRC-8 6nt] = 64 nt. Click any row to toggle manual dropout.',
    tableColId: 'Oligo ID',
    tableColRole: 'Type',
    tableColSeq: 'Synthesized Sequence (5\' → 3\')',
    tableColGc: 'GC%',
    tableColRun: 'Max Run',
    tableColQc: 'QC',
    tableColChannel: 'Channel Status',
    roleData: 'Data',
    roleParity: 'XOR Parity',
    roleNaive: 'Naive 2-Bit',
    statusIntact: 'Intact',
    statusConsensus: 'Consensus OK',
    statusParityRecovered: 'XOR Rescued',
    statusCorrupted: 'Corrupted',
    statusLost: 'Lost (Dropout)',
    statusManualLost: 'Manual Dropout',
    qcPass: 'PASS',
    qcFail: 'RISK',

    // Tooltips
    ttOligo: 'Oligo',
    ttRole: 'Role',
    ttGc: 'GC Content',
    ttWinGc: '20nt Window GC',
    ttMaxRun: 'Max Homopolymer',
    ttReads: 'Sequenced Reads',
    ttErrors: 'Channel Errors Hit',
    ttStatus: 'Recovery Status',
    ttClickHint: 'Click: Toggle manual strand dropout',
    ttParityCovers: 'Covered Data Oligos',
    ttCoverage: 'Depth',
    ttKodonRec: 'KodonKripto Recovery',
    ttNaiveRec: 'Naive 2-Bit Recovery',

    // Modal
    modalTitle: 'Custom Archival Payload / Load File',
    modalDesc: 'Paste UTF-8 text, JSON biobank record, or FASTA metadata (1–1024 bytes).',
    modalFileLabel: 'Or upload a .txt / .json / .fasta file:',
    modalApply: 'Encode into DNA Pool',
    modalCancel: 'Cancel',
    modalErrEmpty: 'Please enter at least 1 character to encode.',
    modalErrTooLong: 'Payload exceeds the 1024 UTF-8 byte limit. Please shorten your text.',

    // Methodology
    methodTitle: 'Scientific Methodology & Literature References',
    methodSubtitle: 'Biochemical oligo synthesis constraints, rotating ternary encoding, and fountain parity recovery.',
    methodCards: [
      {
        title: '1. Homopolymer-Free Rotating Base-3 (Trit) Codec',
        body: 'Each UTF-8 byte is mapped into 6 base-3 trits. A rotating transition table (prevBase → [opt0, opt1, opt2]) strictly excludes prevBase from the next-base alphabet, mathematically guaranteeing ZERO homopolymers (max run = 1 nt) across the entire 64-nt oligo.'
      },
      {
        title: '2. 64-nt Packet Layout & GC Balancing',
        body: 'Each oligo packs [6nt Index] + [48nt Payload (8 bytes)] + [4nt GC-Balance Tag] + [6nt CRC-8]. Deterministic XOR whitening masks and all 81 homopolymer-free 4-nt GC tags are screened to anchor every oligo cleanly inside the 40%–60% biochemical GC window.'
      },
      {
        title: '3. XOR Fountain Parity & Banded Consensus',
        body: 'Illumina and Nanopore reads are collapsed via banded Needleman–Wunsch consensus alignment and validated by rotating-code checks + CRC-8. Strands lost to dropout are reconstructed byte-for-byte via iterative peeling over Luby/Fountain-style XOR parity droplets.'
      },
      {
        title: '4. Sequencing & 1000-Year Aging Error Channel',
        body: 'Simulates substitutions, indels, and depurination strand dropout. Unconstrained Naive 2-Bit oligos containing homopolymers > 3 nt incur realistic polymerase/nanopore slippage indel amplification.'
      }
    ],
    refsTitle: 'Key Literature References',
    footerNote: 'KodonKripto — Open-Source Computational Biology & DNA Data Storage Studio',
    toastCopied: 'Export downloaded:',
    toastManualCleared: 'Manual strand dropouts cleared.',
  }
};

export let currentLang = 'tr';

export function setLang(lang) {
  if (lang === 'tr' || lang === 'en') {
    currentLang = lang;
  }
}

export function t(key) {
  return DICTIONARY[currentLang]?.[key] ?? DICTIONARY.tr[key] ?? key;
}
