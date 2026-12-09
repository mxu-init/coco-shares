import { useState } from 'react'
import { Alert, Button, IconButton } from '@mui/material'
import DeleteOutlined from '@mui/icons-material/DeleteOutlined'
import DeleteDocumentDialog from '../DeleteDocumentDialog/DeleteDocumentDialog'
import { deleteDocument } from '../../services/documentService'

const COMPACT_ACTION_SIZE = 48

function DeleteButton({ label, isCompact, isDisabled, onClick }) {
  if (isCompact) {
    return (
      <IconButton
        color="error"
        aria-label={label}
        disabled={isDisabled}
        onClick={onClick}
        sx={{ width: COMPACT_ACTION_SIZE, height: COMPACT_ACTION_SIZE }}
      >
        <DeleteOutlined />
      </IconButton>
    )
  }

  return (
    <Button
      variant="outlined"
      color="error"
      startIcon={<DeleteOutlined />}
      disabled={isDisabled}
      aria-label={label}
      onClick={onClick}
    >
      Borrar
    </Button>
  )
}

function DeleteDocumentAction({ document, onDeleted, isCompact = false }) {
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
      <DeleteButton
        label={`Borrar «${document.title}»`}
        isCompact={isCompact}
        isDisabled={isDeleting}
        onClick={() => setIsDialogOpen(true)}
      />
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
