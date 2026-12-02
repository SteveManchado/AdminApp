import { useMemo, useState } from 'react'
import { Plus, Clock3, ListChecks, Paperclip, ClipboardList, Play, CheckCircle2, Sparkles, Trash2 } from 'lucide-react'
import { useApp } from '../../store/AppStore'
import ActivityForm from '../../components/ActivityForm'
import { ActivityRow, TaskCard } from '../../components/ActivityBits'
import { Button, Card, CardHeader, Empty, Modal, PageHeader, Progress, Stat, Tabs } from '../../components/ui'
import { useMyShift } from '../../components/ClockCard'
import { fmtDay, hm, isoDate } from '../../lib/format'

export default function WorkerActivities() {
  const { me, state, today, dispatch, toast } = useApp()
  const [range, setRange] = useState('hoy')
  const [form, setForm] = useState(null)
  const [detail, setDetail] = useState(null)
  const { workedMs } = useMyShift(me)

  const mine = useMemo(() => state.activities.filter((a) => a.empId === me.id).sort((a, b) => (a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1)), [state.activities, me.id])
  const weekStart = isoDate(new Date(Date.now() - 6 * 86400000))
  const list = range === 'hoy' ? mine.filter((a) => a.date === today) : range === 'semana' ? mine.filter((a) => a.date >= weekStart) : mine
  const groups = list.reduce((acc, a) => ((acc[a.date] ??= []).push(a), acc), {})

  const todayMins = mine.filter((a) => a.date === today).reduce((s, a) => s + a.minutes, 0)
  const workedToday = workedMs / 60000 || state.attendance.find((x) => x.empId === me.id && x.date === today)?.workedMins || 0
  const week = mine.filter((a) => a.date >= weekStart)
  const withEvidence = week.length ? Math.round((week.filter((a) => a.evidence?.length).length / week.length) * 100) : 0
  const tasks = state.tasks.filter((t) => t.empId === me.id).sort((a, b) => (a.status === 'completada') - (b.status === 'completada') || (a.due < b.due ? -1 : 1))
  const open = tasks.filter((t) => t.status !== 'completada')

  const byFunction = useMemo(() => {
    const m = {}
    week.forEach((a) => (m[a.function] = (m[a.function] || 0) + a.minutes))
    return m
  }, [week])

  return (
    <div className="space-y-5">
      <PageHeader title="Actividades" subtitle="Registra y sustenta tu trabajo diario, y gestiona las tareas asignadas." actions={<Button icon={Plus} onClick={() => setForm({})}>Registrar actividad</Button>} />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Card className="p-4 sm:p-5">
          <p className="text-xs font-semibold text-slate-500">Registrado hoy</p>
          <p className="tabular mt-2 text-xl font-extrabold text-ink sm:text-2xl">{hm(todayMins)}</p>
          <Progress value={workedToday ? (todayMins / workedToday) * 100 : 0} className="mt-3" />
          <p className="mt-1 text-[11px] text-slate-500">{workedToday >= 1 ? `de ${hm(workedToday)} trabajadas` : 'Compara con tu jornada al marcar turno'}</p>
        </Card>
        <Stat label="Actividades (7 días)" value={week.length} hint={hm(week.reduce((s, a) => s + a.minutes, 0)) + ' sustentadas'} icon={ListChecks} />
        <Stat label="Tareas abiertas" value={open.length} hint={`${tasks.length - open.length} completadas`} icon={ClipboardList} tone="amber" />
        <Stat label="Con comprobante" value={`${withEvidence}%`} hint="últimos 7 días" icon={Paperclip} tone="emerald" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <Card className="self-start">
          <div className="flex flex-col gap-3 px-4 pt-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <h3 className="text-sm font-bold text-ink">Mi registro</h3>
            <Tabs value={range} onChange={setRange} tabs={[{ value: 'hoy', label: 'Hoy' }, { value: 'semana', label: '7 días' }, { value: 'todas', label: 'Todo', count: mine.length }]} />
          </div>
          <div className="mt-2 pb-2">
            {list.length === 0 && (
              <Empty icon={Sparkles} title={range === 'hoy' ? 'Aún no registras actividades hoy' : 'Sin actividades'} text="Registra lo que vas haciendo para sustentar tu jornada." />
            )}
            {Object.entries(groups).map(([date, acts]) => (
              <div key={date}>
                <div className="flex items-center justify-between border-y border-slate-100 bg-slate-50/70 px-4 py-1.5 text-[11px] font-semibold text-slate-500 sm:px-5">
                  <span className="capitalize">{date === today ? 'Hoy' : fmtDay(date)}</span>
                  <span className="tabular">{hm(acts.reduce((s, a) => s + a.minutes, 0))}</span>
                </div>
                <div className="divide-y divide-slate-100">
                  {acts.map((a) => <ActivityRow key={a.id} a={a} onClick={() => setDetail(a)} />)}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Tareas asignadas" subtitle="Por tu líder o Talento Humano" icon={ClipboardList} />
            <div className="space-y-2.5 p-4 sm:p-5">
              {tasks.length === 0 && <Empty title="Sin tareas asignadas" />}
              {tasks.map((t) => (
                <TaskCard
                  key={t.id}
                  t={t}
                  today={today}
                  actions={
                    t.status !== 'completada' && (
                      <>
                        {t.status === 'pendiente' && (
                          <Button size="sm" variant="secondary" icon={Play} onClick={() => { dispatch({ type: 'task/status', id: t.id, status: 'en_progreso' }); toast('Tarea en progreso') }}>Iniciar</Button>
                        )}
                        <Button size="sm" variant="soft" icon={CheckCircle2} onClick={() => setForm({ task: t })}>Registrar y completar</Button>
                      </>
                    )
                  }
                />
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="Mis funciones" subtitle="Toca una para registrar rápido" icon={Clock3} />
            <div className="divide-y divide-slate-100 pb-2 pt-2">
              {me.functions.map((fn) => (
                <button key={fn} onClick={() => setForm({ presetFunction: fn })} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-50 sm:px-5">
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-700">{fn}</span>
                  <span className="tabular text-xs text-slate-400">{byFunction[fn] ? hm(byFunction[fn]) : '—'}</span>
                  <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand-50 text-brand-600"><Plus size={14} /></span>
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {form && <ActivityForm onClose={() => setForm(null)} task={form.task} presetFunction={form.presetFunction} />}

      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title="Detalle de actividad"
        subtitle={detail ? fmtDay(detail.date) : ''}
        footer={detail?.status === 'registrada' && (
          <Button variant="danger" icon={Trash2} onClick={() => { dispatch({ type: 'activity/delete', id: detail.id }); toast('Actividad eliminada'); setDetail(null) }}>Eliminar</Button>
        )}
      >
        {detail && <div className="-mx-5 -my-3"><ActivityRow a={detail} expanded /></div>}
      </Modal>
    </div>
  )
}
