import { useState } from 'react';
import { Check, Download, FolderOpen, Save, Trash2, X } from 'lucide-react';
import type { SavedSnippet, SessionState, UserProgress } from '../../store/progressStore';
import { IdeWorkspace } from '../shared/IdeWorkspace';

const SANDBOX_TEMPLATES: Array<{ label: string; code: string }> = [
  {
    label: '.model small',
    code: `.model small
.stack 100h
.data
    msg db 'Merhaba 8086!$'
.code
main proc
    mov ax, @data
    mov ds, ax

    mov dx, offset msg
    mov ah, 09h
    int 21h

    mov ah, 4ch
    int 21h
main endp
end main`,
  },
  {
    label: 'MACRO + LOCAL',
    code: `.model small
.stack 100h
.data
    vals db -4, 7, -2
.code
absReg macro r
    local done
    cmp r, 0
    jns done
    neg r
done:
endm

main proc
    mov ax, @data
    mov ds, ax

    mov si, offset vals
    mov cx, 3
lp:
    mov al, [si]
    absReg al
    mov [si], al
    inc si
    loop lp

    mov ah, 4ch
    int 21h
main endp
end main`,
  },
  {
    label: 'DIV 2 Basamak',
    code: `.model small
.stack 100h
.data
    num db 75
    msg db 'Sayi: $'
.code
main proc
    mov ax, @data
    mov ds, ax

    mov dx, offset msg
    mov ah, 09h
    int 21h

    mov al, num
    call printTwoDigits

    mov ah, 4ch
    int 21h
main endp

printTwoDigits proc
    mov ah, 0
    mov bl, 10
    div bl
    mov bh, ah

    mov dl, al
    add dl, 30h
    mov ah, 02h
    int 21h

    mov dl, bh
    add dl, 30h
    mov ah, 02h
    int 21h
    ret
printTwoDigits endp
end main`,
  },
  {
    label: 'Karakter Al (01h)',
    code: `.model small
.stack 100h
.data
    ask db 'Bir harf gir: $'
    outMsg db 13, 10, 'Girdigin harf: $'
.code
main proc
    mov ax, @data
    mov ds, ax

    mov dx, offset ask
    mov ah, 09h
    int 21h

    mov ah, 01h         ; Klavyeden 1 karakter al -> AL
    int 21h
    mov bl, al          ; AL'yi yedekle

    mov dx, offset outMsg
    mov ah, 09h
    int 21h

    mov dl, bl
    mov ah, 02h
    int 21h

    mov ah, 4ch
    int 21h
main endp
end main`,
  },
  {
    label: 'String Al (0Ah)',
    code: `.model small
.stack 100h
.data
    ask db 'Adini yaz: $'
    greet db 'Merhaba, $'
    buf db 20, ?, 20 dup(?)
.code
main proc
    mov ax, @data
    mov ds, ax

    mov dx, offset ask
    mov ah, 09h
    int 21h

    mov dx, offset buf
    mov ah, 0ah         ; Satir oku: [buf+1]=uzunluk, [buf+2..]=metin
    int 21h

    ; Metnin sonuna '$' koy ki AH=09h ile yazdirabilelim
    mov bl, buf + 1
    mov bh, 0
    mov byte ptr buf[bx + 2], '$'

    mov dx, offset greet
    mov ah, 09h
    int 21h

    mov dx, offset buf + 2
    mov ah, 09h
    int 21h

    mov ah, 4ch
    int 21h
main endp
end main`,
  },
];

interface SandboxViewProps {
  progress: UserProgress;
  onUpdateSession: (patch: Partial<SessionState>) => void;
  onSaveSnippet: (name: string, code: string, existingId?: string) => string;
  onDeleteSnippet: (id: string) => void;
}

