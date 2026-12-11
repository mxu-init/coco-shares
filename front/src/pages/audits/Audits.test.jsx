import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { ThemeProvider } from '@mui/material/styles'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import theme from '../../theme'
import {
  createAuditReport,
  deleteAuditReport,
  downloadAuditReport,
  fetchAuditReports,
  updateAuditReport,
} from '../../services/auditReportService'
import { fetchAuditFirm, updatePageContent } from '../../services/pageContentService'
import {
  buildInvalidFiscalYearMessage,
  REQUIRED_AUDITOR_NAME_MESSAGE,
} from '../../components/AuditReportDialog/auditReportFormValidation'
import {
  FILE_TOO_LARGE_MESSAGE,
  MAX_FILE_SIZE_BYTES,
  REQUIRED_FILE_MESSAGE,
} from '../../components/DocumentUpload/documentUploadValidation'
import Audits from './Audits'

vi.mock('../../services/auditReportService', () => ({
  fetchAuditReports: vi.fn(),
  createAuditReport: vi.fn(),
  updateAuditReport: vi.fn(),
  deleteAuditReport: vi.fn(),
  downloadAuditReport: vi.fn(),
}))

vi.mock('../../services/pageContentService', () => ({
  fetchAuditFirm: vi.fn(),
  updatePageContent: vi.fn(),
}))

const report2024 = {
  id: 2,
  fiscal_year: 2024,
  auditor_name: 'Laura Méndez Ruiz',
  uploaded_at: '2025-05-02T10:00:00Z',
}
const report2023 = { id: 1, fiscal_year: 2023, auditor_name: 'Pedro Gil Sanz', uploaded_at: '2024-05-02T10:00:00Z' }
const AUDIT_FIRM_TEXT =
  'Actualmente **AMS Asociados** es la firma de auditoría de cuentas de CoHispania, cuyo nombramiento fue aprobado ' +
  'por el Consejo de Administración de la sociedad.'
const NEW_AUDIT_FIRM_TEXT = 'La auditoría de cuentas la realiza Laura Méndez Ruiz, auditora inscrita en el ROAC.'
const AUDIT_FIRM = { title: 'Firma auditora', body: AUDIT_FIRM_TEXT }
const EDIT_AUDIT_FIRM = { name: 'Editar «Firma auditora»' }
const CURRENT_YEAR = new Date().getFullYear()

const buildFile = (name, type, size = 1024) => {
  const file = new File(['%PDF-1.7'], name, { type })
  Object.defineProperty(file, 'size', { value: size })
  return file
}

const PDF_FILE = buildFile('informe-2025.pdf', 'application/pdf')

const renderAudits = (role) =>
  render(
    <ThemeProvider theme={theme}>
      <Audits currentUser={{ id: 9, role }} />
    </ThemeProvider>,
  )

const typeInField = (dialog, label, value) =>
  fireEvent.change(within(dialog).getByLabelText(label, { exact: false }), { target: { value } })

const selectFile = (dialog, file) =>
  fireEvent.change(within(dialog).getByLabelText('Archivo PDF'), { target: { files: [file] } })

const getListItems = async () => {
  const list = await screen.findByRole('list', { name: 'Informes de auditoría' })
  return within(list).getAllByRole('listitem')
}

