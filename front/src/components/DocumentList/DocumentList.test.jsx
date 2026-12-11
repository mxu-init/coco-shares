import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import DocumentList from './DocumentList'
import { downloadDocument } from '../../services/documentService'

vi.mock('../../services/documentService', () => ({ downloadDocument: vi.fn(), deleteDocument: vi.fn() }))

const AGENDA = { id: 1, title: 'Orden del día', uploaded_at: '2026-11-13T10:00:00Z' }
const MINUTES = { id: 2, title: 'Acta anterior', uploaded_at: '2026-11-14T10:00:00Z' }
const DOWNLOAD_ERROR = 'No se ha podido descargar el documento. Inténtelo de nuevo más tarde.'

const renderList = (documents = [AGENDA, MINUTES]) => render(<DocumentList documents={documents} />)

const getDownloadButton = (title) => screen.getByRole('button', { name: `Descargar ${title}` })

describe('DocumentList', () => {
  beforeEach(() => {
    downloadDocument.mockReset()
  })

  afterEach(cleanup)

  it('shows the title and the upload date of every document', () => {
    renderList()

    expect(screen.getByText('Orden del día')).toBeTruthy()
    expect(screen.getByText('PDF · subido el 13/11/2026')).toBeTruthy()
    expect(screen.getByText('Acta anterior')).toBeTruthy()
    expect(screen.getByText('PDF · subido el 14/11/2026')).toBeTruthy()
  })

  it('shows a download button for every document', () => {
    renderList()

    expect(getDownloadButton('Orden del día')).toBeTruthy()
    expect(getDownloadButton('Acta anterior')).toBeTruthy()
  })

  it('does not show delete buttons when documents cannot be deleted', () => {
    renderList()

    expect(screen.queryByRole('button', { name: /^Borrar/ })).toBeNull()
  })

  it('shows a delete button for every document when they can be deleted', () => {
    render(<DocumentList documents={[AGENDA, MINUTES]} onDocumentDeleted={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Borrar «Orden del día»' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Borrar «Acta anterior»' })).toBeTruthy()
  })

  it('shows an informative message when there are no documents', () => {
    renderList([])

    expect(screen.getByText('Todavía no hay documentos.')).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('downloads the document whose button is pressed', async () => {
    downloadDocument.mockResolvedValue()
    renderList()

    fireEvent.click(getDownloadButton('Acta anterior'))

    await waitFor(() => expect(downloadDocument).toHaveBeenCalledTimes(1))
    expect(downloadDocument).toHaveBeenCalledWith(MINUTES)
  })

  it('disables only the button of the document that is downloading', async () => {
    let finishDownload
    downloadDocument.mockReturnValue(
      new Promise((resolve) => {
        finishDownload = resolve
      }),
    )
    renderList()

    fireEvent.click(getDownloadButton('Orden del día'))

    await waitFor(() => expect(getDownloadButton('Orden del día').disabled).toBe(true))
    expect(screen.getByRole('progressbar')).toBeTruthy()
    expect(getDownloadButton('Acta anterior').disabled).toBe(false)

    finishDownload()

    await waitFor(() => expect(getDownloadButton('Orden del día').disabled).toBe(false))
    expect(screen.queryByRole('progressbar')).toBeNull()
  })

  it('shows the error and lets the download be tried again when it fails', async () => {
    downloadDocument.mockRejectedValue(new Error(DOWNLOAD_ERROR))
    renderList()

    fireEvent.click(getDownloadButton('Orden del día'))

    expect((await screen.findByRole('alert')).textContent).toBe(DOWNLOAD_ERROR)
    expect(getDownloadButton('Orden del día').disabled).toBe(false)
  })

  it('hides the previous error when the download is tried again', async () => {
    downloadDocument.mockRejectedValueOnce(new Error(DOWNLOAD_ERROR)).mockResolvedValueOnce()
    renderList()
    fireEvent.click(getDownloadButton('Orden del día'))
    await screen.findByRole('alert')

    fireEvent.click(getDownloadButton('Orden del día'))

    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
    expect(downloadDocument).toHaveBeenCalledTimes(2)
  })
})