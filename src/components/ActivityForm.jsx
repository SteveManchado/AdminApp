import { useRef, useState } from 'react'
import { Paperclip, X, FileText, Image as ImageIcon } from 'lucide-react'
import { Button, Field, Modal } from './ui'
import { useApp } from '../store/AppStore'
import { SEDES, AREA_FUNCTIONS } from '../data/config'
import { cx } from '../lib/format'

export const fileSize = (b) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`)
export const isImage = (n) => /\.(jpe?g|png|gif|webp|heic)$/i.test(n)

export function EvidenceChip({ file, onRemove }) {
  const Icon = isImage(file.name) ? ImageIcon : FileText
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600">
      <Icon size={12} className="shrink-0 text-brand-500" />
      <span className="truncate">{file.name}</span>
      <span className="shrink-0 text-slate-400">{fileSize(file.size)}</span>
      {onRemove && (
        <button type="button" onClick={onRemove} className="-mr-0.5 rounded p-0.5 text-slate-400 hover:bg-slate-100" aria-label={`Quitar ${file.name}`}>
          <X size={12} />
        </button>
      )}
    </span>
  )
}

const DURATIONS = [15, 30, 45, 60, 90, 120, 180, 240]

/** Formulario para registrar una actividad. `task` opcional: tarea asignada que se está cerrando. */
export default function ActivityForm({ onClose, task, presetFunction }) {
  const { me, dispatch, toast, today, clockFor } = useApp()
  const fileRef = useRef(null)
  const functions = [...new Set([...me.functions, ...(task?.function ? [task.function] : [])])]
  const [f, setF] = useState({
    function: task?.function || presetFunction || functions[0],
    title: task?.title || presetFunction || '',
    date: today,
    hours: task ? Math.floor(task.estimatedHours) : 1,
    minutes: 0,
    sede: clockFor(me.id)?.sede || task?.sede || me.sede,
    area: me.area,
    description: '',
    evidence: [],
    completeTask: !!task,
  })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const total = Number(f.hours) * 60 + Number(f.minutes)

  const addFiles = (e) => {
    const files = [...e.target.files].map((x) => ({ name: x.name, size: x.size }))
    setF({ ...f, evidence: [...f.evidence, ...files].slice(0, 6) })
    e.target.value = ''
  }
  const submit = (e) => {
    e.preventDefault()
    if (total <= 0) return toast('Indica cuánto tiempo tomó la actividad', 'error')
    dispatch({
      type: 'activity/create',
      data: { empId: me.id, date: f.date, title: f.title || f.function, function: f.function, area: f.area, sede: f.sede, minutes: total, description: f.description, evidence: f.evidence, taskId: task?.id || null, startAt: Date.now() - total * 60000 },
      completeTask: task && f.completeTask ? task.id : null,
    })
    toast(task && f.completeTask ? 'Actividad registrada y tarea completada' : 'Actividad registrada')
    onClose()
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={task ? 'Registrar avance de tarea' : 'Registrar actividad'}
      subtitle={task ? task.title : 'Sustenta lo que hiciste en tu jornada.'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button type="submit" form="act-form">Guardar actividad</Button>
        </>
      }
    >
      <form id="act-form" onSubmit={submit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Función">
            <select className="input" value={f.function} onChange={(e) => setF({ ...f, function: e.target.value, title: f.title === f.function || !f.title ? e.target.value : f.title })}>
              {functions.map((fn) => <option key={fn}>{fn}</option>)}
            </select>
          </Field>
          <Field label="Fecha">
            <input type="date" className="input" value={f.date} max={today} onChange={set('date')} required />
          </Field>
          <Field label="Título / entregable" className="sm:col-span-2">
            <input className="input" value={f.title} onChange={set('title')} placeholder="Ej.: Conciliación de guías de la ruta norte" required />
          </Field>
        </div>

        <div>
          <span className="label">Tiempo invertido</span>
          <div className="scrollbar-none -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {DURATIONS.map((m) => (
              <button key={m} type="button" onClick={() => setF({ ...f, hours: Math.floor(m / 60), minutes: m % 60 })} className={cx('shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition', total === m ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200 text-slate-600 hover:border-slate-300')}>
                {m < 60 ? `${m} min` : `${m / 60} h`}
              </button>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <label className="relative block">
              <input type="number" min="0" max="16" className="input pr-14" value={f.hours} onChange={set('hours')} aria-label="Horas" />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">horas</span>
            </label>
            <label className="relative block">
              <input type="number" min="0" max="59" step="5" className="input pr-14" value={f.minutes} onChange={set('minutes')} aria-label="Minutos" />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">min</span>
            </label>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Sede">
            <select className="input" value={f.sede} onChange={set('sede')}>
              {Object.values(SEDES).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Área que se beneficia">
            <select className="input" value={f.area} onChange={set('area')}>
              {Object.keys(AREA_FUNCTIONS).map((a) => <option key={a}>{a}</option>)}
            </select>
          </Field>
        </div>

        <Field label="Detalle">
          <textarea rows={3} className="input resize-none" value={f.description} onChange={set('description')} placeholder="Qué hiciste, cantidades, resultados, observaciones…" />
        </Field>

        <div>
          <span className="label">Comprobantes (opcional)</span>
          <button type="button" onClick={() => fileRef.current?.click()} className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-200 px-4 py-4 text-sm font-semibold text-slate-500 transition hover:border-brand-300 hover:bg-brand-50/50 hover:text-brand-700">
            <Paperclip size={16} /> Adjuntar fotos o documentos
          </button>
          <input ref={fileRef} type="file" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt" className="hidden" onChange={addFiles} />
          {f.evidence.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {f.evidence.map((file, i) => <EvidenceChip key={i} file={file} onRemove={() => setF({ ...f, evidence: f.evidence.filter((_, j) => j !== i) })} />)}
            </div>
          )}
          <p className="mt-1.5 text-[11px] text-slate-400">Demo: se guarda el nombre y tamaño del archivo, no su contenido.</p>
        </div>

        {task && (
          <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
            <span className="text-sm">Marcar la tarea como completada</span>
            <input type="checkbox" className="h-5 w-5 accent-brand-600" checked={f.completeTask} onChange={(e) => setF({ ...f, completeTask: e.target.checked })} />
          </label>
        )}
      </form>
    </Modal>
  )
}
