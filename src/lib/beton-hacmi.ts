/**
 * Beton Hacmi Hesaplama Algoritması — Prototip
 * --------------------------------------------------------------
 * Yazılım Geliştirme Projesi — Firudin Mustafayev
 *
 * Bu modül; bir döşeme/plak için gereken beton hacmini (m³)
 * hesaplar, fire (zayiat) oranını dahil ederek toplam tüketimi
 * çıkarır, hesabı raporlanabilir bir nesneye dönüştürür.
 *
 * Tasarım hedefleri:
 *   - Saf fonksiyon, yan etkisiz (test edilebilir).
 *   - UI bağımsız (Node/Web/CLI'den çağrılabilir).
 *   - Açık ve anlamlı validation hataları (Türkçe mesaj).
 *   - SI birimleri (m, m, cm → m³).
 *
 * Formül:
 *   netHacim       = en (m) × boy (m) × (kalınlık (cm) / 100)
 *   fireDahilHacim = netHacim × (1 + fireOrani / 100)
 *
 * Yuvarlama: 2 ondalık basamak (1 dm³ hassasiyet) — saha pratiğinde
 * beton genelde 0.5 m³ adımıyla sipariş edildiği için yeterli.
 */

// ------------------------------------------------------------
// Tipler
// ------------------------------------------------------------

export interface BetonHacmiInput {
  /** Plağın eni — metre (m). Pozitif olmalı. */
  en: number;
  /** Plağın boyu — metre (m). Pozitif olmalı. */
  boy: number;
  /** Plak kalınlığı — santimetre (cm). Pozitif olmalı. */
  kalinlikCm: number;
  /**
   * Fire (zayiat) oranı — yüzde (%).
   * Tipik değerler: %3 (titiz uygulama) – %15 (zorlu zemin).
   * Varsayılan: 5.
   */
  fireOraniYuzde?: number;
  /** İsteğe bağlı proje adı (rapor için). */
  projeAdi?: string;
  /** İsteğe bağlı serbest metin not. */
  notlar?: string;
}

export interface BetonHacmiSonuc {
  /** Plağın yüzey alanı — m². */
  alanM2: number;
  /** Fire hariç net hacim — m³. */
  netHacimM3: number;
  /** Fire dahil toplam hacim — m³. */
  fireDahilHacimM3: number;
  /** Sadece fire kaynaklı ek hacim — m³. */
  fireTutariM3: number;
  /** Kullanılan fire oranı — yüzde (%). */
  fireOraniYuzde: number;
  /** Benzersiz rapor numarası — örn. "KD-2026-038412". */
  raporNo: string;
  /** Hesaplama anı — ISO 8601. */
  hesaplananZaman: string;
  /** İsteğe bağlı proje adı. */
  projeAdi?: string;
  /** İsteğe bağlı not. */
  notlar?: string;
}

export class BetonHacmiValidationError extends Error {
  public readonly field: keyof BetonHacmiInput;

  constructor(field: keyof BetonHacmiInput, message: string) {
    super(message);
    this.name = "BetonHacmiValidationError";
    this.field = field;
  }
}

// ------------------------------------------------------------
// Sabitler
// ------------------------------------------------------------

/** Varsayılan fire oranı (%). */
export const DEFAULT_FIRE_ORANI = 5;

/** Geçerli boyut sınırları (saha pratiğine göre). */
export const SINIRLAR = {
  enMin: 0.1,
  enMax: 1000,
  boyMin: 0.1,
  boyMax: 1000,
  kalinlikMinCm: 5,
  kalinlikMaxCm: 100,
  fireMinYuzde: 0,
  fireMaxYuzde: 30,
} as const;

// ------------------------------------------------------------
// Yardımcılar
// ------------------------------------------------------------

/** 2 ondalık basamağa yuvarla. */
function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/** "KD-{yıl}-{6 basamak}" formatlı rapor no üret. */
export function generateRaporNo(now: Date = new Date()): string {
  const year = now.getFullYear();
  const seed = Math.floor(Math.random() * 1_000_000)
    .toString()
    .padStart(6, "0");
  return `KD-${year}-${seed}`;
}

/** Sayısal girdinin pozitif sonlu sayı olduğunu doğrular. */
function ensureFiniteNumber(
  value: unknown,
  field: keyof BetonHacmiInput,
  label: string
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new BetonHacmiValidationError(
      field,
      `${label} sayısal bir değer olmalıdır.`
    );
  }
  return value;
}

