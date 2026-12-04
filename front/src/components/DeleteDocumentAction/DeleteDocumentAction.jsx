import { useState } from 'react'
import { Alert, Button } from '@mui/material'
import DeleteOutlined from '@mui/icons-material/DeleteOutlined'
import DeleteDocumentDialog from '../DeleteDocumentDialog/DeleteDocumentDialog'
import { deleteDocument } from '../../services/documentService'

function DeleteDocumentAction({ document, onDeleted }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [errorMessage, setErrorMessage] = useState(null)

  const removeDocument = async () => {
    setIsDialogOpen(false)
    setErrorMessage(null)
    setIsDeleting(true)
    try {
      await deleteDocument(document.id)
      onDeleted(document.id)
    } catch (error) {
      setErrorMessage(error.message)
      setIsDeleting(false)
    }
  }

  return (
    <>
      <Button
        variant="outlined"
        color="error"
        startIcon={<DeleteOutlined />}
        disabled={isDeleting}
        aria-label={`Borrar «${document.title}»`}
        onClick={() => setIsDialogOpen(true)}
      >
        Borrar
      </Button>
      {errorMessage && (
        <Alert severity="error" sx={{ flexBasis: '100%' }}>
          {errorMessage}
        </Alert>
      )}
      {isDialogOpen && (
        <DeleteDocumentDialog document={document} onCancel={() => setIsDialogOpen(false)} onDelete={removeDocument} />
      )}
    </>
  )
}

export default DeleteDocumentAction
