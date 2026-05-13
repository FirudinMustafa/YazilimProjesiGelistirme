"use client";

import { useMemo, useState } from "react";
import {
  hesaplaBetonHacmi,
  sonucuMetneCevir,
  BetonHacmiValidationError,
  DEFAULT_FIRE_ORANI,
  type BetonHacmiSonuc,
} from "@/lib/beton-hacmi";

type FormState = {
  en: string;
  boy: string;
  kalinlikCm: string;
  fireOraniYuzde: string;
  projeAdi: string;
  notlar: string;
};

const INITIAL_FORM: FormState = {
  en: "",
  boy: "",
  kalinlikCm: "15",
  fireOraniYuzde: String(DEFAULT_FIRE_ORANI),
  projeAdi: "",
  notlar: "",
};

export default function Home() {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [sonuc, setSonuc] = useState<BetonHacmiSonuc | null>(null);
  const [hata, setHata] = useState<string | null>(null);

  const formGecerli = useMemo(
    () => form.en !== "" && form.boy !== "" && form.kalinlikCm !== "",
    [form]
  );

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setHata(null);
    setSonuc(null);

    try {
      const result = hesaplaBetonHacmi({
        en: Number(form.en),
        boy: Number(form.boy),
        kalinlikCm: Number(form.kalinlikCm),
        fireOraniYuzde: Number(form.fireOraniYuzde),
        projeAdi: form.projeAdi || undefined,
        notlar: form.notlar || undefined,
      });
      setSonuc(result);
    } catch (err) {
      if (err instanceof BetonHacmiValidationError) {
        setHata(err.message);
      } else if (err instanceof Error) {
        setHata(err.message);
      } else {
        setHata("Bilinmeyen bir hata oluştu.");
      }
    }
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setSonuc(null);
    setHata(null);
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <header className="mb-10">
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
          Beton Hacmi Hesaplama —{" "}
          <span className="text-brand">Prototip</span>
        </h1>
        <p className="mt-2 text-gray-600">
          Yazılım Geliştirme Projesi · Algoritma demosu. En, boy, kalınlık ve
          fire oranını girin; net ve fire dahil hacmi anında görün.
        </p>
      </header>

      <div className="grid gap-8 md:grid-cols-2">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
        >
          <h2 className="mb-4 text-lg font-semibold text-gray-900">
            Girdiler
          </h2>

          <div className="grid grid-cols-2 gap-4">
            <Field
              label="En (m)"
              required
              value={form.en}
              onChange={(v) => setForm({ ...form, en: v })}
              placeholder="50"
            />
            <Field
              label="Boy (m)"
              required
              value={form.boy}
              onChange={(v) => setForm({ ...form, boy: v })}
              placeholder="30"
            />
            <Field
              label="Kalınlık (cm)"
              required
              value={form.kalinlikCm}
              onChange={(v) => setForm({ ...form, kalinlikCm: v })}
              placeholder="15"
            />
            <Field
              label="Fire Oranı (%)"
              value={form.fireOraniYuzde}
              onChange={(v) => setForm({ ...form, fireOraniYuzde: v })}
              placeholder={String(DEFAULT_FIRE_ORANI)}
            />
          </div>

          <div className="mt-4">
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Proje Adı (opsiyonel)
            </label>
            <input
              type="text"
              value={form.projeAdi}
              onChange={(e) => setForm({ ...form, projeAdi: e.target.value })}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
              placeholder="Fabrika A — Zemin Betonu"
            />
          </div>

          <div className="mt-4">
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Notlar (opsiyonel)
            </label>
            <textarea
              value={form.notlar}
              onChange={(e) => setForm({ ...form, notlar: e.target.value })}
              rows={3}
              className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
            />
          </div>

          {hata && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              ⚠️ {hata}
            </div>
          )}

          <div className="mt-6 flex gap-3">
            <button
              type="submit"
              disabled={!formGecerli}
              className="flex-1 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              Hesapla
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
            >
              Sıfırla
            </button>
          </div>
        </form>

        {/* Sonuç */}
        <section
          aria-live="polite"
          className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
        >
          <h2 className="mb-4 text-lg font-semibold text-gray-900">Sonuç</h2>

          {sonuc ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-lg bg-gray-50 p-3 text-sm">
                <span className="text-gray-600">Rapor No</span>
                <span className="font-mono font-medium text-gray-900">
                  {sonuc.raporNo}
                </span>
              </div>

              <div className="rounded-xl bg-brand/10 p-5 text-center">
                <div className="text-sm text-gray-600">Net Hacim</div>
                <div className="text-4xl font-bold text-brand">
                  {sonuc.netHacimM3.toLocaleString("tr-TR")}
                </div>
                <div className="text-sm text-brand">m³</div>
              </div>

              <Stat
                label={`Fire Dahil (%${sonuc.fireOraniYuzde})`}
                value={`${sonuc.fireDahilHacimM3.toLocaleString("tr-TR")} m³`}
                highlight
              />
              <Stat label="Yüzey Alanı" value={`${sonuc.alanM2.toLocaleString("tr-TR")} m²`} />
              <Stat
                label="Fire Miktarı"
                value={`${sonuc.fireTutariM3.toLocaleString("tr-TR")} m³`}
              />

              <details className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm">
                <summary className="cursor-pointer font-medium text-gray-700">
                  Metin Raporu (kopyalamak için)
                </summary>
                <pre className="mt-3 whitespace-pre-wrap text-xs text-gray-600">
                  {sonucuMetneCevir(sonuc)}
                </pre>
              </details>

              <p className="text-xs text-gray-500">
                ⚠️ Bu hesaplama tahmindir ve fiyat içermez. Zemin düzensizliği,
                kalıp kayıpları nedeniyle fiili tüketim değişebilir.
              </p>
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-gray-300 text-sm text-gray-500">
              Formu doldurup &quot;Hesapla&quot; butonuna basın.
            </div>
          )}
        </section>
      </div>

      <footer className="mt-12 border-t border-gray-200 pt-6 text-center text-xs text-gray-500">
        Algoritma:{" "}
        <code className="rounded bg-gray-100 px-2 py-0.5 font-mono">
          netHacim = en × boy × (kalınlık ÷ 100); fireDahil = netHacim × (1 +
          fire ÷ 100)
        </code>
      </footer>
    </main>
  );
}

// ----- Küçük yardımcı bileşenler -----

function Field({
  label,
  value,
  onChange,
  placeholder,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-gray-700">
        {label}
        {required && <span className="ml-0.5 text-red-500">*</span>}
      </label>
      <input
        type="number"
        step="any"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
      />
    </div>
  );
}

function Stat({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between rounded-lg p-3 text-sm ${
        highlight ? "bg-brand/5 ring-1 ring-brand/20" : "bg-gray-50"
      }`}
    >
      <span className="text-gray-600">{label}</span>
      <span className="font-semibold text-gray-900">{value}</span>
    </div>
  );
}
