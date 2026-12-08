import { Camera, Check, Loader2, Mic, Send, Square, Upload, X } from 'lucide-react';
import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  CATEGORY_LABELS,
  EXPENSE_CATEGORIES,
  type AssistantExtraction,
  type CategoryTotal,
  type Movement,
} from '../types/finance';
import { formatCOP, getTodayISO } from '../utils/finance';

interface AssistantPanelProps {
  monthKey: string;
  categoryTotals: CategoryTotal[];
  onConfirmSave: (movement: Omit<Movement, 'id' | 'createdAt'>) => void;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIndex = result.indexOf(',');
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
    };
    reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    reader.readAsDataURL(blob);
  });
}

export function AssistantPanel({
  monthKey,
  categoryTotals,
  onConfirmSave,
}: AssistantPanelProps) {
  const [text, setText] = useState('');
  const [mediaFile, setMediaFile] = useState<{
    name: string;
    mimeType: string;
    base64: string;
    previewUrl?: string;
  } | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [extraction, setExtraction] = useState<AssistantExtraction | null>(null);
  const [savedConfirmed, setSavedConfirmed] = useState(false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  const handleImagePick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setSavedConfirmed(false);
    try {
      const base64 = await blobToBase64(file);
      const previewUrl = URL.createObjectURL(file);
      setMediaFile({
        name: file.name,
        mimeType: file.type || 'image/jpeg',
        base64,
        previewUrl,
      });
    } catch {
      setError('No se pudo cargar la foto del recibo.');
    }
    e.target.value = '';
  };

  const handleAudioFilePick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setSavedConfirmed(false);
    try {
      const base64 = await blobToBase64(file);
      setMediaFile({
        name: file.name,
        mimeType: file.type || 'audio/mp3',
        base64,
      });
    } catch {
      setError('No se pudo cargar el archivo de audio.');
    }
    e.target.value = '';
  };

  const toggleRecording = async () => {
    if (isRecording && recorderRef.current) {
      recorderRef.current.stop();
      setIsRecording(false);
      return;
    }

    setError('');
    setSavedConfirmed(false);

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Tu navegador no permite grabar micrófono aquí. Puedes escribir o subir un audio.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4';
      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const base64 = await blobToBase64(blob);
        setMediaFile({
          name: 'Nota de voz grabada',
          mimeType,
          base64,
        });
      };

      recorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setError('No se pudo acceder al micrófono. Revisa los permisos o escribe tu gasto.');
    }
  };

  const handleAnalyze = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() && !mediaFile) {
      setError('Escribe un gasto, graba una nota de voz o sube una foto de recibo.');
      return;
    }

    setLoading(true);
    setError('');
    setSavedConfirmed(false);

    try {
      const response = await fetch('/api/assistant/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: text.trim(),
          mediaBase64: mediaFile?.base64,
          mimeType: mediaFile?.mimeType,
          todayISO: getTodayISO(),
        }),
      });

      const payload = (await response.json()) as {
        extraction?: AssistantExtraction;
        error?: string;
      };

      if (!response.ok || !payload.extraction) {
        setError(payload.error || 'No se pudo analizar el movimiento.');
        return;
      }

      setExtraction(payload.extraction);
    } catch {
      setError('Error de conexión al consultar el asistente.');
    } finally {
      setLoading(false);
    }
  };

  const projectedTotals = useMemo(() => {
    if (!extraction || extraction.kind !== 'gasto') {
      return categoryTotals;
    }
    const matchesMonth = extraction.date.startsWith(monthKey);
    if (!matchesMonth) return categoryTotals;

    return EXPENSE_CATEGORIES.map((cat) => {
      const existing = categoryTotals.find((c) => c.category === cat);
      const baseTotal = existing?.total ?? 0;
      const added = cat === extraction.category ? extraction.amount : 0;
      return {
        category: cat,
        label: CATEGORY_LABELS[cat],
        total: baseTotal + added,
        percentOfExpenses: existing?.percentOfExpenses ?? 0,
        count: (existing?.count ?? 0) + (added > 0 ? 1 : 0),
      };
    }).filter((c) => c.total > 0);
  }, [categoryTotals, extraction, monthKey]);

  const handleSaveExtracted = () => {
    if (!extraction) return;
    onConfirmSave({
      kind: extraction.kind,
      amount: extraction.amount,
      category: extraction.category,
      nature: extraction.nature,
      date: extraction.date,
      note: extraction.description,
      source: 'asistente',
    });

    setSavedConfirmed(true);
    setExtraction(null);
    setText('');
    setMediaFile(null);
  };

  return (
    <section
      aria-label="Asistente personal en COP"
      className="rounded-2xl bg-[#15191E] border border-white/[0.08] p-5 sm:p-6 space-y-5"
    >
      <div>
        <h2 className="text-base sm:text-lg font-semibold text-slate-100">
          Asistente de recibos y voz
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Envía texto, nota de voz o foto de recibo para extraer fecha, monto en COP, categoría y tipo. Nunca pedimos claves, tarjetas ni documentos.
        </p>
      </div>

      <form onSubmit={handleAnalyze} className="space-y-3.5">
        <div>
          <label htmlFor="assistant-text" className="sr-only">
            Describe tu gasto o ingreso en pesos colombianos
          </label>
          <textarea
            id="assistant-text"
            rows={3}
            placeholder='Ej. "Almuerzo hoy 24 mil en efectivo" o "Pagué $135.000 de internet fijo"'
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setError('');
            }}
            className="w-full p-3.5 rounded-xl bg-[#0D0F12] border border-white/[0.08] text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 resize-none"
          />
        </div>

        {/* Hidden file inputs */}
        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          onChange={handleImagePick}
          className="hidden"
        />
        <input
          ref={audioInputRef}
          type="file"
          accept="audio/*"
          onChange={handleAudioFilePick}
          className="hidden"
        />

        {/* Media Actions */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={toggleRecording}
            className={`min-h-[44px] px-2.5 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              isRecording
                ? 'bg-rose-500/20 border-rose-500 text-rose-300'
                : 'bg-[#0D0F12] border-white/[0.08] text-slate-200 hover:bg-[#1C2128]'
            }`}
          >
            {isRecording ? (
              <>
                <Square className="w-3.5 h-3.5" aria-hidden="true" />
                Detener
              </>
            ) : (
              <>
                <Mic className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                Grabar voz
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            className="min-h-[44px] px-2.5 rounded-xl bg-[#0D0F12] hover:bg-[#1C2128] border border-white/[0.08] text-xs font-medium text-slate-200 flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Camera className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
            Foto recibo
          </button>

          <button
            type="button"
            onClick={() => audioInputRef.current?.click()}
            className="min-h-[44px] px-2.5 rounded-xl bg-[#0D0F12] hover:bg-[#1C2128] border border-white/[0.08] text-xs font-medium text-slate-200 flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
            Subir audio
          </button>
        </div>

        {/* Attached Media Preview */}
        {mediaFile && (
          <div className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-[#0D0F12] border border-white/[0.08]">
            <div className="flex items-center gap-2.5 min-w-0">
              {mediaFile.previewUrl && (
                <img
                  src={mediaFile.previewUrl}
                  alt="Vista previa de recibo"
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-lg object-cover shrink-0"
                />
              )}
              <span className="text-xs text-slate-300 truncate">{mediaFile.name}</span>
            </div>
            <button
              type="button"
              onClick={() => setMediaFile(null)}
              aria-label="Quitar archivo adjunto"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-400"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {error && (
          <p role="alert" className="text-xs text-rose-400">
            {error}
          </p>
        )}

        {savedConfirmed && (
          <p className="text-xs font-medium text-emerald-400 flex items-center gap-1.5">
            <Check className="w-4 h-4" aria-hidden="true" />
            Registro guardado en tu control mensual.
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full min-h-[48px] rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              Extrayendo datos...
            </>
          ) : (
            <>
              <Send className="w-4 h-4" aria-hidden="true" />
              Extraer y previsualizar tabla
            </>
          )}
        </button>
      </form>

      {/* Extracted Table + Monthly Category Accumulator Table */}
      {extraction && (
        <div className="pt-4 border-t border-white/[0.08] space-y-4">
          {extraction.transcript && (
            <p className="text-xs text-slate-400">
              Audio detectado: <span className="text-slate-200">"{extraction.transcript}"</span>
            </p>
          )}

          <div>
            <h3 className="text-xs font-semibold text-emerald-400 mb-2">
              Registro extraído
            </h3>
            <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0D0F12] text-slate-400">
                  <tr>
                    <th className="py-2 px-3 font-medium">Fecha</th>
                    <th className="py-2 px-3 font-medium">Monto</th>
                    <th className="py-2 px-3 font-medium">Categoría</th>
                    <th className="py-2 px-3 font-medium">Tipo</th>
                    <th className="py-2 px-3 font-medium">Descripción</th>
                  </tr>
                </thead>
                <tbody className="bg-[#15191E] text-slate-100">
                  <tr className="border-t border-white/[0.06]">
                    <td className="py-2.5 px-3 font-mono-tabular whitespace-nowrap">
                      {extraction.date}
                    </td>
                    <td
                      className={`py-2.5 px-3 font-mono-tabular font-semibold whitespace-nowrap ${
                        extraction.kind === 'ingreso' ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {extraction.kind === 'ingreso' ? '+' : '-'}
                      {formatCOP(extraction.amount)}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {CATEGORY_LABELS[extraction.category] ?? extraction.category}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">{extraction.nature}</td>
                    <td className="py-2.5 px-3">{extraction.description}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-slate-300 mb-2">
              Acumulado proyectado del mes por categoría
            </h3>
            <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0D0F12] text-slate-400">
                  <tr>
                    <th className="py-2 px-3 font-medium">Categoría</th>
                    <th className="py-2 px-3 font-medium text-right">Acumulado COP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] bg-[#15191E]">
                  {projectedTotals.map((row) => (
                    <tr
                      key={row.category}
                      className={
                        row.category === extraction.category ? 'bg-emerald-500/10' : ''
                      }
                    >
                      <td className="py-2 px-3 text-slate-200">{row.label}</td>
                      <td className="py-2 px-3 text-right font-mono-tabular font-medium text-slate-100">
                        {formatCOP(row.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSaveExtracted}
              className="flex-1 min-h-[48px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <Check className="w-4 h-4" aria-hidden="true" />
              Confirmar y guardar
            </button>
            <button
              type="button"
              onClick={() => setExtraction(null)}
              className="min-h-[48px] px-4 rounded-xl bg-[#0D0F12] border border-white/[0.08] text-xs text-slate-300 hover:text-slate-100"
            >
              Descartar
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
