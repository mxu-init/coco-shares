import { useEffect, useState } from 'react'
import { Alert, Box, CircularProgress, Container, Typography } from '@mui/material'
import PageHeader from '../../components/PageHeader/PageHeader'
import ShareholderList from '../../components/ShareholderList/ShareholderList'
import { calculateShareholderTotals } from '../../components/ShareholderList/shareholderTotals'
import ShareholderStats from '../../components/ShareholderStats/ShareholderStats'
import ShareholderVotingRights from '../../components/ShareholderVotingRights/ShareholderVotingRights'
import { fetchAllShareholders } from '../../services/shareholderService'

function ShareholdersContent({ shareholders, errorMessage, isLoading }) {
  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress aria-label="Cargando accionistas" />
      </Box>
    )
  }

  if (errorMessage) return <Alert severity="error">{errorMessage}</Alert>

  if (shareholders.length === 0) {
    return (
      <Typography variant="body1" color="text.secondary">
        Todavía no hay accionistas registrados.
      </Typography>
    )
  }

  const totals = calculateShareholderTotals(shareholders)

  return (
    <>
      <ShareholderStats totals={totals} />
      <Box component="section" sx={{ display: 'grid', gap: 2 }}>
        <Typography variant="h2">Composición del accionariado</Typography>
        <ShareholderList shareholders={shareholders} totals={totals} />
      </Box>
      <ShareholderVotingRights sharesCount={totals.sharesCount} />
    </>
  )
}

function Shareholders() {
  const [result, setResult] = useState(null)

  useEffect(() => {
    let isCurrentRequest = true

    fetchAllShareholders()
      .then((shareholders) => {
        if (isCurrentRequest) setResult({ shareholders, errorMessage: null })
      })
      .catch((error) => {
        if (isCurrentRequest) setResult({ shareholders: [], errorMessage: error.message })
      })

    return () => {
      isCurrentRequest = false
    }
  }, [])

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 }, display: 'grid', gap: { xs: 3, md: 4 } }}>
      <PageHeader overline="Sociedad" title="Accionariado" />
      <ShareholdersContent
        shareholders={result?.shareholders}
        errorMessage={result?.errorMessage}
        isLoading={result === null}
      />
    </Container>
  )
}

export default Shareholders
