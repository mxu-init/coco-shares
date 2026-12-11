import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import MeetingForm from './MeetingForm'
import { EMPTY_MEETING_FORM } from './meetingFormData'
import { buildMeetingTitle, fillAnnouncement } from './meetingAnnouncement'
import {
  INVALID_ONLINE_URL_MESSAGE,
  PAST_CALL_MESSAGE,
  REQUIRED_DATE_MESSAGE,
  REQUIRED_ANNOUNCEMENT_MESSAGE,
  REQUIRED_LEGAL_TERMS_MESSAGE,
  REQUIRED_PLACE_MESSAGE,
  REQUIRED_TIME_MESSAGE,
  REQUIRED_TITLE_MESSAGE,
  SECOND_CALL_BEFORE_FIRST_MESSAGE,
} from './meetingFormValidation'

const FIRST_CALL_LEGEND = '1.ª convocatoria'
const SECOND_CALL_LEGEND = '2.ª convocatoria (opcional)'
const NEXT_YEAR = new Date().getFullYear() + 1
const FUTURE_DATE = `${NEXT_YEAR}-06-15`
const PAST_DATE = '2002-06-15'
const FIRST_CALL_TIME = '18:00'
const SECOND_CALL_TIME = '17:00'
const LOCATION = 'Calle Mayor 1, Madrid'
const ANNOUNCEMENT_TEMPLATE = 'Junta General {tipo}, que se celebrará {convocatorias}.'

const VALID_FIRST_CALL = { Fecha: FUTURE_DATE, Hora: FIRST_CALL_TIME, Lugar: LOCATION }

const renderForm = () => {
  const onSubmit = vi.fn().mockResolvedValue()
  render(<MeetingForm initialForm={EMPTY_MEETING_FORM} announcementTemplate={ANNOUNCEMENT_TEMPLATE} onSubmit={onSubmit} />)
  return onSubmit
}

const SAVED_FORM = {
  first_call: { date: PAST_DATE, time: FIRST_CALL_TIME, location: LOCATION, online_url: '' },
  second_call: { date: FUTURE_DATE, time: FIRST_CALL_TIME, location: LOCATION, online_url: '' },
  type: 'ordinary',
  title: 'Junta guardada',
  announcement: 'Anuncio guardado',
  legal_terms: 'Marco legal guardado',
}

const renderEditForm = (props = {}) => {
  const onSubmit = vi.fn().mockResolvedValue()
  render(<MeetingForm initialForm={SAVED_FORM} isEditing onSubmit={onSubmit} {...props} />)
  return onSubmit
}

const getCallGroup = (legend) => within(screen.getByRole('group', { name: legend }))

const fillCall = (legend, values) =>
  Object.entries(values).forEach(([label, value]) =>
    fireEvent.change(getCallGroup(legend).getByLabelText(label), { target: { value } }),
  )

const clickButton = (name) => fireEvent.click(screen.getByRole('button', { name }))

const goToDataStep = () => {
  fillCall(FIRST_CALL_LEGEND, VALID_FIRST_CALL)
  clickButton('Siguiente')
}

