import DeleteOutlined from '@mui/icons-material/DeleteOutlined'
import EditOutlined from '@mui/icons-material/EditOutlined'
import {
  Box,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
  useMediaQuery,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { formatBoardDate, formatDirectorType } from './boardMemberFormatters'

const headCellSx = {
  color: 'primary.main',
  fontWeight: 600,
  bgcolor: 'grey.50',
}

const dateCellSx = {
  textAlign: 'right',
  fontVariantNumeric: 'tabular-nums',
  whiteSpace: 'nowrap',
}

function BoardMemberActions({ boardMember, onEdit, onDelete }) {
  return (
    <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'flex-end' }}>
      <Tooltip title="Editar consejero">
        <IconButton aria-label={`Editar a ${boardMember.full_name}`} onClick={() => onEdit(boardMember)}>
          <EditOutlined fontSize="small" />
        </IconButton>
      </Tooltip>
      <Tooltip title="Eliminar consejero">
        <IconButton
          aria-label={`Eliminar a ${boardMember.full_name}`}
          color="error"
          onClick={() => onDelete(boardMember)}
        >
          <DeleteOutlined fontSize="small" />
        </IconButton>
      </Tooltip>
    </Box>
  )
}

function BoardMemberTable({ boardMembers, canManage, onEdit, onDelete }) {
  return (
    <TableContainer component={Paper} elevation={1}>
      <Table aria-label="Consejo de administración">
        <TableHead>
          <TableRow>
            <TableCell sx={headCellSx}>Consejero</TableCell>
            <TableCell sx={headCellSx}>Cargo</TableCell>
            <TableCell sx={headCellSx}>Tipo de consejero</TableCell>
            <TableCell sx={{ ...headCellSx, ...dateCellSx }}>Primer nombramiento</TableCell>
            <TableCell sx={{ ...headCellSx, ...dateCellSx }}>Última reelección</TableCell>
            {canManage && (
              <TableCell sx={{ ...headCellSx, textAlign: 'right' }}>Acciones</TableCell>
            )}
          </TableRow>
        </TableHead>
        <TableBody>
          {boardMembers.map((boardMember) => (
            <TableRow key={boardMember.id}>
              <TableCell sx={{ fontWeight: 600 }}>{boardMember.full_name}</TableCell>
              <TableCell>{boardMember.position}</TableCell>
              <TableCell sx={{ color: 'text.secondary' }}>{formatDirectorType(boardMember.director_type)}</TableCell>
              <TableCell sx={dateCellSx}>{formatBoardDate(boardMember.first_appointed_at)}</TableCell>
              <TableCell sx={dateCellSx}>{formatBoardDate(boardMember.last_reelected_at)}</TableCell>
              {canManage && (
                <TableCell sx={{ py: 0.5 }}>
                  <BoardMemberActions boardMember={boardMember} onEdit={onEdit} onDelete={onDelete} />
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}

function BoardMemberDate({ label, isoDate }) {
  return (
    <Box sx={{ display: 'grid', gap: 0.25 }}>
      <Typography variant="caption" component="dt" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="subtitle1" component="dd" sx={{ m: 0, fontVariantNumeric: 'tabular-nums' }}>
        {formatBoardDate(isoDate)}
      </Typography>
    </Box>
  )
}

function BoardMemberCard({ boardMember, canManage, onEdit, onDelete }) {
  const roleText = [boardMember.position, boardMember.director_type].filter(Boolean).join(' · ')

  return (
    <Paper component="article" elevation={1} sx={{ display: 'grid', gap: 1.5, p: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1 }}>
        <Box sx={{ display: 'grid', gap: 0.25 }}>
          <Typography variant="subtitle1" component="h3">
            {boardMember.full_name}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {roleText}
          </Typography>
        </Box>
        {canManage && <BoardMemberActions boardMember={boardMember} onEdit={onEdit} onDelete={onDelete} />}
      </Box>
      <Box component="dl" sx={{ m: 0, display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1 }}>
        <BoardMemberDate label="Primer nombramiento" isoDate={boardMember.first_appointed_at} />
        <BoardMemberDate label="Última reelección" isoDate={boardMember.last_reelected_at} />
      </Box>
    </Paper>
  )
}

function BoardMemberList({ boardMembers, canManage, onEdit, onDelete }) {
  const theme = useTheme()
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'))

  if (isDesktop) {
    return <BoardMemberTable boardMembers={boardMembers} canManage={canManage} onEdit={onEdit} onDelete={onDelete} />
  }

  return (
    <Box sx={{ display: 'grid', gap: 1.5 }}>
      {boardMembers.map((boardMember) => (
        <BoardMemberCard
          key={boardMember.id}
          boardMember={boardMember}
          canManage={canManage}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </Box>
  )
}

export default BoardMemberList
