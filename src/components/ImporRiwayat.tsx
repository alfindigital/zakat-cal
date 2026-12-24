import { useRef, type ReactNode } from "react";
import { toast } from "sonner";
import { Button, type ButtonProps } from "@/components/ui/button";
import { importHistory } from "@/lib/zakat";

interface Props extends Pick<ButtonProps, "variant" | "className"> {
  onChanged: () => void;
  children: ReactNode;
}

/** Tombol memulihkan riwayat dari berkas hasil Ekspor. */
export default function ImporRiwayat({ onChanged, variant, className, children }: Props) {
  const fileRef = useRef<HTMLInputElement | null>(null);

  const pilih = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data)) throw new Error("bukan daftar riwayat");
      importHistory(data, "merge");
      onChanged();
      toast.success("Riwayat diimpor");
    } catch {
      toast.error("File tidak valid");
    }
  };

  return (
    <>
      <Button variant={variant} size="sm" className={className} onClick={() => fileRef.current?.click()} aria-label="Impor riwayat">
        {children}
      </Button>
      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={pilih} />
    </>
  );
}
