import {
  Box,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableFooter,
  TableHead,
  TableRow,
} from '@mui/material'
import ShareholderShareBar from '../ShareholderShareBar/ShareholderShareBar'
import {
  formatShareCapital,
  formatSharesCount,
  formatSharesPercentage,
} from '../ShareholderList/shareholderFormatters'
import { getFullName } from '../../userDetails'

const headCellSx = {
  color: 'primary.main',
  fontWeight: 600,
  bgcolor: 'grey.50',
}

const totalCellSx = {
  color: 'primary.main',
  fontSize: '0.875rem',
  fontWeight: 600,
}

const numericCellSx = {
  textAlign: 'right',
  fontVariantNumeric: 'tabular-nums',
  whiteSpace: 'nowrap',
}

function SharesPercentageCell({ percentage }) {
  return (
    <TableCell sx={numericCellSx}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 1.5 }}>
        <ShareholderShareBar percentage={percentage} sx={{ width: 80, flex: 'none' }} />
        {formatSharesPercentage(percentage)}
      </Box>
    </TableCell>
  )
}

function ShareholderTable({ shareholders, totals }) {
  return (
    <TableContainer component={Paper} elevation={1}>
      <Table aria-label="Composición del accionariado">
        <TableHead>
          <TableRow>
            <TableCell sx={headCellSx}>Accionista</TableCell>
            <TableCell sx={headCellSx}>Representante</TableCell>
            <TableCell sx={{ ...headCellSx, ...numericCellSx }}>Nº de acciones</TableCell>
            <TableCell sx={{ ...headCellSx, ...numericCellSx }}>% de acciones</TableCell>
            <TableCell sx={{ ...headCellSx, ...numericCellSx }}>Capital social</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {shareholders.map((shareholder) => (
            <TableRow key={shareholder.id}>
              <TableCell sx={{ fontWeight: 600 }}>{getFullName(shareholder)}</TableCell>
              <TableCell sx={{ color: 'text.secondary' }}>{shareholder.representative_name ?? '—'}</TableCell>
              <TableCell sx={numericCellSx}>{formatSharesCount(shareholder.shares_count)}</TableCell>
              <SharesPercentageCell percentage={shareholder.shares_percentage} />
              <TableCell sx={numericCellSx}>{formatShareCapital(shareholder.share_capital)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow sx={{ bgcolor: 'primary.light' }}>
            <TableCell sx={totalCellSx}>Total</TableCell>
            <TableCell sx={totalCellSx} />
            <TableCell sx={{ ...totalCellSx, ...numericCellSx }}>{formatSharesCount(totals.sharesCount)}</TableCell>
            <TableCell sx={{ ...totalCellSx, ...numericCellSx }}>
              {formatSharesPercentage(totals.sharesPercentage)}
            </TableCell>
            <TableCell sx={{ ...totalCellSx, ...numericCellSx }}>{formatShareCapital(totals.shareCapital)}</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </TableContainer>
  )
}

export default ShareholderTable
