import { LinearProgress, Stack, Typography } from '@mui/material'

function UploadProgress({ percentage }) {
  return (
    <Stack spacing={0.5}>
      <LinearProgress variant="determinate" value={percentage} aria-label="Progreso de la subida" />
      <Typography variant="caption" color="text.secondary">
        Subiendo… {percentage} %
      </Typography>
    </Stack>
  )
}

export default UploadProgress
