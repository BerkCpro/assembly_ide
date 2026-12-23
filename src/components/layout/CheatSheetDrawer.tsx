import { useEffect, useRef, useState } from 'react';
import { BookOpen, Check, Copy, X } from 'lucide-react';

interface CheatSheetDrawerProps {
  open: boolean;
  onClose: () => void;
}

const TEMPLATE_SNIPPET = `.model small
.stack 100h
.data
    ; degiskenler ve mesajlar (sonu '$' ile biter)
.code
main proc
    mov ax, @data       ; DS veri segmentini gostermeli
    mov ds, ax

    ; kodun buraya

    mov ah, 4ch         ; DOS'a guvenli cikis
    int 21h
main endp

; yardimci prosedurler buraya (sonuna RET koy!)

end main`;

export function CheatSheetDrawer({ open, onClose }: CheatSheetDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleCopyTemplate = async () => {
    try {
      await navigator.clipboard.writeText(TEMPLATE_SNIPPET);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label="8086 Hızlı Kopya Kağıdı"
      className="cheat-drawer"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onClose();
        }
      }}
    >
      <div className="flex h-full w-full justify-end">
        <aside className="cheat-drawer-sheet flex h-full w-full max-w-xl flex-col border-l border-slate-700/80 bg-[#0d1424] text-slate-100 shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-400">
                <BookOpen className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">CEN3005 Hızlı Kopya Kağıdı</h2>
                <p className="text-xs text-slate-400">PDF Referans Tabloları & Sınav Tuzakları (Esc ile kapat)</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              autoFocus
              aria-label="Kopya kağıdını kapat"
              className="rounded-lg border border-slate-700 bg-slate-800/80 p-1.5 text-slate-300 transition hover:border-slate-500 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-6 overflow-y-auto p-5 text-sm">
            {/* 1. .model small template */}
            <section>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="font-semibold text-cyan-300">1. .model small Şablonu</h3>
                <button
                  type="button"
                  onClick={handleCopyTemplate}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:border-cyan-500/60 hover:text-cyan-300"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Kopyalandı' : 'Şablonu Kopyala'}
                </button>
              </div>
              <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-[#090e1a] p-3 font-mono text-xs leading-relaxed text-slate-200">
                {TEMPLATE_SNIPPET}
              </pre>
            </section>

            {/* 2. INT 21h table */}
            <section>
              <h3 className="mb-2 font-semibold text-cyan-300">2. DOS Servisleri (INT 21h)</h3>
              <div className="overflow-hidden rounded-lg border border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900/90 text-slate-300">
                    <tr>
                      <th className="px-3 py-2 font-mono">AH</th>
                      <th className="px-3 py-2">Ne Yapar?</th>
                      <th className="px-3 py-2">Girdi & Not</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 bg-[#0a101d]">
                    <tr>
                      <td className="px-3 py-2 font-mono font-semibold text-amber-300">01h</td>
                      <td className="px-3 py-2">Karakter oku (ekrana basarak)</td>
                      <td className="px-3 py-2 text-slate-300">
                        Sonuç <code className="text-cyan-300">AL</code> içine gelir (rakam için <code className="text-amber-300">-30h</code>)
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 font-mono font-semibold text-amber-300">07h / 08h</td>
                      <td className="px-3 py-2">Karakter oku (gizli / echo yok)</td>
                      <td className="px-3 py-2 text-slate-300">
                        Ekrana yazmadan <code className="text-cyan-300">AL</code> içine alır
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 font-mono font-semibold text-amber-300">0Ah</td>
                      <td className="px-3 py-2">String (satır) oku</td>
                      <td className="px-3 py-2 text-slate-300">
                        <code className="text-cyan-300">DX = offset buf</code> (<code className="text-slate-200">buf db 20, ?, 20 dup(?)</code> → <code className="text-emerald-300">[buf+1]</code> uzunluk, <code className="text-emerald-300">buf+2</code> metin)
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 font-mono font-semibold text-amber-300">09h</td>
                      <td className="px-3 py-2">String yazdır</td>
                      <td className="px-3 py-2 text-slate-300">
                        <code className="text-cyan-300">DX = offset msg</code> (Sonu mutlaka <code className="text-emerald-300">$</code> ile bitmeli!)
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 font-mono font-semibold text-amber-300">02h</td>
                      <td className="px-3 py-2">Tek karakter yazdır</td>
                      <td className="px-3 py-2 text-slate-300">
                        <code className="text-cyan-300">DL = karakter</code> (0–9 rakam için <code className="text-amber-300">+30h</code>).{' '}
                        <span className="font-semibold text-rose-300">DİKKAT: AL = DL olur!</span>
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 font-mono font-semibold text-amber-300">4Ch / 00h</td>
                      <td className="px-3 py-2">Programı bitir</td>
                      <td className="px-3 py-2 text-slate-300">DOS&apos;a normal dönüş (<code>INT 20h</code> de desteklenir)</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-xs text-slate-400">
                Yeni satır için mesaj başına <code className="text-emerald-300">13, 10</code> (CR, LF) ekle: <code className="text-slate-200">msg2 db 13, 10, &apos;Negative: $&apos;</code>
              </p>
            </section>

            {/* 3. PROC vs MACRO */}
            <section>
              <h3 className="mb-2 font-semibold text-cyan-300">3. PROC vs MACRO Farkları</h3>
              <div className="overflow-hidden rounded-lg border border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900/90 text-slate-300">
                    <tr>
                      <th className="px-3 py-2">Özellik</th>
                      <th className="px-3 py-2 text-sky-300">PROC</th>
                      <th className="px-3 py-2 text-purple-300">MACRO</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 bg-[#0a101d] text-slate-300">
                    <tr>
                      <td className="px-3 py-2 font-medium text-slate-200">Yazımı</td>
                      <td className="px-3 py-2 font-mono">ad proc ... ret ... ad endp</td>
                      <td className="px-3 py-2 font-mono">ad macro p1, p2 ... endm</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 font-medium text-slate-200">Çağrımı</td>
                      <td className="px-3 py-2 font-mono">call ad</td>
                      <td className="px-3 py-2 font-mono">ad arg1, arg2</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 font-medium text-slate-200">Ne olur?</td>
                      <td className="px-3 py-2">CPU zıplar, Stack&apos;e dönüş adresi atar, RET ile döner</td>
                      <td className="px-3 py-2">Assembler satırları doğrudan çağrı yerine kopyalar (CALL/RET yok)</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 font-medium text-slate-200">Kod Boyutu</td>
                      <td className="px-3 py-2">Tek kopya (kaç kez çağrılırsa çağrılsın)</td>
                      <td className="px-3 py-2">Her kullanımda yeni kopya</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2 font-medium text-slate-200">İç Etiketler</td>
                      <td className="px-3 py-2">Normal etiketler</td>
                      <td className="px-3 py-2 text-amber-300">Mutlaka <code>local</code> ile tanımla!</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            {/* 4. CMP -> CF / ZF / SF */}
            <section>
              <h3 className="mb-2 font-semibold text-cyan-300">4. CMP dest, source Sonrası Bayraklar ve Atlamalar</h3>
              <div className="overflow-hidden rounded-lg border border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900/90 text-slate-300">
                    <tr>
                      <th className="px-3 py-2">Durum</th>
                      <th className="px-2 py-2 text-center font-mono">CF</th>
                      <th className="px-2 py-2 text-center font-mono">ZF</th>
                      <th className="px-2 py-2 text-center font-mono">SF</th>
                      <th className="px-3 py-2">Atlama Komutu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 bg-[#0a101d] text-slate-300">
                    <tr>
                      <td className="px-3 py-2">dest &gt; source (işaretsiz)</td>
                      <td className="px-2 py-2 text-center font-mono">0</td>
                      <td className="px-2 py-2 text-center font-mono">0</td>
                      <td className="px-2 py-2 text-center font-mono">-</td>
                      <td className="px-3 py-2 font-mono text-emerald-300">JNC ve JNZ (ikisi de doğru)</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2">dest = source</td>
                      <td className="px-2 py-2 text-center font-mono">0</td>
                      <td className="px-2 py-2 text-center font-mono text-cyan-300 font-bold">1</td>
                      <td className="px-2 py-2 text-center font-mono">0</td>
                      <td className="px-3 py-2 font-mono text-cyan-300">JZ / JE</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2">dest &lt; source (işaretsiz)</td>
                      <td className="px-2 py-2 text-center font-mono text-amber-300 font-bold">1</td>
                      <td className="px-2 py-2 text-center font-mono">0</td>
                      <td className="px-2 py-2 text-center font-mono">-</td>
                      <td className="px-3 py-2 font-mono text-amber-300">JC</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2">İşaretli &lt; 0 (<code className="text-slate-200">cmp al, 0</code>)</td>
                      <td className="px-2 py-2 text-center font-mono">0</td>
                      <td className="px-2 py-2 text-center font-mono">0</td>
                      <td className="px-2 py-2 text-center font-mono text-rose-300 font-bold">1</td>
                      <td className="px-3 py-2 font-mono text-rose-300">JS (negatif) / JNS (≥ 0)</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            {/* 5. Slide 12 Directives & JMP vs CALL & IN/OUT */}
            <section>
              <h3 className="mb-2 font-semibold text-cyan-300">5. Slayt 12: Direktifler (DB/DW/DD/EQU) &amp; Noktalı Satırlar</h3>
              <div className="overflow-hidden rounded-lg border border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900/90 text-slate-300">
                    <tr>
                      <th className="px-3 py-2 font-mono">Direktif</th>
                      <th className="px-3 py-2">Boyut / Görev</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 bg-[#0a101d] text-slate-300">
                    <tr>
                      <td className="px-3 py-1.5 font-mono text-purple-300">.model small</td>
                      <td className="px-3 py-1.5">Kod 64KB + Veri 64KB bellek modeli (diğerleri: tiny, medium, compact, large, huge)</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-1.5 font-mono text-purple-300">.stack 100h</td>
                      <td className="px-3 py-1.5">Stack (yığın) için 256 byte yer ayırır</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-1.5 font-mono text-purple-300">.data / .code</td>
                      <td className="px-3 py-1.5">Veri (değişken) bölümü / Kod (komut) bölümü başlangıcı</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-1.5 font-mono text-amber-300">DB / DW / DD / DQ / DT</td>
                      <td className="px-3 py-1.5">1B (8-bit) / 2B (16-bit) / 4B (32-bit) / 8B (64-bit) / 10B (80-bit)</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-1.5 font-mono text-amber-300">DUP / EQU / OFFSET / PTR</td>
                      <td className="px-3 py-1.5">Tekrarlı dizi / Sabit (RAM&apos;de yer kaplamaz) / Adres / Boyut belirtme</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section>
              <h3 className="mb-2 font-semibold text-cyan-300">6. Slayt 15 &amp; 21: JMP vs CALL · IN &amp; OUT</h3>
              <div className="overflow-hidden rounded-lg border border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900/90 text-slate-300">
                    <tr>
                      <th className="px-3 py-2 text-sky-300">JMP</th>
                      <th className="px-3 py-2 text-purple-300">CALL</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 bg-[#0a101d] text-slate-300">
                    <tr>
                      <td className="px-3 py-1.5">Sadece <code>IP &lt;- L1</code> yapar, Stack kullanmaz</td>
                      <td className="px-3 py-1.5">Önce dönüş adresini Stack&apos;e atar (<code>PUSH IP</code>), sonra atlar</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-1.5">Koşullu (JC, JZ, JS, JO, JP...) ve koşulsuz vardır</td>
                      <td className="px-3 py-1.5">8086&apos;da yalnızca koşulsuzdur</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-1.5"><code>RET</code> gerekmez</td>
                      <td className="px-3 py-1.5">Geri dönmek için <code>RET</code> (<code>POP IP</code>) şarttır</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="mt-2 rounded-lg bg-[#0a101d] px-3 py-2 text-xs text-slate-300">
                <strong className="text-cyan-300">IN &amp; OUT (I/O):</strong> Sadece <code>AX/AH/AL</code> kullanılır. Direct 8-bit port: <code>IN AL, 60H</code> / <code>OUT 70H, AH</code>. Indirect 16-bit port (<code>DX</code> ile): <code>IN AH, DX</code> / <code>OUT DX, AX</code>.
              </p>
            </section>

            {/* 7. 6 Exam Traps */}
            <section className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-3.5">
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-rose-300">
                6 Kritik Sınav Tuzağı (Kontrol Listesi)
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-300">
                <li>1. <strong>Boyut uyuşmazlığı:</strong> <code>MOV AX, BL</code> yasak — 8-bit ile 8-bit, 16-bit ile 16-bit!</li>
                <li>2. <strong>RET unutma:</strong> Her yardımcı <code>PROC</code> sonunda <code>RET</code> olmalı.</li>
                <li>3. <strong>LOCAL unutma:</strong> Etiket içeren <code>MACRO</code> 2+ kez çağrılacaksa <code>local etiket</code> şart.</li>
                <li>4. <strong>Komut adını değişken yapma:</strong> <code>neg db 0</code> hata verir → <code>negCount db 0</code> yaz.</li>
                <li>5. <strong>$ unutma:</strong> <code>AH=09h</code> stringlerinin sonunda mutlaka <code>$</code> olmalı.</li>
                <li>6. <strong>DIV + INT 21h:</strong> <code>DIV BL</code> öncesi <code>mov ah, 0</code> yap; sonrasında kalanı (<code>AH</code>) <code>BH</code>&apos;ye yedekle çünkü <code>INT 21h (02h)</code> hem <code>AH</code>&apos;ı hem <code>AL</code>&apos;yi değiştirir!</li>
              </ul>
            </section>
          </div>
        </aside>
      </div>
    </dialog>
  );
}
