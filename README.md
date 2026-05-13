# YazilimProjesiGelistirme — Beton Hacmi Hesaplama Algoritması (Prototip)

> **Yazılım Geliştirme Projesi** kapsamında bireysel görev çıktısı.
> Yazar: **Firudin Mustafayev** · firudinmustafayev00@gmail.com

Bu repo; bir endüstriyel zemin / döşeme projesinde dökülecek **beton hacmini hesaplayan saf TypeScript algoritmasının prototipini** ve algoritmayı sergileyen küçük bir **Next.js 15 demo arayüzünü** içerir.

---

## 📋 Görev Kapsamı

Proje grubumda bana atanan üç görev:

1. ✅ **Beton hacmi hesaplama algoritması prototipi** (`src/lib/beton-hacmi.ts`)
2. ✅ **README.md ve proje dokümantasyonu** (bu dosya)
3. ✅ **Proje klasör yapısının oluşturulması** (Next.js init — App Router, TypeScript, Tailwind)

---

## 🧮 Algoritma

### Formül

```
alan           = en (m) × boy (m)
netHacim       = alan × (kalınlık (cm) ÷ 100)
fireCarpan     = 1 + (fireOranı (%) ÷ 100)
fireDahilHacim = netHacim × fireCarpan
fireMiktari    = fireDahilHacim − netHacim
```

### Kabuller ve Sınırlar

| Parametre        | Min   | Max  | Birim | Varsayılan |
|------------------|------:|-----:|:------|:----------:|
| En               | 0.1   | 1000 | m     | —          |
| Boy              | 0.1   | 1000 | m     | —          |
| Kalınlık         | 5     | 100  | cm    | —          |
| Fire Oranı       | 0     | 30   | %     | **5**      |

- Sonuçlar **2 ondalık basamağa** yuvarlanır (1 dm³ hassasiyet — saha pratiğinde beton 0.5 m³ adımıyla sipariş edildiği için yeterli).
- Tüm hatalar `BetonHacmiValidationError` sınıfı ile fırlatılır; hata nesnesi hatalı alan adını (`field`) taşır.
- Rapor numarası: `KD-{yıl}-{6 basamak rastgele}` (örn. `KD-2026-038412`).

### Genel Bakış

```ts
import { hesaplaBetonHacmi } from "@/lib/beton-hacmi";

const sonuc = hesaplaBetonHacmi({
  en: 50,
  boy: 30,
  kalinlikCm: 15,
  fireOraniYuzde: 5,
  projeAdi: "Fabrika A — Zemin",
});

console.log(sonuc);
// {
//   alanM2: 1500,
//   netHacimM3: 225,
//   fireDahilHacimM3: 236.25,
//   fireTutariM3: 11.25,
//   fireOraniYuzde: 5,
//   raporNo: "KD-2026-038412",
//   hesaplananZaman: "2026-05-13T09:14:22.510Z",
//   projeAdi: "Fabrika A — Zemin",
// }
```

### Algoritma Adımları

1. **Validation** — Tüm sayısal girdilerin `Number.isFinite` olduğu doğrulanır, sonra her biri kendi `[min, max]` aralığında olup olmadığı kontrol edilir. Aksi durumda Türkçe mesajlı `BetonHacmiValidationError` fırlatılır.
2. **Hesaplama** — `kalınlık (cm)` metreye çevrilir, yüzey alanı ve net hacim çarpımı yapılır, fire çarpanı uygulanır.
3. **Raporlama** — Yuvarlanmış sayılar, üretilen rapor numarası, ISO zaman damgası ve isteğe bağlı meta (proje adı, notlar) tek bir `BetonHacmiSonuc` nesnesine paketlenir.

`sonucuMetneCevir(sonuc)` yardımcı fonksiyonu, sonucu CLI/log/PDF için insan okunabilir Türkçe metne dönüştürür.

---

## 🗂️ Klasör Yapısı

```
YazilimGelistirmeProjesi/
├── src/
│   ├── app/
│   │   ├── layout.tsx          # Kök layout (Türkçe HTML, metadata)
│   │   ├── page.tsx            # Demo UI — algoritmayı kullanan etkileşimli form
│   │   └── globals.css         # Tailwind direktifleri
│   └── lib/
│       ├── beton-hacmi.ts      # ⭐ Algoritma prototipi (saf TS)
│       └── beton-hacmi.test.ts # Vitest birim testleri
├── public/                     # Statik dosyalar (boş)
├── package.json
├── tsconfig.json
├── next.config.mjs
├── tailwind.config.ts
├── postcss.config.mjs
├── .eslintrc.json
├── .gitignore
└── README.md
```

