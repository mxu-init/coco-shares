import { Box, Step, StepLabel, Stepper, Typography, useMediaQuery } from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { MEETING_FORM_STEPS } from './meetingSteps'

const STEP_BAR_HEIGHT = 4

const getStepBarColor = (stepIndex, activeStep) => {
  if (stepIndex === activeStep) return 'secondary.main'
  if (stepIndex < activeStep) return 'primary.main'
  return 'grey.50'
}

function CompactMeetingStepper({ activeStep, steps }) {
  return (
    <Box sx={{ display: 'grid', gap: 1 }}>
      <Box aria-hidden="true" sx={{ display: 'grid', gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))`, gap: 1 }}>
        {steps.map((label, stepIndex) => (
          <Box key={label} sx={{ height: STEP_BAR_HEIGHT, borderRadius: 1, bgcolor: getStepBarColor(stepIndex, activeStep) }} />
        ))}
      </Box>
      <Typography variant="body2" color="text.secondary">
        {`Paso ${activeStep + 1} de ${steps.length}: `}
        <Box component="span" sx={{ color: 'text.primary', fontWeight: 600 }}>
          {steps[activeStep]}
        </Box>
      </Typography>
    </Box>
  )
}

function MeetingStepper({ activeStep, steps = MEETING_FORM_STEPS }) {
  const theme = useTheme()
  const isCompact = useMediaQuery(theme.breakpoints.down('md'))

  if (isCompact) return <CompactMeetingStepper activeStep={activeStep} steps={steps} />

  return (
    <Stepper activeStep={activeStep}>
      {steps.map((label) => (
        <Step key={label}>
          <StepLabel>{label}</StepLabel>
        </Step>
      ))}
    </Stepper>
  )
}

export default MeetingStepper