export function SandboxView({
  progress,
  onUpdateSession,
  onSaveSnippet,
  onDeleteSnippet,
}: SandboxViewProps) {
  const [code, setCode] = useState(
    () => progress.sessionState.sandboxCode ?? SANDBOX_TEMPLATES[0].code,
  );
  const [editorKey, setEditorKey] = useState<string>('sandbox-init');
  const [snippetName, setSnippetName] = useState('');
  const [activeSnippetId, setActiveSnippetId] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const handleCodeChange = (next: string) => {
    setCode(next);
    onUpdateSession({ sandboxCode: next });
  };

  const handleSaveNew = () => {
    const label = snippetName.trim() || `Kayıt ${progress.savedSnippets.length + 1}`;
    const savedId = onSaveSnippet(label, code);
    setActiveSnippetId(savedId);
    setSnippetName(label);
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 1600);
  };

  const handleUpdateActive = () => {
    if (!activeSnippetId) {
      handleSaveNew();
      return;
    }
    const existing = progress.savedSnippets.find((s) => s.id === activeSnippetId);
    const label = snippetName.trim() || existing?.name || 'Kayıt';
    onSaveSnippet(label, code, activeSnippetId);
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 1600);
  };

  const handleLoadSnippet = (snip: SavedSnippet) => {
    setCode(snip.code);
    setActiveSnippetId(snip.id);
    setSnippetName(snip.name);
    setEditorKey(`snip-${snip.id}-${Date.now()}`);
    onUpdateSession({ sandboxCode: snip.code });
    setPanelOpen(false);
  };

  const handleDelete = (id: string) => {
    onDeleteSnippet(id);
    if (activeSnippetId === id) {
      setActiveSnippetId(null);
    }
  };

  const handleLoadTemplate = (tplLabel: string, tplCode: string) => {
    setCode(tplCode);
    setActiveSnippetId(null);
    setEditorKey(`tpl-${tplLabel}-${Date.now()}`);
    onUpdateSession({ sandboxCode: tplCode });
  };

  const handleDownloadAsm = (name: string, content: string) => {
    const safeName =
      name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9çğıöşü_-]+/gi, '_')
        .replace(/^_+|_+$/g, '') || 'program';
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName}.asm`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeSnippet = activeSnippetId
    ? progress.savedSnippets.find((s) => s.id === activeSnippetId)
    : null;

  return (
    <div className="space-y-2.5">
      {/* Compact Save & Load Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#0f1626] px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={snippetName}
            onChange={(e) => setSnippetName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSaveNew();
            }}
            placeholder="Kayıt adı (örn. PDF Ex 1)"
            className="w-48 rounded-md bg-[#0a0f1c] px-2.5 py-1 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
          />

          <button
            type="button"
            onClick={handleSaveNew}
            className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-emerald-500"
          >
            {justSaved ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
            {justSaved ? 'Kaydedildi' : 'Farklı Kaydet'}
          </button>

          {activeSnippet && (
            <button
              type="button"
              onClick={handleUpdateActive}
              className="inline-flex items-center gap-1 rounded-md bg-cyan-600/90 px-2.5 py-1 text-xs font-medium text-white transition hover:bg-cyan-500"
            >
              Üzerine Yaz
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleDownloadAsm(snippetName || activeSnippet?.name || '8086_kod', code)}
            title=".asm dosyası olarak indir"
            className="inline-flex items-center gap-1 rounded-md bg-[#0a0f1c] px-2.5 py-1 text-xs text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >
            <Download className="h-3.5 w-3.5" />
            .asm
          </button>

          <button
            type="button"
            onClick={() => setPanelOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
              panelOpen
                ? 'bg-cyan-600 text-white'
                : 'bg-[#0a0f1c] text-cyan-300 hover:bg-slate-800'
            }`}
          >
            <FolderOpen className="h-3.5 w-3.5" />
            Kayıtlarım ({progress.savedSnippets.length})
          </button>
        </div>
      </div>

      {/* Expandable Saved Snippets Panel */}
      {panelOpen && (
        <div className="rounded-lg bg-[#0f1626] p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-200">
              Tarayıcıya Kaydedilen Kodlar (localStorage)
            </span>
            <button
              type="button"
              onClick={() => setPanelOpen(false)}
              className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {progress.savedSnippets.length === 0 ? (
            <p className="rounded-md bg-[#0a0f1c] px-3 py-2 text-xs text-slate-400">
              Henüz kayıtlı kodun yok. Yukarıya bir ad yazıp <strong>Farklı Kaydet</strong>&apos;e basabilirsin.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {progress.savedSnippets.map((snip) => {
                const isActive = snip.id === activeSnippetId;
                return (
                  <div
                    key={snip.id}
                    className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs ${
                      isActive
                        ? 'bg-cyan-500/15 ring-1 ring-cyan-500/40'
                        : 'bg-[#0a0f1c]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleLoadSnippet(snip)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="truncate font-semibold text-white">{snip.name}</div>
                      <div className="text-[10px] text-slate-400">{snip.updatedAt}</div>
                    </button>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDownloadAsm(snip.name, snip.code)}
                        title=".asm indir"
                        className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-cyan-300"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(snip.id)}
                        title="Sil"
                        className="rounded p-1 text-slate-400 hover:bg-rose-950/60 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <IdeWorkspace
        editorKey={editorKey}
        code={code}
        onCodeChange={handleCodeChange}
        editorTitle={activeSnippet ? `Serbest IDE · ${activeSnippet.name}` : 'Serbest IDE'}
        editorHeightClass="h-[calc(100vh-175px)] min-h-[420px]"
        extraHeaderActions={
          <div className="flex items-center gap-1">
            {SANDBOX_TEMPLATES.map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() => handleLoadTemplate(tpl.label, tpl.code)}
                className="rounded bg-[#0a0f1c] px-2 py-0.5 text-[11px] text-slate-400 transition hover:text-cyan-300"
              >
                {tpl.label}
              </button>
            ))}
          </div>
        }
      />
    </div>
  );
}
