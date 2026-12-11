import { Button } from '@mui/material'
import ArrowForward from '@mui/icons-material/ArrowForward'

function NextStepButton({ children = 'Siguiente', ...buttonProps }) {
  return (
    <Button variant="contained" endIcon={<ArrowForward />} {...buttonProps}>
      {children}
    </Button>
  )
}

export default NextStepButton
