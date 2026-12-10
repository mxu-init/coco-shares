import { useEffect, useState } from 'react'
import { Alert, Box, Paper, Typography } from '@mui/material'
import { fetchShareholderInfo } from '../../services/pageContentService'
import { PAGE_KEYS } from '../../pageKeys'
import EditTextLink from '../EditTextLink/EditTextLink'

const READING_MAX_WIDTH = 720

function ShareholderInfo({ canEditText = false }) {
  const [result, setResult] = useState(null)

  useEffect(() => {
    let isCurrentRequest = true

    fetchShareholderInfo()
      .then((shareholderInfo) => {
        if (isCurrentRequest) setResult({ shareholderInfo, errorMessage: null })
      })
      .catch((error) => {
        if (isCurrentRequest) setResult({ shareholderInfo: null, errorMessage: error.message })
      })

    return () => {
      isCurrentRequest = false
    }
  }, [])

  if (result?.errorMessage) return <Alert severity="error">{result.errorMessage}</Alert>
  if (!result?.shareholderInfo) return null

  const { title, body } = result.shareholderInfo

  return (
    <Box component="section" sx={{ display: 'grid', gap: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Typography variant="h3" component="h2">
          {title}
        </Typography>
        {canEditText && <EditTextLink pageKey={PAGE_KEYS.SHAREHOLDER_INFO} textName={title} />}
      </Box>
      <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 1.5 }}>
        <Typography sx={{ whiteSpace: 'pre-line', maxWidth: READING_MAX_WIDTH }}>{body}</Typography>
      </Paper>
    </Box>
  )
}

export default ShareholderInfo
