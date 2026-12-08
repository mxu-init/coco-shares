import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import DeleteDocumentAction from './DeleteDocumentAction'
import { deleteDocument } from '../../services/documentService'

vi.mock('../../services/documentService', () => ({ deleteDocument: vi.fn() }))

const DOCUMENT = { id: 9, title: 'Orden del día' }
const DELETE_ERROR = 'No se ha podido borrar el documento. Inténtelo de nuevo más tarde.'

const renderAction = () => {
  const onDeleted = vi.fn()
  render(<DeleteDocumentAction document={DOCUMENT} onDeleted={onDeleted} />)
  return onDeleted
}

const openDialog = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Borrar «Orden del día»' }))
  return screen.getByRole('dialog')
}

describe('DeleteDocumentAction', () => {
  beforeEach(() => vi.clearAllMocks())
  afterEach(cleanup)

  it('asks for confirmation before deleting', () => {
    renderAction()

    openDialog()

    expect(screen.getByRole('dialog', { name: '¿Borrar «Orden del día»?' })).toBeTruthy()
    expect(deleteDocument).not.toHaveBeenCalled()
  })

  it('deletes the document once the deletion is confirmed', async () => {
    deleteDocument.mockResolvedValue(undefined)
    const onDeleted = renderAction()

    fireEvent.click(within(openDialog()).getByRole('button', { name: 'Borrar' }))

    await vi.waitFor(() => expect(onDeleted).toHaveBeenCalledWith(DOCUMENT.id))
    expect(deleteDocument).toHaveBeenCalledWith(DOCUMENT.id)
  })

  it('keeps the document when the deletion is cancelled', () => {
    const onDeleted = renderAction()

    fireEvent.click(within(openDialog()).getByRole('button', { name: 'Cancelar' }))

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(deleteDocument).not.toHaveBeenCalled()
    expect(onDeleted).not.toHaveBeenCalled()
  })

  it('shows the error and keeps the document when the deletion fails', async () => {
    deleteDocument.mockRejectedValue(new Error(DELETE_ERROR))
    const onDeleted = renderAction()

    fireEvent.click(within(openDialog()).getByRole('button', { name: 'Borrar' }))

    expect(await screen.findByText(DELETE_ERROR)).toBeTruthy()
    expect(onDeleted).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Borrar «Orden del día»' }).disabled).toBe(false)
  })
})