describe('MeetingForm', () => {
  afterEach(cleanup)

  describe('calls step', () => {
    it('requires the first call', () => {
      renderForm()
      clickButton('Siguiente')

      expect(screen.getByText(REQUIRED_DATE_MESSAGE)).toBeTruthy()
      expect(screen.getByText(REQUIRED_TIME_MESSAGE)).toBeTruthy()
      expect(screen.getByText(REQUIRED_PLACE_MESSAGE)).toBeTruthy()
      expect(screen.queryByLabelText('Título de la junta')).toBeNull()
    })

    it('rejects a call in the past', () => {
      renderForm()
      fillCall(FIRST_CALL_LEGEND, { ...VALID_FIRST_CALL, Fecha: PAST_DATE })
      clickButton('Siguiente')

      expect(screen.getByText(PAST_CALL_MESSAGE)).toBeTruthy()
    })

    it('rejects a second call before the first one', () => {
      renderForm()
      fillCall(FIRST_CALL_LEGEND, VALID_FIRST_CALL)
      fillCall(SECOND_CALL_LEGEND, { ...VALID_FIRST_CALL, Hora: SECOND_CALL_TIME })
      clickButton('Siguiente')

      expect(screen.getByText(SECOND_CALL_BEFORE_FIRST_MESSAGE)).toBeTruthy()
    })

    it('rejects an online link that does not use https', () => {
      renderForm()
      fillCall(FIRST_CALL_LEGEND, { ...VALID_FIRST_CALL, 'Enlace telemático (opcional)': 'http://reunion.example' })
      clickButton('Siguiente')

      expect(screen.getByText(INVALID_ONLINE_URL_MESSAGE)).toBeTruthy()
    })
  })

  describe('data step', () => {
    it('prefills the title and the announcement from the calls', () => {
      renderForm()
      goToDataStep()

      expect(screen.getByLabelText('Título de la junta').value).toBe(`Junta General Ordinaria ${NEXT_YEAR}`)
      expect(screen.getByLabelText('Información de la junta').value).toContain('Junta General Ordinaria')
      expect(screen.getByLabelText('Información de la junta').value).toContain(`en ${LOCATION}`)
    })

    it('regenerates the title when the type changes', () => {
      renderForm()
      goToDataStep()
      fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Tipo de junta' }))
      fireEvent.click(screen.getByRole('option', { name: 'Extraordinaria' }))

      expect(screen.getByLabelText('Título de la junta').value).toBe(`Junta General Extraordinaria ${NEXT_YEAR}`)
    })

    it('requires the title', () => {
      const onSubmit = renderForm()
      goToDataStep()
      fireEvent.change(screen.getByLabelText('Título de la junta'), { target: { value: ' ' } })
      clickButton('Guardar borrador y continuar')

      expect(screen.getByText(REQUIRED_TITLE_MESSAGE)).toBeTruthy()
      expect(onSubmit).not.toHaveBeenCalled()
    })

    it('sends the first call with the Madrid offset and no second call when it is empty', async () => {
      const onSubmit = renderForm()
      goToDataStep()
      clickButton('Guardar borrador y continuar')

      await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
      expect(onSubmit.mock.calls[0][0]).toMatchObject({
        type: 'ordinary',
        title: `Junta General Ordinaria ${NEXT_YEAR}`,
        first_call: { starts_at: `${FUTURE_DATE}T${FIRST_CALL_TIME}:00+02:00`, location: LOCATION, online_url: null },
        second_call: null,
      })
    })
  })

  describe('edit mode', () => {
    it('keeps the saved texts and does not validate the calls that have not changed', () => {
      renderEditForm()
      clickButton('Siguiente')

      expect(screen.getByLabelText('Título de la junta').value).toBe('Junta guardada')
      expect(screen.getByLabelText('Información de la junta').value).toBe('Anuncio guardado')
    })

    it('validates a call that has changed', () => {
      renderEditForm()
      fillCall(SECOND_CALL_LEGEND, { Fecha: PAST_DATE, Hora: SECOND_CALL_TIME })
      clickButton('Siguiente')

      expect(screen.getByText(PAST_CALL_MESSAGE)).toBeTruthy()
    })

    it('requires the announcement', () => {
      const onSubmit = renderEditForm()
      clickButton('Siguiente')
      fireEvent.change(screen.getByLabelText('Información de la junta'), { target: { value: ' ' } })
      clickButton('Guardar cambios')

      expect(screen.getByText(REQUIRED_ANNOUNCEMENT_MESSAGE)).toBeTruthy()
      expect(onSubmit).not.toHaveBeenCalled()
    })

    it('requires the legal terms', () => {
      const onSubmit = renderEditForm()
      clickButton('Siguiente')
      fireEvent.change(screen.getByLabelText('Marco legal'), { target: { value: ' ' } })
      clickButton('Guardar cambios')

      expect(screen.getByText(REQUIRED_LEGAL_TERMS_MESSAGE)).toBeTruthy()
      expect(onSubmit).not.toHaveBeenCalled()
    })

    it('sends the edited legal terms', async () => {
      const onSubmit = renderEditForm()
      clickButton('Siguiente')
      fireEvent.change(screen.getByLabelText('Marco legal'), { target: { value: 'Marco legal corregido' } })
      clickButton('Guardar cambios')

      await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
      expect(onSubmit.mock.calls[0][0].legal_terms).toBe('Marco legal corregido')
    })

    it('sends only the calls that have changed', async () => {
      const onSubmit = renderEditForm()
      fillCall(SECOND_CALL_LEGEND, { Fecha: '', Hora: '', Lugar: '' })
      clickButton('Siguiente')
      clickButton('Mantener el texto')
      fireEvent.change(screen.getByLabelText('Título de la junta'), { target: { value: 'Junta corregida' } })
      clickButton('Guardar cambios')

      await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
      expect(onSubmit.mock.calls[0][0]).toEqual({
        type: 'ordinary',
        title: 'Junta corregida',
        announcement: 'Anuncio guardado',
        legal_terms: 'Marco legal guardado',
        second_call: null,
      })
    })

    it('locks the type when requested', () => {
      renderEditForm({ isTypeLocked: true })
      clickButton('Siguiente')

      expect(screen.getByRole('combobox', { name: 'Tipo de junta' }).getAttribute('aria-disabled')).toBe('true')
    })

    describe('when the calls change', () => {
      const MANUAL_NOTE = 'Nota escrita a mano.'
      const generatedForm = {
        ...SAVED_FORM,
        title: buildMeetingTitle(SAVED_FORM),
        announcement: `${MANUAL_NOTE} ${fillAnnouncement(ANNOUNCEMENT_TEMPLATE, SAVED_FORM)}`,
      }
      const changeSecondCallTime = () => {
        fillCall(SECOND_CALL_LEGEND, { Hora: SECOND_CALL_TIME })
        clickButton('Siguiente')
      }

      it('updates only the calls in the announcement and keeps the rest of the text', () => {
        renderEditForm({ initialForm: generatedForm, announcementTemplate: ANNOUNCEMENT_TEMPLATE })
        changeSecondCallTime()

        const announcement = screen.getByLabelText('Información de la junta').value
        expect(announcement.startsWith(MANUAL_NOTE)).toBe(true)
        expect(announcement).toContain(`a las ${SECOND_CALL_TIME} h`)
        expect(screen.getByText(/Se han actualizado las fechas, las horas y el lugar en el anuncio/)).toBeTruthy()
        expect(screen.queryByRole('dialog')).toBeNull()
      })

      it('asks before regenerating an announcement whose calls were edited by hand', () => {
        renderEditForm({ announcementTemplate: ANNOUNCEMENT_TEMPLATE })
        changeSecondCallTime()

        expect(screen.getByRole('dialog', { name: '¿Regenerar el anuncio con las nuevas convocatorias?' })).toBeTruthy()
        clickButton('Regenerar el anuncio')

        expect(screen.getByLabelText('Información de la junta').value).toContain(`a las ${SECOND_CALL_TIME} h`)
        expect(screen.getByLabelText('Título de la junta').value).toBe(buildMeetingTitle(SAVED_FORM))
      })

      it('keeps the announcement written by hand when asked to', () => {
        renderEditForm({ announcementTemplate: ANNOUNCEMENT_TEMPLATE })
        changeSecondCallTime()

        clickButton('Mantener el texto')

        expect(screen.getByLabelText('Información de la junta').value).toBe('Anuncio guardado')
        expect(screen.getByText(/Revise que las fechas, las horas y el lugar del anuncio coinciden/)).toBeTruthy()
      })
    })
  })

  describe('cancel action', () => {
    it('links to the given path from the calls step only', () => {
      render(
        <MemoryRouter>
          <MeetingForm initialForm={EMPTY_MEETING_FORM} cancelPath="/management/meetings" onSubmit={vi.fn()} />
        </MemoryRouter>,
      )

      expect(screen.getByRole('link', { name: 'Cancelar' }).getAttribute('href')).toBe('/management/meetings')
    })

    it('is not shown when no cancel path is given', () => {
      renderForm()

      expect(screen.queryByRole('link', { name: 'Cancelar' })).toBeNull()
    })
  })
})