**Tasarım kararları:**

- Algoritma **UI'dan tamamen bağımsız**. `src/lib/beton-hacmi.ts` Node, tarayıcı, CLI ya da farklı bir framework'ten çağrılabilir.
- UI **client component**, yalnızca formu ve sonucu render eder; tüm iş mantığı `lib`'dedir.
- **App Router** + TypeScript strict mode + Tailwind 3 ile minimum bağımlılık (üretim için sadece `next`, `react`, `react-dom`).

---

## 🚀 Kurulum & Çalıştırma

### Gereksinimler

- **Node.js ≥ 18.17** (Geliştirme `Node 25` üzerinde test edildi)
- **npm ≥ 9** (veya `pnpm` / `yarn` kullanılabilir)

### 1. Bağımlılıkları yükle

```bash
npm install
```

### 2. Geliştirme sunucusunu başlat

```bash
npm run dev
```

Tarayıcıda <http://localhost:3000> açılır.

### 3. Testleri çalıştır

```bash
npm test           # tek seferlik çalıştırma
npm run test:watch # değişiklik tetiklemeli
```

### 4. Production build

```bash
npm run build
npm start
```

### 5. Lint

```bash
npm run lint
```

---

## 🧪 Testler

`src/lib/beton-hacmi.test.ts` içinde **Vitest** ile yazılmış 17+ birim test:

- ✅ **Temel hesap**: 5×4×10 cm = 2 m³, 50×30×15 cm = 225 m³ (+ %5 fire = 236.25 m³)
- ✅ **Varsayılan fire oranı** uygulaması
- ✅ **Yuvarlama** (2 ondalık)
- ✅ **Rapor numarası** formatı (`KD-{yıl}-{6 digit}`)
- ✅ **Proje adı / notlar** doğru aktarılır
- ✅ **Validation**: negatif değer, sıfır, NaN, sınır altı/üstü kalınlık, fire >30%
- ✅ **Hata nesnesi** doğru `field` bilgisini taşır
- ✅ **Sınır değerler** (min/max) hesaplanabilir
- ✅ **`sonucuMetneCevir`** rapor metni üretir

---

## 📐 Mimari Notlar

### Neden saf fonksiyon?

Algoritmayı UI'dan ayrı, yan etkisiz bir modül olarak yazmak şu avantajları sağlıyor:

1. **Test edilebilirlik** — JSDOM ya da React Testing Library gerekmeden Vitest ile mikro-saniye süren testler.
2. **Yeniden kullanılabilirlik** — Aynı kod, ileride bir REST API endpoint'i (`/api/hesapla`), bir CLI aracı veya farklı bir UI çerçevesi (Vue, Svelte) ile yeniden paketlenebilir.
3. **Backend taşınabilirliği** — Algoritmanın Node.js sunucusunda da çalışacağına emin oluruz (DOM bağımlılığı yok).

### Hata yönetimi

Hatalar `Error` türetimi olan `BetonHacmiValidationError` sınıfı ile fırlatılır. UI bunu yakalayıp Türkçe mesajı kullanıcıya gösterir; ileride bir API endpoint'i de aynı hatayı 400 cevabına çevirebilir.

### İleri çalışmalar (yol haritası)

- [ ] PDF rapor üretimi (`jsPDF` ile, firma logosu ve disclaimer)
- [ ] REST API endpoint'i (`/api/beton-hacmi`)
- [ ] Donatı (demir) ağırlık ve epoksi sarfiyat algoritmaları (kardeş modüller)
- [ ] Çoklu plak/parça toplamı (toplu hesap modu)
- [ ] Beton sınıfı (C25/30, C30/37 …) öneri motoru, kullanım yükü ile

---

## 🤝 Takım

Bu repo, çok kişilik bir okul projesinin **alt-modülüdür**. Proje genelindeki diğer görevler (UI, veritabanı, raporlama, vb.) takım arkadaşlarının repolarındadır.

---

## 📄 Lisans

Bu çalışma akademik amaçlı geliştirilmiştir. Eğitim ve referans amaçlı serbestçe incelenebilir.
