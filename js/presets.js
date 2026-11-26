// Curated Archival Payloads & Sequencing Channel Profiles for KodonKripto

export const ARCHIVAL_PRESETS = [
  {
    id: 'hipokrat',
    title: {
      tr: 'Hipokrat Yemini Özeti (TR Kültürel Arşiv)',
      en: 'Hippocratic Oath Summary (TR Cultural Archive)'
    },
    description: {
      tr: 'Türkçe UTF-8 karakterler (ğ, ü, ş, ı, ö, ç) içeren klasik tıbbi etik arşiv metni.',
      en: 'Classic medical ethics archival text exercising multi-byte Turkish UTF-8 encoding.'
    },
    text: `HİPOKRAT YEMİNİ (ÖZET): Yaşamımı insanlığın hizmetine adayacağıma, tıbbi bilgimi insan hakları ve hasta yararı doğrultusunda kullanacağıma, bilimsel dürüstlük ve gizlilik ilkelerine bağlı kalacağıma ant içerim. — Arşiv ID: BIO-ETH-001`
  },
  {
    id: 'fasta_meta',
    title: {
      tr: 'SARS-CoV-2 / Biyobanka Örnek Kaydı (JSON)',
      en: 'SARS-CoV-2 / Biobank Specimen Record (JSON)'
    },
    description: {
      tr: 'Yapısal laboratuvar biyobanka kaydı; moleküler barkod ve soğuk zincir meta verisi.',
      en: 'Structured laboratory biobank JSON payload with accession and cold-chain metadata.'
    },
    text: `{"sample_id":"TR-IST-2026-0419","lineage":"JN.1.18","ct_value":18.4,"storage_c":-80,"seq_platform":"ONT-R10.4.1","qc_pass":true,"genome_len":29903,"curator":"Biobank-Lab-03"}`
  },
  {
    id: 'central_dogma',
    title: {
      tr: 'Francis Crick 1958 Sentral Dogma Notu (EN)',
      en: 'Francis Crick 1958 Central Dogma Note (EN)'
    },
    description: {
      tr: 'Moleküler biyolojinin kurucu bilgi akışı ilkesi (Symp. Soc. Exp. Biol., 1958).',
      en: 'Foundational molecular biology statement on sequence information transfer (1958).'
    },
    text: `The Central Dogma (Francis Crick, 1958): Once 'information' has passed into protein it cannot get out again. In more detail, the transfer of information from nucleic acid to nucleic acid, or from nucleic acid to protein may be possible, but transfer from protein to protein, or from protein to nucleic acid is impossible.`
  },
  {
    id: 'dna_fountain',
    title: {
      tr: 'Biyoinformatik Deney & PCR Protokolü',
      en: 'Bioinformatics Assay & PCR Protocol Log'
    },
    description: {
      tr: 'Gerçekçi oligo havuzu PCR amplifikasyonu ve Illumina/Nanopore kütüphane günlüğü.',
      en: 'Realistic oligo-pool PCR amplification and sequencing library preparation log.'
    },
    text: `[PCR-LOG #842] Pool: KodonKripto-v2 | PrimerF: 5'-ACGTCAGTCAGT-3' | Denat: 98C 10s, Anneal: 60C 20s, Ext: 72C 15s (14 cycles) | Qubit: 24.6 ng/uL | Bioanalyzer Peak: 64bp | QC: PASS`
  },
  {
    id: 'short_binary',
    title: {
      tr: 'Yüksek Tekrarlı Zorlu Veri (Homopolimer Stres Testi)',
      en: 'High-Repeat Adversarial Data (Homopolymer Stress Test)'
    },
    description: {
      tr: 'Saf 2-bit kodlamada ölümcül CCCCCCC / 0% GC / 100% GC blokları üreten tekrarlı veri; KodonKripto ise 0 homopolimer ve ~%50 GC korur!',
      en: 'Repetitive text that triggers lethal CCCCCCC & extreme GC% in Naive 2-Bit encoding while KodonKripto keeps maxRun=1 and ~50% GC!'
    },
    text: `UUUUUUUUUUUUUUUU00000000000000003333333333333333jjjjjjjjjjjjjjjjUUUUUUUUUUUUUUUU0000000000000000AAAAAAAA________UUUUUUUUUUUUUUUU0000000000000000`
  }
];

export const CHANNEL_PRESETS = {
  ideal: {
    id: 'ideal',
    subRate: 0.0,
    indelRate: 0.0,
    dropoutRate: 0.0,
    coverage: 6
  },
  illumina: {
    id: 'illumina',
    subRate: 0.3,
    indelRate: 0.05,
    dropoutRate: 2.0,
    coverage: 6
  },
  nanopore: {
    id: 'nanopore',
    subRate: 1.2,
    indelRate: 2.5,
    dropoutRate: 3.0,
    coverage: 7
  },
  archive1000: {
    id: 'archive1000',
    subRate: 2.0,
    indelRate: 0.4,
    dropoutRate: 15.0,
    coverage: 6
  }
};
