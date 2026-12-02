import { jsPDF } from 'jspdf'
import { CLIENT_COMPANY, SHIFTS } from '../data/config'
import { money, fmtDate } from './format'
import { monthLabel } from './payroll'

const BRAND = [79, 70, 229]
const INK = [15, 23, 42]
const MUTED = [100, 116, 139]

function header(doc, title, subtitle) {
  const w = doc.internal.pageSize.getWidth()
  doc.setFillColor(30, 27, 75)
  doc.rect(0, 0, w, 32, 'F')
  // marca kairo
  doc.setFillColor(...BRAND)
  doc.roundedRect(14, 9, 14, 14, 3, 3, 'F')
  doc.setDrawColor(255, 255, 255)
  doc.setLineWidth(1.2)
  doc.line(18.5, 12.5, 18.5, 19.5)
  doc.line(18.5, 16.5, 23, 12.5)
  doc.line(20, 15.2, 23.5, 19.5)
  doc.setFillColor(251, 146, 60)
  doc.circle(25.8, 11.6, 1, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(13)
  doc.text(CLIENT_COMPANY.name, 32, 15)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(199, 210, 254)
  doc.text(`NIT ${CLIENT_COMPANY.nit} · ${CLIENT_COMPANY.address} · ${CLIENT_COMPANY.city}`, 32, 21)
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(10)
  doc.text(title, w - 14, 15, { align: 'right' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(199, 210, 254)
  doc.text(subtitle, w - 14, 21, { align: 'right' })
}

function footer(doc, code) {
  const w = doc.internal.pageSize.getWidth()
  const h = doc.internal.pageSize.getHeight()
  doc.setDrawColor(226, 232, 240)
  doc.line(14, h - 18, w - 14, h - 18)
  doc.setFontSize(7.5)
  doc.setTextColor(...MUTED)
  doc.text(`Documento generado por Kairo · Código de verificación ${code} · ${new Date().toLocaleString('es-CO')}`, 14, h - 12)
  doc.text('DOCUMENTO DE DEMOSTRACIÓN — SIN VALIDEZ LEGAL', 14, h - 8)
}

const code = () => Math.random().toString(36).slice(2, 10).toUpperCase()

export function payslipPDF(slip) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const w = doc.internal.pageSize.getWidth()
  const e = slip.emp
  header(doc, 'DESPRENDIBLE DE PAGO', `Periodo: ${monthLabel(slip.period, 'long')}`)

  // Datos del empleado
  let y = 44
  doc.setFillColor(248, 250, 252)
  doc.roundedRect(14, y - 6, w - 28, 30, 3, 3, 'F')
  const info = [
    ['Empleado', e.name], ['Documento', `C.C. ${e.document}`], ['Cargo', e.position],
    ['Área', e.area], ['Salario básico', money(e.salary)], ['Turno', SHIFTS[e.shift].name],
    ['EPS / AFP', `${e.eps} / ${e.afp}`], ['Cuenta', `${e.bank} ${e.account}`], ['Ingreso', fmtDate(e.hireDate)],
  ]
  info.forEach(([k, v], i) => {
    const col = i % 3
    const row = Math.floor(i / 3)
    const x = 19 + col * ((w - 38) / 3)
    const yy = y + row * 8.5
    doc.setFontSize(7)
    doc.setTextColor(...MUTED)
    doc.text(k.toUpperCase(), x, yy - 1)
    doc.setFontSize(9)
    doc.setTextColor(...INK)
    doc.setFont('helvetica', 'bold')
    doc.text(String(v), x, yy + 3)
    doc.setFont('helvetica', 'normal')
  })

  // Tablas
  y = 86
  const table = (title, rows, x, width, color) => {
    doc.setFillColor(...color)
    doc.roundedRect(x, y, width, 8, 2, 2, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.5)
    doc.text(title, x + 3, y + 5.4)
    doc.text('Valor', x + width - 3, y + 5.4, { align: 'right' })
    doc.setFont('helvetica', 'normal')
    let yy = y + 14
    rows.forEach((r, i) => {
      if (i % 2 === 0) {
        doc.setFillColor(248, 250, 252)
        doc.rect(x, yy - 4.5, width, 7, 'F')
      }
      doc.setTextColor(...INK)
      doc.setFontSize(8.5)
      doc.text(r.concept, x + 3, yy)
      doc.setTextColor(...MUTED)
      doc.setFontSize(7.5)
      if (r.qty) doc.text(r.qty, x + width * 0.62, yy, { align: 'right' })
      doc.setTextColor(...INK)
      doc.setFontSize(8.5)
      doc.text(money(r.value), x + width - 3, yy, { align: 'right' })
      yy += 7
    })
    return yy
  }
  const half = (w - 34) / 2
  const y1 = table('DEVENGADOS', slip.earnings, 14, half, [16, 185, 129])
  const y2 = table('DEDUCCIONES', slip.deductions, 20 + half, half, [244, 63, 94])
  y = Math.max(y1, y2) + 4

  doc.setDrawColor(226, 232, 240)
  doc.line(14, y, w - 14, y)
  y += 7
  doc.setFontSize(9)
  doc.setTextColor(...MUTED)
  doc.text('Total devengado', 17, y)
  doc.text('Total deducciones', 23 + half, y)
  doc.setTextColor(...INK)
  doc.setFont('helvetica', 'bold')
  doc.text(money(slip.totalEarnings), 14 + half - 3, y, { align: 'right' })
  doc.text(money(slip.totalDeductions), w - 17, y, { align: 'right' })

  y += 10
  doc.setFillColor(...BRAND)
  doc.roundedRect(14, y, w - 28, 16, 3, 3, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(10)
  doc.text('NETO A PAGAR', 20, y + 10)
  doc.setFontSize(15)
  doc.text(money(slip.net), w - 20, y + 10.5, { align: 'right' })
  doc.setFont('helvetica', 'normal')

  y += 28
  doc.setFontSize(7.5)
  doc.setTextColor(...MUTED)
  doc.text(`Ingreso base de cotización: ${money(slip.ibc)}. Pago realizado mediante transferencia a la cuenta registrada.`, 14, y)

  footer(doc, code())
  doc.save(`Desprendible_${e.name.split(' ')[0]}_${slip.period}.pdf`)
}

export function certificatePDF(emp, addressedTo = 'A QUIEN INTERESE', withSalary = true) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const w = doc.internal.pageSize.getWidth()
  header(doc, 'CERTIFICADO LABORAL', fmtDate(new Date(), { day: 'numeric', month: 'long', year: 'numeric' }))
  let y = 58
  doc.setTextColor(...INK)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.text(`${CLIENT_COMPANY.name.toUpperCase()}`, w / 2, y, { align: 'center' })
  doc.setFontSize(10)
  doc.text('CERTIFICA QUE:', w / 2, y + 8, { align: 'center' })
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10.5)
  y += 24
  const body = `${emp.name.toUpperCase()}, identificado(a) con cédula de ciudadanía No. ${emp.document}, labora en esta compañía desde el ${fmtDate(emp.hireDate, { day: 'numeric', month: 'long', year: 'numeric' })}, mediante contrato a término ${emp.contract.toLowerCase()}, desempeñando actualmente el cargo de ${emp.position.toUpperCase()} en el área de ${emp.area}${withSalary ? `, devengando un salario básico mensual de ${money(emp.salary)}` : ''}.`
  const lines = doc.splitTextToSize(body, w - 40)
  doc.text(lines, 20, y, { lineHeightFactor: 1.7 })
  y += lines.length * 7 + 8
  const p2 = doc.splitTextToSize(`La presente certificación se expide a solicitud del interesado(a), con destino a: ${addressedTo}, en la ciudad de ${CLIENT_COMPANY.city}.`, w - 40)
  doc.text(p2, 20, y, { lineHeightFactor: 1.7 })
  y += p2.length * 7 + 30
  doc.setDrawColor(...INK)
  doc.line(20, y, 90, y)
  doc.setFont('helvetica', 'bold')
  doc.text(CLIENT_COMPANY.hrManager, 20, y + 6)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(...MUTED)
  doc.text(CLIENT_COMPANY.hrTitle, 20, y + 11)
  doc.text(`Tel. ${CLIENT_COMPANY.phone}`, 20, y + 16)
  footer(doc, code())
  doc.save(`Certificado_laboral_${emp.name.split(' ')[0]}.pdf`)
}
