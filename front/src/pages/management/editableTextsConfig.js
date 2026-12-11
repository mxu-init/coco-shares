import { PAGE_KEYS } from '../../pageKeys'
import { TEXTS_MANAGEMENT_PATH } from './managementSections'

export const EDITABLE_TEXTS = [
  {
    pageKey: PAGE_KEYS.NO_ACTIVE_MEETING,
    helperText: 'Se muestra en el anuncio público cuando no hay ninguna junta convocada.',
  },
  {
    pageKey: PAGE_KEYS.DEFAULT_LEGAL_TERMS,
    helperText: 'Se carga al crear una junta nueva. Cada junta guarda su copia, que se cambia desde «Editar junta».',
  },
  {
    pageKey: PAGE_KEYS.SHAREHOLDER_INFO,
    helperText: 'Se muestra en Inicio, debajo de la tarjeta principal.',
  },
  {
    pageKey: PAGE_KEYS.DEFAULT_ANNOUNCEMENT,
    helperText:
      'Se carga al crear una junta nueva. Mantenga las marcas {tipo} y {convocatorias}: se rellenan con los datos de la junta.',
  },
]

export const getEditTextPath = (pageKey) => `${TEXTS_MANAGEMENT_PATH}#${pageKey}`

export const sortEditableTexts = (pageContents) =>
  EDITABLE_TEXTS.flatMap(({ pageKey, helperText }) => {
    const pageContent = pageContents.find((content) => content.page_key === pageKey)
    return pageContent ? [{ ...pageContent, helperText }] : []
  })

export const buildBodies = (texts) => Object.fromEntries(texts.map((text) => [text.page_key, text.body]))

export const findChangedTexts = (texts, bodies) =>
  texts.filter((text) => bodies[text.page_key].trim() !== text.body)

export const findEmptyTexts = (texts, bodies) => texts.filter((text) => bodies[text.page_key].trim() === '')
