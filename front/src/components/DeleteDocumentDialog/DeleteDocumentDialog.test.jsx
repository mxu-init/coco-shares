import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import DeleteDocumentDialog from './DeleteDocumentDialog'

const DOCUMENT = { id: 9, title: 'Orden del día' }

const renderDialog = () => {
  const onCancel = vi.fn()
  const onDelete = vi.fn()
  render(<DeleteDocumentDialog document={DOCUMENT} onCancel={onCancel} onDelete={onDelete} />)
  return { onCancel, onDelete }
}

describe('DeleteDocumentDialog', () => {
  afterEach(cleanup)

  it('asks for confirmation naming the document', () => {
    renderDialog()

    expect(screen.getByRole('dialog', { name: '¿Borrar «Orden del día»?' })).toBeTruthy()
    expect(screen.getByText(/Esta acción no se puede deshacer/)).toBeTruthy()
  })

  it('deletes the document when the deletion is confirmed', () => {
    const { onCancel, onDelete } = renderDialog()

    fireEvent.click(screen.getByRole('button', { name: 'Borrar' }))

    expect(onDelete).toHaveBeenCalledOnce()
    expect(onCancel).not.toHaveBeenCalled()
  })

  it('keeps the document when the deletion is cancelled', () => {
    const { onCancel, onDelete } = renderDialog()

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(onCancel).toHaveBeenCalledOnce()
    expect(onDelete).not.toHaveBeenCalled()
  })
})
