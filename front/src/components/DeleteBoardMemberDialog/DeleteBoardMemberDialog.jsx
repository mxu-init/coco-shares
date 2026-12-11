import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material'
import { useState } from 'react'
import { deleteBoardMember } from '../../services/boardMemberService'

const DIALOG_TITLE_ID = 'delete-board-member-title'

function DeleteBoardMemberDialog({ boardMember, onDeleted, onClose }) {
  const [deleteError, setDeleteError] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async () => {
    setIsDeleting(true)
    setDeleteError('')
    try {
      await deleteBoardMember(boardMember.id)
      onDeleted()
    } catch (error) {
      setDeleteError(error.message)
      setIsDeleting(false)
    }
  }

  return (
    <Dialog open onClose={onClose} aria-labelledby={DIALOG_TITLE_ID}>
      <DialogTitle id={DIALOG_TITLE_ID}>¿Eliminar a {boardMember.full_name}?</DialogTitle>
      <DialogContent sx={{ display: 'grid', gap: 2 }}>
        <DialogContentText>
          Dejará de aparecer en el consejo de administración. Esta acción no se puede deshacer.
        </DialogContentText>
        {deleteError && <Alert severity="error">{deleteError}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={isDeleting}>
          Cancelar
        </Button>
        <Button color="error" variant="contained" onClick={handleDelete} disabled={isDeleting}>
          {isDeleting ? 'Eliminando…' : 'Eliminar'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default DeleteBoardMemberDialog
