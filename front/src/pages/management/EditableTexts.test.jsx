import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchPageContents, updatePageContent } from '../../services/pageContentService'
import EditableTexts from './EditableTexts'

vi.mock('../../services/pageContentService', () => ({ fetchPageContents: vi.fn(), updatePageContent: vi.fn() }))

const TEXTS_PATH = '/management/texts'
const SAVE_BUTTON = { name: 'Guardar cambios' }
const CANCEL_BUTTON = { name: 'Cancelar' }

const pageContents = [
  { page_key: 'default_legal_terms', title: 'Marco legal', body: 'Texto del marco legal' },
  { page_key: 'no_active_meeting', title: 'Anuncio público sin junta convocada', body: 'Texto sin junta' },
  { page_key: 'default_announcement', title: 'Anuncio de convocatoria', body: 'Junta General {tipo}' },
  { page_key: 'shareholder_info', title: 'Información para los accionistas', body: 'Texto para accionistas' },
  { page_key: 'audit_firm', title: 'Firma auditora', body: 'AMS Asociados' },
]

const renderEditableTexts = (path = TEXTS_PATH) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <EditableTexts />
    </MemoryRouter>,
  )

const findField = (label) => screen.findByRole('textbox', { name: label })

const typeIn = (field, value) => fireEvent.change(field, { target: { value } })

describe('EditableTexts', () => {
  beforeEach(() => {
    fetchPageContents.mockResolvedValue(pageContents)
    updatePageContent.mockImplementation(async (pageKey, changes) => ({
      ...pageContents.find((text) => text.page_key === pageKey),
      ...changes,
    }))
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('shows each editable text in the order of the mockup', async () => {
    renderEditableTexts()

    await findField('Marco legal')
    const labels = screen.getAllByRole('textbox').map((field) => field.getAttribute('name'))
    expect(labels).toEqual(['no_active_meeting', 'default_legal_terms', 'shareholder_info', 'default_announcement'])
    expect(screen.getByText('Se muestra en Inicio, debajo de la tarjeta principal.')).toBeTruthy()
  })

  it('does not list the audit firm, which is edited from the audits page', async () => {
    renderEditableTexts()

    await findField('Marco legal')

    expect(screen.queryByRole('textbox', { name: 'Firma auditora' })).toBeNull()
  })

  it('only lets the user save or cancel once a text changes', async () => {
    renderEditableTexts()

    typeIn(await findField('Marco legal'), 'Marco legal nuevo')

    expect(screen.getByRole('button', SAVE_BUTTON).disabled).toBe(false)
    expect(screen.getByRole('button', CANCEL_BUTTON).disabled).toBe(false)
  })

  it('saves only the changed texts and confirms it', async () => {
    renderEditableTexts()
    expect(screen.queryByRole('button', SAVE_BUTTON)).toBeNull()

    const legalTermsField = await findField('Marco legal')
    expect(screen.getByRole('button', SAVE_BUTTON).disabled).toBe(true)
    typeIn(legalTermsField, '  Marco legal nuevo  ')
    fireEvent.click(screen.getByRole('button', SAVE_BUTTON))

    expect(await screen.findByText('Los cambios se han guardado')).toBeTruthy()
    expect(updatePageContent).toHaveBeenCalledTimes(1)
    expect(updatePageContent).toHaveBeenCalledWith('default_legal_terms', { body: 'Marco legal nuevo' })
    expect(legalTermsField.value).toBe('Marco legal nuevo')
    expect(screen.getByRole('button', SAVE_BUTTON).disabled).toBe(true)
  })

  it('does not save an empty text', async () => {
    renderEditableTexts()

    typeIn(await findField('Información para los accionistas'), '   ')
    fireEvent.click(screen.getByRole('button', SAVE_BUTTON))

    expect(await screen.findByText('Este texto no puede estar vacío.')).toBeTruthy()
    expect(updatePageContent).not.toHaveBeenCalled()
  })

  it('shows the error and keeps the texts that were saved', async () => {
    const errorMessage = 'No se han podido guardar los cambios. Inténtelo de nuevo más tarde.'
    updatePageContent.mockImplementation(async (pageKey, changes) => {
      if (pageKey === 'shareholder_info') throw new Error(errorMessage)
      return { ...pageContents.find((text) => text.page_key === pageKey), ...changes }
    })
    renderEditableTexts()

    typeIn(await findField('Marco legal'), 'Marco legal nuevo')
    typeIn(screen.getByRole('textbox', { name: 'Información para los accionistas' }), 'Texto nuevo')
    fireEvent.click(screen.getByRole('button', SAVE_BUTTON))

    expect((await screen.findByRole('alert')).textContent).toBe(errorMessage)
    fireEvent.click(screen.getByRole('button', CANCEL_BUTTON))
    expect(screen.getByRole('textbox', { name: 'Marco legal' }).value).toBe('Marco legal nuevo')
    expect(screen.getByRole('textbox', { name: 'Información para los accionistas' }).value).toBe(
      'Texto para accionistas',
    )
  })

  it('discards the changes when the user cancels', async () => {
    renderEditableTexts()

    const legalTermsField = await findField('Marco legal')
    typeIn(legalTermsField, 'Marco legal nuevo')
    fireEvent.click(screen.getByRole('button', CANCEL_BUTTON))

    expect(legalTermsField.value).toBe('Texto del marco legal')
    expect(updatePageContent).not.toHaveBeenCalled()
  })

  it('shows the error when the texts cannot be loaded', async () => {
    const errorMessage = 'No se han podido cargar los textos. Inténtelo de nuevo más tarde.'
    fetchPageContents.mockRejectedValue(new Error(errorMessage))
    renderEditableTexts()

    expect((await screen.findByRole('alert')).textContent).toBe(errorMessage)
  })

  it('focuses the text named in the link', async () => {
    renderEditableTexts(`${TEXTS_PATH}#shareholder_info`)

    const shareholderInfoField = await findField('Información para los accionistas')
    await waitFor(() => expect(document.activeElement).toBe(shareholderInfoField))
  })
})
