import { Step, StepLabel, Stepper } from '@mui/material'
import { MEETING_FORM_STEPS } from './meetingSteps'


function MeetingStepper({ activeStep, steps = MEETING_FORM_STEPS }) {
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
