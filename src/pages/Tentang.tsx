import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Send } from "lucide-react";
import { TELEGRAM_BASE } from "@/lib/contact";
import { useSeo, SITE_URL } from "@/lib/seo";
import { ACUAN, RUJUKAN } from "@/lib/acuan";

export default function Tentang() {
  useSeo({
    title: "Tentang ZakatCal — Metodologi, Sumber & Disclaimer",
    description:
      "Metodologi perhitungan zakat di ZakatCal, sumber rujukan (BAZNAS & fikih klasik), kebijakan privasi, dan disclaimer. Kalkulator zakat online gratis.",
    path: "/tentang",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "AboutPage",
      name: "Tentang ZakatCal",
      url: `${SITE_URL}/tentang`,
    },
  });

  return (
    <main
      className="mx-auto w-full max-w-2xl px-4 py-4 sm:px-6 sm:py-6 md:px-10 lg:px-12 md:py-8 flex-1 space-y-4 sm:space-y-5 md:space-y-6"
      style={{ paddingBottom: "calc(5.5rem + env(safe-area-inset-bottom, 0px))" }}
    >
      <div className="text-center space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Tentang ZakatCal</h1>
        <p className="text-sm text-muted-foreground sm:text-base">
          Kalkulator zakat online gratis, akurat, dan menjaga privasi.
        </p>
      </div>

      <Card>
        <CardHeader className="pb-2"><h2 className="text-lg font-semibold leading-none tracking-tight">Metodologi Perhitungan</h2></CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground leading-relaxed">
          <ul className="list-disc list-inside space-y-1.5">
            <li><span className="text-foreground font-medium">Nisab</span> — setara 85 gram emas atau 595 gram perak. Harga logam dapat Anda atur manual dan tersimpan di perangkat.</li>
            <li><span className="text-foreground font-medium">Nisab penghasilan</span>: angka BAZNAS {ACUAN.tahun} atau 85 gram emas murni, Anda yang memilih.</li>
            <li><span className="text-foreground font-medium">Kadar</span> — 2,5% (maal, penghasilan, perniagaan, ma'din), 5%/10% (pertanian, nisab 653 kg gabah), 20% (rikaz), tabel khusus (peternakan), 2,5 kg/jiwa (fitrah).</li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2"><h2 className="text-lg font-semibold leading-none tracking-tight">Sumber Rujukan</h2></CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground leading-relaxed">
          <ul className="space-y-2">
            {RUJUKAN.map((r) => (
              <li key={r.url}>
                <a href={r.url} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline underline-offset-4">
                  {r.nama}
                </a>
                <span className="block">{r.isi}</span>
              </li>
            ))}
          </ul>
          <p>
            Zakat fitrah dan fidyah memakai {ACUAN.skFitrah}. Zakat penghasilan memakai {ACUAN.skPenghasilan}. Terakhir
            dicek {ACUAN.diperiksa}.
          </p>
          <p>Kami membaca peraturan di atas, tetapi aplikasi ini belum diperiksa oleh BAZNAS atau ulama. Untuk keputusan yang mengikat, konsultasikan dengan amil zakat atau ustadz tepercaya.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2"><h2 className="text-lg font-semibold leading-none tracking-tight">Privasi</h2></CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground leading-relaxed">
          <p>Semua perhitungan dilakukan sepenuhnya di perangkat Anda (browser). Angka penghasilan dan harta yang Anda masukkan <span className="text-foreground font-medium">tidak pernah dikirim ke server mana pun</span>. Riwayat hanya disimpan di penyimpanan lokal perangkat dan bisa Anda ekspor/hapus kapan saja.</p>
          <p>Saat dibuka, aplikasi meminta harga emas, perak, dan kurs ke gold-api.com dan exchangerate-api.com. Yang dikirim hanya permintaan harga. Ini bisa dimatikan di Pengaturan.</p>
          <p>Tautan dari tombol Bagikan memuat nominal zakat Anda, jadi siapa pun yang menerima tautannya bisa membacanya.</p>
          <p>Situs resmi ZakatCal dihosting di Lovable, yang menambahkan skrip statistik pengunjung miliknya sendiri.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2"><h2 className="text-lg font-semibold leading-none tracking-tight">Disclaimer</h2></CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground leading-relaxed">
          <p>Hasil perhitungan bersifat <span className="text-foreground font-medium">estimasi</span> untuk membantu, bukan fatwa. Perbedaan pendapat fikih, kondisi harta, dan kebijakan lembaga zakat setempat dapat memengaruhi nilai akhir. Pastikan menyalurkan zakat melalui amil/lembaga tepercaya.</p>
        </CardContent>
      </Card>

      {TELEGRAM_BASE && (
        <div className="rounded-xl border bg-card p-5 text-center space-y-3">
          <p className="text-sm text-muted-foreground">Ingin menunaikan atau bertanya tentang penyaluran zakat?</p>
          <Button asChild className="h-11">
            <a href={TELEGRAM_BASE} target="_blank" rel="noopener noreferrer">
              <Send className="mr-2 h-4 w-4" /> Hubungi via Telegram
            </a>
          </Button>
        </div>
      )}

      <div className="flex justify-center pt-2 text-sm">
        <Link to="/" className="font-semibold text-primary hover:underline">← Kembali ke kalkulator</Link>
      </div>
    </main>
  );
}