describe('Audits', () => {
  beforeEach(() => {
    fetchAuditReports.mockResolvedValue([report2024, report2023])
    fetchAuditFirm.mockResolvedValue(AUDIT_FIRM)
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('shows a loading indicator while the reports are being fetched', () => {
    fetchAuditReports.mockReturnValue(new Promise(() => {}))
    renderAudits('user')

    expect(screen.getByRole('progressbar', { name: 'Cargando informes de auditoría' })).toBeTruthy()
  })

  it('shows the reports with their auditor to a shareholder, without management actions', async () => {
    renderAudits('user')

    const [firstItem, secondItem] = await getListItems()

    expect(within(firstItem).getByText('Informe de auditoría del ejercicio 2024')).toBeTruthy()
    expect(within(firstItem).getByText('Auditor: Laura Méndez Ruiz · PDF')).toBeTruthy()
    expect(within(secondItem).getByText('Informe de auditoría del ejercicio 2023')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Añadir informe' })).toBeNull()
    expect(screen.queryByRole('button', { name: /^Editar/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /^Eliminar/ })).toBeNull()
  })

  it('shows the text about the audit firm with the firm in bold', async () => {
    renderAudits('user')

    const firmName = await screen.findByText('AMS Asociados')

    expect(firmName.tagName).toBe('STRONG')
    expect(firmName.parentElement.textContent).toBe(AUDIT_FIRM_TEXT.replaceAll('**', ''))
  })

  it('hides the audit firm text when it is not available', async () => {
    fetchAuditFirm.mockResolvedValue(null)
    renderAudits('user')

    await getListItems()

    expect(screen.queryByText('AMS Asociados')).toBeNull()
  })

  it('downloads the report whose button is pressed', async () => {
    downloadAuditReport.mockResolvedValue()
    renderAudits('user')

    fireEvent.click(await screen.findByRole('button', { name: 'Descargar Informe de auditoría del ejercicio 2023' }))

    await waitFor(() => expect(downloadAuditReport).toHaveBeenCalledWith(report2023))
  })

  it('shows the error when a report cannot be downloaded', async () => {
    downloadAuditReport.mockRejectedValue(new Error('El informe ya no está disponible.'))
    renderAudits('user')

    fireEvent.click(await screen.findByRole('button', { name: 'Descargar Informe de auditoría del ejercicio 2024' }))

    expect((await screen.findByRole('alert')).textContent).toBe('El informe ya no está disponible.')
  })

  it('shows a message when there are no reports', async () => {
    fetchAuditReports.mockResolvedValue([])
    renderAudits('user')

    expect(await screen.findByText('Todavía no hay informes de auditoría.')).toBeTruthy()
  })

  it('shows the error message when the reports cannot be loaded', async () => {
    const errorMessage = 'No se han podido cargar los informes de auditoría. Inténtelo de nuevo más tarde.'
    fetchAuditReports.mockRejectedValue(new Error(errorMessage))
    renderAudits('user')

    expect(await screen.findByText(errorMessage)).toBeTruthy()
  })

  it.each(['admin', 'manager'])('lets the %s add, edit and delete reports and edit the firm', async (role) => {
    renderAudits(role)

    await getListItems()

    expect(screen.getByRole('button', { name: 'Añadir informe' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Editar Informe de auditoría del ejercicio 2024' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Eliminar Informe de auditoría del ejercicio 2023' })).toBeTruthy()
    expect(await screen.findByRole('button', EDIT_AUDIT_FIRM)).toBeTruthy()
  })

  it('does not let a shareholder edit the firm', async () => {
    renderAudits('user')

    await screen.findByText('AMS Asociados')

    expect(screen.queryByRole('button', EDIT_AUDIT_FIRM)).toBeNull()
  })

  it('asks for the fiscal year, the auditor and the PDF before adding a report', async () => {
    renderAudits('manager')
    fireEvent.click(await screen.findByRole('button', { name: 'Añadir informe' }))
    const dialog = screen.getByRole('dialog', { name: 'Añadir informe' })

    fireEvent.click(within(dialog).getByRole('button', { name: 'Añadir informe' }))

    expect(within(dialog).getByText('Introduzca el ejercicio')).toBeTruthy()
    expect(within(dialog).getByText(REQUIRED_AUDITOR_NAME_MESSAGE)).toBeTruthy()
    expect(within(dialog).getByText(REQUIRED_FILE_MESSAGE)).toBeTruthy()
    expect(createAuditReport).not.toHaveBeenCalled()
  })

  it('rejects a fiscal year later than the current year', async () => {
    renderAudits('manager')
    fireEvent.click(await screen.findByRole('button', { name: 'Añadir informe' }))
    const dialog = screen.getByRole('dialog', { name: 'Añadir informe' })

    typeInField(dialog, 'Ejercicio', String(CURRENT_YEAR + 1))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Añadir informe' }))

    expect(within(dialog).getByText(buildInvalidFiscalYearMessage(CURRENT_YEAR))).toBeTruthy()
  })

  it('rejects a PDF larger than 25 MB', async () => {
    renderAudits('manager')
    fireEvent.click(await screen.findByRole('button', { name: 'Añadir informe' }))
    const dialog = screen.getByRole('dialog', { name: 'Añadir informe' })

    typeInField(dialog, 'Ejercicio', '2025')
    typeInField(dialog, 'Auditor que firma el informe', 'Ana Ruiz Vega')
    selectFile(dialog, buildFile('grande.pdf', 'application/pdf', MAX_FILE_SIZE_BYTES + 1))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Añadir informe' }))

    expect(within(dialog).getByText(FILE_TOO_LARGE_MESSAGE)).toBeTruthy()
    expect(createAuditReport).not.toHaveBeenCalled()
  })

  it('adds a report and reloads the list', async () => {
    createAuditReport.mockResolvedValue({ id: 3, fiscal_year: 2025, auditor_name: 'Ana Ruiz Vega' })
    renderAudits('admin')
    fireEvent.click(await screen.findByRole('button', { name: 'Añadir informe' }))
    const dialog = screen.getByRole('dialog', { name: 'Añadir informe' })

    typeInField(dialog, 'Ejercicio', ' 2025 ')
    typeInField(dialog, 'Auditor que firma el informe', ' Ana Ruiz Vega ')
    selectFile(dialog, PDF_FILE)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Añadir informe' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(createAuditReport).toHaveBeenCalledWith(
      { fiscal_year: '2025', auditor_name: 'Ana Ruiz Vega', file: PDF_FILE },
      expect.any(Function),
    )
    await waitFor(() => expect(fetchAuditReports).toHaveBeenCalledTimes(2))
  })

  it('keeps the dialog open with the error of the server', async () => {
    createAuditReport.mockRejectedValue(new Error('El archivo debe ser un PDF'))
    renderAudits('admin')
    fireEvent.click(await screen.findByRole('button', { name: 'Añadir informe' }))
    const dialog = screen.getByRole('dialog', { name: 'Añadir informe' })

    typeInField(dialog, 'Ejercicio', '2025')
    typeInField(dialog, 'Auditor que firma el informe', 'Ana Ruiz Vega')
    selectFile(dialog, PDF_FILE)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Añadir informe' }))

    expect(await within(dialog).findByText('El archivo debe ser un PDF')).toBeTruthy()
    expect(within(dialog).getByText('informe-2025.pdf')).toBeTruthy()
  })

  it('sends only the changed fields when a report is edited', async () => {
    updateAuditReport.mockResolvedValue({ ...report2024, auditor_name: 'Marta León Gil' })
    renderAudits('manager')
    fireEvent.click(await screen.findByRole('button', { name: 'Editar Informe de auditoría del ejercicio 2024' }))
    const dialog = screen.getByRole('dialog', { name: 'Editar informe' })

    expect(within(dialog).getByLabelText('Ejercicio', { exact: false }).value).toBe('2024')
    expect(within(dialog).getByText('Si no selecciona otro archivo, se mantiene el PDF actual.')).toBeTruthy()

    typeInField(dialog, 'Auditor que firma el informe', 'Marta León Gil')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(updateAuditReport).toHaveBeenCalledWith(2, { auditor_name: 'Marta León Gil' }, expect.any(Function))
  })

  it('replaces the PDF of a report', async () => {
    updateAuditReport.mockResolvedValue(report2023)
    renderAudits('manager')
    fireEvent.click(await screen.findByRole('button', { name: 'Editar Informe de auditoría del ejercicio 2023' }))
    const dialog = screen.getByRole('dialog', { name: 'Editar informe' })

    selectFile(dialog, PDF_FILE)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }))

    await waitFor(() => expect(updateAuditReport).toHaveBeenCalledWith(1, { file: PDF_FILE }, expect.any(Function)))
  })

  it('closes the edit dialog without saving when nothing changed', async () => {
    renderAudits('manager')
    fireEvent.click(await screen.findByRole('button', { name: 'Editar Informe de auditoría del ejercicio 2024' }))
    const dialog = screen.getByRole('dialog', { name: 'Editar informe' })

    fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(updateAuditReport).not.toHaveBeenCalled()
  })

  it('deletes a report after confirmation', async () => {
    deleteAuditReport.mockResolvedValue()
    renderAudits('admin')
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar Informe de auditoría del ejercicio 2023' }))
    const dialog = screen.getByRole('dialog', { name: '¿Eliminar el informe del ejercicio 2023?' })

    fireEvent.click(within(dialog).getByRole('button', { name: 'Eliminar' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(deleteAuditReport).toHaveBeenCalledWith(1)
    await waitFor(() => expect(fetchAuditReports).toHaveBeenCalledTimes(2))
  })

  it('shows the error when a report cannot be deleted', async () => {
    deleteAuditReport.mockRejectedValue(new Error('Informe de auditoría no encontrado'))
    renderAudits('admin')
    fireEvent.click(await screen.findByRole('button', { name: 'Eliminar Informe de auditoría del ejercicio 2023' }))
    const dialog = screen.getByRole('dialog', { name: '¿Eliminar el informe del ejercicio 2023?' })

    fireEvent.click(within(dialog).getByRole('button', { name: 'Eliminar' }))

    expect(await within(dialog).findByText('Informe de auditoría no encontrado')).toBeTruthy()
  })

  it('lets the whole audit firm text be rewritten', async () => {
    updatePageContent.mockResolvedValue({ ...AUDIT_FIRM, page_key: 'audit_firm', body: NEW_AUDIT_FIRM_TEXT })
    renderAudits('manager')
    fireEvent.click(await screen.findByRole('button', EDIT_AUDIT_FIRM))
    const dialog = screen.getByRole('dialog', EDIT_AUDIT_FIRM)

    expect(within(dialog).getByLabelText('Texto', { exact: false }).value).toBe(AUDIT_FIRM_TEXT)

    typeInField(dialog, 'Texto', `  ${NEW_AUDIT_FIRM_TEXT} `)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText(NEW_AUDIT_FIRM_TEXT)).toBeTruthy()
    expect(updatePageContent).toHaveBeenCalledWith('audit_firm', { body: NEW_AUDIT_FIRM_TEXT })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('does not save an empty audit firm text', async () => {
    renderAudits('admin')
    fireEvent.click(await screen.findByRole('button', EDIT_AUDIT_FIRM))
    const dialog = screen.getByRole('dialog', EDIT_AUDIT_FIRM)

    typeInField(dialog, 'Texto', '   ')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }))

    expect(within(dialog).getByText('Introduzca el texto')).toBeTruthy()
    expect(updatePageContent).not.toHaveBeenCalled()
  })
})
