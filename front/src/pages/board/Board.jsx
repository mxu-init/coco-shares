import Add from '@mui/icons-material/Add'
import { Alert, Box, Button, CircularProgress, Container, Typography } from '@mui/material'
import { useEffect, useState } from 'react'
import BoardMemberDialog from '../../components/BoardMemberDialog/BoardMemberDialog'
import BoardMemberList from '../../components/BoardMemberList/BoardMemberList'
import DeleteBoardMemberDialog from '../../components/DeleteBoardMemberDialog/DeleteBoardMemberDialog'
import PageHeader from '../../components/PageHeader/PageHeader'
import { fetchBoardMembers } from '../../services/boardMemberService'
import { MANAGEMENT_ROLES } from '../../userRoles'

const NEW_BOARD_MEMBER = { isNew: true }

function BoardContent({ result, canManage, onEdit, onDelete }) {
  if (result === null) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress aria-label="Cargando consejo de administración" />
      </Box>
    )
  }

  if (result.errorMessage) return <Alert severity="error">{result.errorMessage}</Alert>

  if (result.boardMembers.length === 0) {
    return (
      <Typography variant="body1" color="text.secondary">
        Todavía no hay consejeros registrados.
      </Typography>
    )
  }

  return (
    <BoardMemberList boardMembers={result.boardMembers} canManage={canManage} onEdit={onEdit} onDelete={onDelete} />
  )
}

function Board({ currentUser }) {
  const [result, setResult] = useState(null)
  const [reloadCount, setReloadCount] = useState(0)
  const [editedBoardMember, setEditedBoardMember] = useState(null)
  const [deletedBoardMember, setDeletedBoardMember] = useState(null)
  const canManage = MANAGEMENT_ROLES.includes(currentUser?.role)

  useEffect(() => {
    let isCurrentRequest = true

    fetchBoardMembers()
      .then((boardMembers) => {
        if (isCurrentRequest) setResult({ boardMembers, errorMessage: null })
      })
      .catch((error) => {
        if (isCurrentRequest) setResult({ boardMembers: [], errorMessage: error.message })
      })

    return () => {
      isCurrentRequest = false
    }
  }, [reloadCount])

  const reloadBoardMembers = () => {
    setEditedBoardMember(null)
    setDeletedBoardMember(null)
    setReloadCount((count) => count + 1)
  }

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 }, display: 'grid', gap: { xs: 3, md: 4 } }}>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        <PageHeader overline="Sociedad" title="Consejo de administración" />
        {canManage && (
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => setEditedBoardMember(NEW_BOARD_MEMBER)}
            sx={{ minHeight: 48 }}
          >
            Añadir consejero
          </Button>
        )}
      </Box>
      <BoardContent
        result={result}
        canManage={canManage}
        onEdit={setEditedBoardMember}
        onDelete={setDeletedBoardMember}
      />
      {canManage && editedBoardMember && (
        <BoardMemberDialog
          boardMember={editedBoardMember.isNew ? null : editedBoardMember}
          onSaved={reloadBoardMembers}
          onClose={() => setEditedBoardMember(null)}
        />
      )}
      {canManage && deletedBoardMember && (
        <DeleteBoardMemberDialog
          boardMember={deletedBoardMember}
          onDeleted={reloadBoardMembers}
          onClose={() => setDeletedBoardMember(null)}
        />
      )}
    </Container>
  )
}

export default Board
