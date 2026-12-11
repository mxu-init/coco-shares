import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import FormattedText from './FormattedText'

const renderText = (text) => render(<p><FormattedText text={text} /></p>).container.querySelector('p')

describe('FormattedText', () => {
  afterEach(cleanup)

  it('shows the words between double asterisks in bold', () => {
    const paragraph = renderText('Actualmente **AMS Asociados** es la firma de **CoHispania**.')

    expect(paragraph.textContent).toBe('Actualmente AMS Asociados es la firma de CoHispania.')
    expect([...paragraph.querySelectorAll('strong')].map((bold) => bold.textContent)).toEqual([
      'AMS Asociados',
      'CoHispania',
    ])
  })

  it('shows a text without asterisks as it is', () => {
    const paragraph = renderText('Texto sin formato')

    expect(paragraph.innerHTML).toBe('Texto sin formato')
  })

  it('keeps a lonely pair of asterisks as text', () => {
    const paragraph = renderText('Nota ** sin cerrar')

    expect(paragraph.textContent).toBe('Nota ** sin cerrar')
    expect(paragraph.querySelector('strong')).toBeNull()
  })

  it('never turns the text into markup', () => {
    const paragraph = renderText('**<img src=x onerror=alert(1)>**')

    expect(paragraph.querySelector('img')).toBeNull()
    expect(paragraph.querySelector('strong').textContent).toBe('<img src=x onerror=alert(1)>')
  })
})
