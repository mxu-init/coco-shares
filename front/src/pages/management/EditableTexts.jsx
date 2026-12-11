import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Alert, AlertTitle, Box, Button, CircularProgress, Paper, TextField, Typography } from '@mui/material'
import { fetchPageContents, updatePageContent } from '../../services/pageContentService'
import { buildBodies, findChangedTexts, findEmptyTexts, sortEditableTexts } from './editableTextsConfig'

const SECTION_MAX_WIDTH = 880
const TEXT_MIN_ROWS = 4
const FIELD_LABEL_SX = { fontSize: 14, lineHeight: '20px', fontWeight: 600, color: 'text.primary' }
const EMPTY_TEXT_ERROR = 'Este texto no puede estar vacío.'
const SAVED_TITLE = 'Los cambios se han guardado'
const SAVED_MESSAGE = 'Los textos ya se muestran en el portal.'

const findRejectedMessage = (results) => results.find((result) => result.status === 'rejected')?.reason.message

const findSavedTexts = (results) =>
  results.filter((result) => result.status === 'fulfilled').map((result) => result.value)

const mergeSavedTexts = (texts, savedTexts) =>
  texts.map((text) => savedTexts.find((savedText) => savedText.page_key === text.page_key) ?? text)

function SaveFeedback({ feedback }) {
  if (!feedback) return null
  if (feedback.errorMessage) return <Alert severity="error">{feedback.errorMessage}</Alert>

  return (
    <Alert severity="success">
      <AlertTitle>{SAVED_TITLE}</AlertTitle>
      {SAVED_MESSAGE}
    </Alert>
  )
}

function EditableTextsForm({ initialTexts }) {
  const [texts, setTexts] = useState(initialTexts)
  const [bodies, setBodies] = useState(() => buildBodies(initialTexts))
  const [emptyPageKeys, setEmptyPageKeys] = useState([])
  const [feedback, setFeedback] = useState(null)
  const [isSaving, setIsSaving] = useState(false)
  const { hash } = useLocation()

  const hasChanges = findChangedTexts(texts, bodies).length > 0

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.focus()
  }, [hash])

  const updateBody = (event) => {
    const { name, value } = event.target
    setBodies((currentBodies) => ({ ...currentBodies, [name]: value }))
  }

  const discardChanges = () => {
    setBodies(buildBodies(texts))
    setEmptyPageKeys([])
    setFeedback(null)
  }

  const saveTexts = async (event) => {
    event.preventDefault()
    const emptyKeys = findEmptyTexts(texts, bodies).map((text) => text.page_key)
    setEmptyPageKeys(emptyKeys)
    setFeedback(null)
    if (emptyKeys.length > 0) return

    const changedTexts = findChangedTexts(texts, bodies)
    setIsSaving(true)
    const results = await Promise.allSettled(
      changedTexts.map((text) => updatePageContent(text.page_key, { body: bodies[text.page_key].trim() })),
    )
    const savedTexts = findSavedTexts(results)
    setTexts((currentTexts) => mergeSavedTexts(currentTexts, savedTexts))
    setBodies((currentBodies) => ({ ...currentBodies, ...buildBodies(savedTexts) }))
    setFeedback({ errorMessage: findRejectedMessage(results) ?? null })
    setIsSaving(false)
  }

  return (
    <Box component="form" noValidate onSubmit={saveTexts} sx={{ display: 'grid', gap: 3 }}>
      <SaveFeedback feedback={feedback} />
      <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 1.5, display: 'grid', gap: 3 }}>
        {texts.map((text) => {
          const isEmpty = emptyPageKeys.includes(text.page_key)
          return (
            <Box key={text.page_key} sx={{ display: 'grid', gap: 0.5 }}>
              <Typography component="label" htmlFor={text.page_key} sx={FIELD_LABEL_SX}>
                {text.title}
              </Typography>
              <TextField
                id={text.page_key}
                name={text.page_key}
                value={bodies[text.page_key]}
                onChange={updateBody}
                error={isEmpty}
                helperText={isEmpty ? EMPTY_TEXT_ERROR : text.helperText}
                multiline
                minRows={TEXT_MIN_ROWS}
                fullWidth
              />
            </Box>
          )
        })}
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 2 }}>
          <Button onClick={discardChanges} disabled={isSaving || !hasChanges}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" disabled={isSaving || !hasChanges}>
            Guardar cambios
          </Button>
        </Box>
      </Paper>
    </Box>
  )
}

function EditableTextsContent({ result }) {
  if (result === null) {
    return <CircularProgress aria-label="Cargando los textos" sx={{ justifySelf: 'center' }} />
  }
  if (result.errorMessage) return <Alert severity="error">{result.errorMessage}</Alert>
  return <EditableTextsForm initialTexts={result.texts} />
}

function EditableTexts() {
  const [result, setResult] = useState(null)

  useEffect(() => {
    let isCurrentRequest = true

    fetchPageContents()
      .then((pageContents) => {
        if (isCurrentRequest) setResult({ texts: sortEditableTexts(pageContents), errorMessage: null })
      })
      .catch((error) => {
        if (isCurrentRequest) setResult({ texts: [], errorMessage: error.message })
      })

    return () => {
      isCurrentRequest = false
    }
  }, [])

  return (
    <Box component="section" sx={{ display: 'grid', gap: 2, maxWidth: SECTION_MAX_WIDTH }}>
      <Typography variant="h3" component="h2">
        Textos editables
      </Typography>
      <EditableTextsContent result={result} />
    </Box>
  )
}

export default EditableTexts
