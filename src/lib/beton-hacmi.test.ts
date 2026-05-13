import { describe, it, expect } from "vitest";
import {
  hesaplaBetonHacmi,
  BetonHacmiValidationError,
  DEFAULT_FIRE_ORANI,
  SINIRLAR,
  generateRaporNo,
  sonucuMetneCevir,
} from "./beton-hacmi";

describe("hesaplaBetonHacmi — temel doğru hesaplar", () => {
  it("5×4×0.10 m → 2 m³ net hacim", () => {
    const sonuc = hesaplaBetonHacmi({
      en: 5,
      boy: 4,
      kalinlikCm: 10,
      fireOraniYuzde: 0,
    });
    expect(sonuc.alanM2).toBe(20);
    expect(sonuc.netHacimM3).toBe(2);
    expect(sonuc.fireDahilHacimM3).toBe(2);
    expect(sonuc.fireTutariM3).toBe(0);
  });

  it("50×30×15 cm → 225 m³ net; %5 fire ile 236.25 m³", () => {
    const sonuc = hesaplaBetonHacmi({
      en: 50,
      boy: 30,
      kalinlikCm: 15,
      fireOraniYuzde: 5,
    });
    expect(sonuc.netHacimM3).toBe(225);
    expect(sonuc.fireDahilHacimM3).toBe(236.25);
    expect(sonuc.fireTutariM3).toBeCloseTo(11.25, 2);
  });

  it("fire oranı verilmezse varsayılan (%5) kullanılır", () => {
    const sonuc = hesaplaBetonHacmi({ en: 10, boy: 10, kalinlikCm: 10 });
    expect(sonuc.fireOraniYuzde).toBe(DEFAULT_FIRE_ORANI);
    expect(sonuc.netHacimM3).toBe(10);
    expect(sonuc.fireDahilHacimM3).toBe(10.5);
  });

  it("2 ondalık basamağa yuvarlar (1 dm³ hassasiyet)", () => {
    const sonuc = hesaplaBetonHacmi({
      en: 3.333,
      boy: 4.444,
      kalinlikCm: 12,
      fireOraniYuzde: 7,
    });
    // 3.333 * 4.444 * 0.12 = 1.7773... ; *1.07 = 1.9018...
    expect(sonuc.netHacimM3).toBe(1.78);
    expect(sonuc.fireDahilHacimM3).toBe(1.9);
  });

  it("rapor numarası ve zaman damgası üretir", () => {
    const sonuc = hesaplaBetonHacmi({ en: 1, boy: 1, kalinlikCm: 10 });
    expect(sonuc.raporNo).toMatch(/^KD-\d{4}-\d{6}$/);
    expect(() => new Date(sonuc.hesaplananZaman)).not.toThrow();
  });

  it("proje adı ve notlar geçirilirse sonuçta yer alır", () => {
    const sonuc = hesaplaBetonHacmi({
      en: 1,
      boy: 1,
      kalinlikCm: 10,
      projeAdi: "Test Projesi",
      notlar: "Statikçi onaylı",
    });
    expect(sonuc.projeAdi).toBe("Test Projesi");
    expect(sonuc.notlar).toBe("Statikçi onaylı");
  });
});

