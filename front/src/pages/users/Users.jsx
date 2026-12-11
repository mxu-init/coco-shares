import { useEffect, useMemo, useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import {
  Alert,
  Box,
  Button,
  Chip,
  IconButton,
  LinearProgress,
  Link,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
  useMediaQuery,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import PersonAddOutlined from '@mui/icons-material/PersonAddOutlined'
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined'
import { getUsers } from '../../services/userService'
import { getFullName } from '../../userDetails'
import { NEW_USER_PATH, ROLE_LABELS, getUserPath } from './userConfig'

const SEARCH_DELAY_MS = 400
const ROWS_PER_PAGE_OPTIONS = [10, 25, 50]
const STATUS_OPTIONS = { active: 'Activos', inactive: 'Inactivos' }
const SELECT_SLOT_PROPS = { select: { displayEmpty: true }, inputLabel: { shrink: true } }
const PENDING_TAX_ID_LABEL = 'Pendiente'
const TABLE_COLUMNS_COUNT = 6
const FILTER_MIN_WIDTH = 180
const FILTERS_SX = { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 2, flex: { md: 'none' } }
const FILTER_SX = { minWidth: { md: FILTER_MIN_WIDTH } }
const EMPTY_USERS_MESSAGE = 'No se han encontrado usuarios.'
const PAGINATION_SX = { '& .MuiTablePagination-toolbar': { flexWrap: 'wrap', justifyContent: 'flex-end' } }

function UserLink({ user }) {
  return (
    <Link component={RouterLink} to={getUserPath(user.id)} underline="hover">
      {getFullName(user)}
    </Link>
  )
}

function UserStatusChip({ user }) {
  return <Chip size="small" label={user.is_active ? 'Activo' : 'Inactivo'} color={user.is_active ? 'success' : 'default'} />
}

function UserDetailButton({ user }) {
  return (
    <IconButton component={RouterLink} to={getUserPath(user.id)} aria-label={`Ver el detalle de ${getFullName(user)}`}>
      <VisibilityOutlined />
    </IconButton>
  )
}

function UsersTable({ users, isEmpty }) {
  return (
    <TableContainer>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Nombre</TableCell>
            <TableCell>Email</TableCell>
            <TableCell>NIF</TableCell>
            <TableCell>Rol</TableCell>
            <TableCell>Estado</TableCell>
            <TableCell align="right">Acciones</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {users.map((user) => (
            <TableRow key={user.id} hover>
              <TableCell>
                <UserLink user={user} />
              </TableCell>
              <TableCell>{user.email}</TableCell>
              <TableCell>{user.tax_id ?? PENDING_TAX_ID_LABEL}</TableCell>
              <TableCell>{ROLE_LABELS[user.role] ?? user.role}</TableCell>
              <TableCell>
                <UserStatusChip user={user} />
              </TableCell>
              <TableCell align="right">
                <UserDetailButton user={user} />
              </TableCell>
            </TableRow>
          ))}
          {isEmpty && (
            <TableRow>
              <TableCell colSpan={TABLE_COLUMNS_COUNT} align="center">
                {EMPTY_USERS_MESSAGE}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </TableContainer>
  )
}

function UsersMobileList({ users, isEmpty }) {
  if (isEmpty) return <Typography sx={{ p: 2, textAlign: 'center' }}>{EMPTY_USERS_MESSAGE}</Typography>

  return (
    <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
      {users.map((user) => (
        <Box
          component="li"
          key={user.id}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            py: 1.5,
            pl: 2,
            pr: 1,
            '& + &': { borderTop: 1, borderColor: 'divider' },
          }}
        >
          <Box sx={{ flex: 1, minWidth: 0, display: 'grid', gap: 0.5 }}>
            <UserLink user={user} />
            <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
              {user.email}
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              <Chip size="small" variant="outlined" label={ROLE_LABELS[user.role] ?? user.role} />
              <UserStatusChip user={user} />
            </Box>
          </Box>
          <UserDetailButton user={user} />
        </Box>
      ))}
    </Box>
  )
}

function UsersListView({ isMobile, ...listProps }) {
  if (isMobile) return <UsersMobileList {...listProps} />
  return <UsersTable {...listProps} />
}

function Users() {
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [role, setRole] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(ROWS_PER_PAGE_OPTIONS[0])
  const [result, setResult] = useState({ params: null, data: null, failed: false })
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('md'))

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim())
      setPage(0)
    }, SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [search])

  const params = useMemo(
    () => ({
      page: page + 1,
      size: rowsPerPage,
      ...(debouncedSearch && { search: debouncedSearch }),
      ...(role && { role }),
      ...(status && { is_active: status === 'active' }),
    }),
    [page, rowsPerPage, debouncedSearch, role, status],
  )

  useEffect(() => {
    let ignore = false
    getUsers(params)
      .then((data) => {
        if (!ignore) setResult({ params, data, failed: false })
      })
      .catch(() => {
        if (!ignore) setResult({ params, data: null, failed: true })
      })
    return () => {
      ignore = true
    }
  }, [params])

  const isLoading = result.params !== params
  const users = result.data?.items ?? []
  const total = result.data?.total ?? 0
  const isEmpty = !isLoading && !result.failed && users.length === 0

  const handleRoleChange = (event) => {
    setRole(event.target.value)
    setPage(0)
  }

  const handleStatusChange = (event) => {
    setStatus(event.target.value)
    setPage(0)
  }

  const handleRowsPerPageChange = (event) => {
    setRowsPerPage(Number(event.target.value))
    setPage(0)
  }

  return (
    <Box component="section">
      <Stack direction="row" sx={{ mb: 3, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
        <Typography variant="h3" component="h2">
          Usuarios
        </Typography>
        <Button component={RouterLink} to={NEW_USER_PATH} variant="contained" startIcon={<PersonAddOutlined />}>
          Nuevo usuario
        </Button>
      </Stack>

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mb: 3 }}>
        <TextField
          label="Buscar por nombre, apellidos o email"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          fullWidth
        />
        <Box sx={FILTERS_SX}>
          <TextField
            select
            label="Rol"
            value={role}
            onChange={handleRoleChange}
            slotProps={SELECT_SLOT_PROPS}
            sx={FILTER_SX}
          >
            <MenuItem value="">Todos</MenuItem>
            {Object.entries(ROLE_LABELS).map(([value, label]) => (
              <MenuItem key={value} value={value}>
                {label}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Estado"
            value={status}
            onChange={handleStatusChange}
            slotProps={SELECT_SLOT_PROPS}
            sx={FILTER_SX}
          >
            <MenuItem value="">Todos</MenuItem>
            {Object.entries(STATUS_OPTIONS).map(([value, label]) => (
              <MenuItem key={value} value={value}>
                {label}
              </MenuItem>
            ))}
          </TextField>
        </Box>
      </Stack>

      {result.failed && (
        <Alert severity="error" sx={{ mb: 2 }}>
          No se ha podido cargar el listado de usuarios. Inténtelo de nuevo más tarde.
        </Alert>
      )}

      <Paper variant="outlined">
        {isLoading ? <LinearProgress /> : <Box sx={{ height: 4 }} />}
        <UsersListView isMobile={isMobile} users={users} isEmpty={isEmpty} />
        <TablePagination
          component="div"
          count={total}
          page={page}
          rowsPerPage={rowsPerPage}
          rowsPerPageOptions={ROWS_PER_PAGE_OPTIONS}
          onPageChange={(_, newPage) => setPage(newPage)}
          onRowsPerPageChange={handleRowsPerPageChange}
          labelRowsPerPage="Filas por página"
          labelDisplayedRows={({ from, to, count }) => `${from}–${to} de ${count}`}
          sx={PAGINATION_SX}
        />
      </Paper>
    </Box>
  )
}

export default Users