/** Değerin verilen aralıkta olduğunu doğrular. */
function ensureRange(
  value: number,
  field: keyof BetonHacmiInput,
  label: string,
  min: number,
  max: number,
  unit: string
): void {
  if (value < min || value > max) {
    throw new BetonHacmiValidationError(
      field,
      `${label} ${min}${unit} ile ${max}${unit} arasında olmalıdır (girilen: ${value}${unit}).`
    );
  }
}

// ------------------------------------------------------------
// Ana algoritma
// ------------------------------------------------------------

/**
 * Verilen plak boyutları ve fire oranı için beton hacmini hesaplar.
 *
 * @example
 *   hesaplaBetonHacmi({ en: 50, boy: 30, kalinlikCm: 15 })
 *   // → netHacimM3: 225, fireDahilHacimM3: 236.25, ...
 *
 * @throws {BetonHacmiValidationError} Geçersiz girdi durumunda.
 */
export function hesaplaBetonHacmi(input: BetonHacmiInput): BetonHacmiSonuc {
  // 1) Validation — tipler ve aralıklar
  const en = ensureFiniteNumber(input.en, "en", "En");
  const boy = ensureFiniteNumber(input.boy, "boy", "Boy");
  const kalinlikCm = ensureFiniteNumber(
    input.kalinlikCm,
    "kalinlikCm",
    "Kalınlık"
  );
  const fireOraniYuzde = ensureFiniteNumber(
    input.fireOraniYuzde ?? DEFAULT_FIRE_ORANI,
    "fireOraniYuzde",
    "Fire oranı"
  );

  ensureRange(en, "en", "En", SINIRLAR.enMin, SINIRLAR.enMax, " m");
  ensureRange(boy, "boy", "Boy", SINIRLAR.boyMin, SINIRLAR.boyMax, " m");
  ensureRange(
    kalinlikCm,
    "kalinlikCm",
    "Kalınlık",
    SINIRLAR.kalinlikMinCm,
    SINIRLAR.kalinlikMaxCm,
    " cm"
  );
  ensureRange(
    fireOraniYuzde,
    "fireOraniYuzde",
    "Fire oranı",
    SINIRLAR.fireMinYuzde,
    SINIRLAR.fireMaxYuzde,
    "%"
  );

  // 2) Hesaplama
  const kalinlikM = kalinlikCm / 100;
  const alanM2 = en * boy;
  const netHacimM3 = alanM2 * kalinlikM;
  const fireCarpan = 1 + fireOraniYuzde / 100;
  const fireDahilHacimM3 = netHacimM3 * fireCarpan;
  const fireTutariM3 = fireDahilHacimM3 - netHacimM3;

  // 3) Raporlanabilir sonuç
  return {
    alanM2: round2(alanM2),
    netHacimM3: round2(netHacimM3),
    fireDahilHacimM3: round2(fireDahilHacimM3),
    fireTutariM3: round2(fireTutariM3),
    fireOraniYuzde,
    raporNo: generateRaporNo(),
    hesaplananZaman: new Date().toISOString(),
    projeAdi: input.projeAdi,
    notlar: input.notlar,
  };
}

/**
 * Sonucu insan dostu çok satırlı metne dönüştürür (CLI/log/PDF için).
 */
export function sonucuMetneCevir(sonuc: BetonHacmiSonuc): string {
  const lines: string[] = [
    `BETON HACMİ HESAPLAMA RAPORU`,
    `Rapor No: ${sonuc.raporNo}`,
    `Tarih   : ${new Date(sonuc.hesaplananZaman).toLocaleString("tr-TR")}`,
  ];
  if (sonuc.projeAdi) lines.push(`Proje   : ${sonuc.projeAdi}`);
  lines.push(
    `----------------------------------------`,
    `Alan              : ${sonuc.alanM2.toLocaleString("tr-TR")} m²`,
    `Net Hacim         : ${sonuc.netHacimM3.toLocaleString("tr-TR")} m³`,
    `Fire Oranı        : %${sonuc.fireOraniYuzde}`,
    `Fire Miktarı      : ${sonuc.fireTutariM3.toLocaleString("tr-TR")} m³`,
    `Fire Dahil Hacim  : ${sonuc.fireDahilHacimM3.toLocaleString("tr-TR")} m³`
  );
  if (sonuc.notlar) {
    lines.push(`----------------------------------------`, `Notlar: ${sonuc.notlar}`);
  }
  return lines.join("\n");
}