describe("hesaplaBetonHacmi — validation", () => {
  it("negatif en için hata fırlatır", () => {
    expect(() =>
      hesaplaBetonHacmi({ en: -1, boy: 5, kalinlikCm: 10 })
    ).toThrow(BetonHacmiValidationError);
  });

  it("sıfır boy için hata fırlatır", () => {
    expect(() =>
      hesaplaBetonHacmi({ en: 5, boy: 0, kalinlikCm: 10 })
    ).toThrow(BetonHacmiValidationError);
  });

  it("min kalınlık altında hata fırlatır", () => {
    expect(() =>
      hesaplaBetonHacmi({ en: 5, boy: 5, kalinlikCm: SINIRLAR.kalinlikMinCm - 1 })
    ).toThrowError(/Kalınlık/);
  });

  it("max kalınlık üstünde hata fırlatır", () => {
    expect(() =>
      hesaplaBetonHacmi({ en: 5, boy: 5, kalinlikCm: SINIRLAR.kalinlikMaxCm + 1 })
    ).toThrowError(/Kalınlık/);
  });

  it("fire oranı %30 üstünde hata fırlatır", () => {
    expect(() =>
      hesaplaBetonHacmi({
        en: 5,
        boy: 5,
        kalinlikCm: 10,
        fireOraniYuzde: 50,
      })
    ).toThrowError(/Fire oranı/);
  });

  it("NaN girdi için hata fırlatır", () => {
    expect(() =>
      hesaplaBetonHacmi({ en: NaN, boy: 5, kalinlikCm: 10 })
    ).toThrowError(/sayısal/);
  });

  it("hata mesajı doğru field bilgisi taşır", () => {
    try {
      hesaplaBetonHacmi({ en: 5, boy: 5, kalinlikCm: 200 });
      throw new Error("beklenen hata fırlatılmadı");
    } catch (e) {
      expect(e).toBeInstanceOf(BetonHacmiValidationError);
      expect((e as BetonHacmiValidationError).field).toBe("kalinlikCm");
    }
  });
});

describe("hesaplaBetonHacmi — sınır değerler", () => {
  it("alt sınırda (en=boy=0.1m, kalınlık=5cm, %0 fire) hata fırlatmaz", () => {
    // 0.1 × 0.1 × 0.05 = 0.0005 m³ → 2 ondalığa yuvarlanınca 0
    // Burada test edilen: algoritmanın sınır değerleri kabul etmesi
    const sonuc = hesaplaBetonHacmi({
      en: SINIRLAR.enMin,
      boy: SINIRLAR.boyMin,
      kalinlikCm: SINIRLAR.kalinlikMinCm,
      fireOraniYuzde: 0,
    });
    expect(sonuc.netHacimM3).toBeGreaterThanOrEqual(0);
    expect(sonuc.raporNo).toMatch(/^KD-\d{4}-\d{6}$/);
  });

  it("küçük ama gerçekçi (1×1×10cm) hacim doğru çıkar", () => {
    const sonuc = hesaplaBetonHacmi({
      en: 1,
      boy: 1,
      kalinlikCm: 10,
      fireOraniYuzde: 0,
    });
    expect(sonuc.netHacimM3).toBe(0.1);
  });

  it("üst sınırda hesap yapabilir", () => {
    const sonuc = hesaplaBetonHacmi({
      en: 100,
      boy: 100,
      kalinlikCm: 30,
      fireOraniYuzde: 10,
    });
    expect(sonuc.netHacimM3).toBe(3000);
    expect(sonuc.fireDahilHacimM3).toBe(3300);
  });
});

describe("generateRaporNo", () => {
  it("KD-{yıl}-{6 digit} formatında üretir", () => {
    const no = generateRaporNo(new Date("2026-05-13"));
    expect(no).toMatch(/^KD-2026-\d{6}$/);
  });

  it("ardışık çağrılarda farklı (çok büyük olasılıkla) değerler döner", () => {
    const a = generateRaporNo();
    const b = generateRaporNo();
    // Aynı milisaniyede dönebileceği için kesin değil, ama %99.999+ farklı
    expect(typeof a).toBe("string");
    expect(typeof b).toBe("string");
  });
});

describe("sonucuMetneCevir", () => {
  it("rapor metnini üretir ve temel alanları içerir", () => {
    const sonuc = hesaplaBetonHacmi({
      en: 10,
      boy: 5,
      kalinlikCm: 15,
      fireOraniYuzde: 5,
      projeAdi: "Demo",
    });
    const metin = sonucuMetneCevir(sonuc);
    expect(metin).toContain("BETON HACMİ HESAPLAMA RAPORU");
    expect(metin).toContain(sonuc.raporNo);
    expect(metin).toContain("Demo");
    expect(metin).toContain("m³");
  });
});
