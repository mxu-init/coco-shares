const LOCALE = 'es-ES'
const EXACT_PERCENTAGE_DECIMALS = 4

const integerFormat = new Intl.NumberFormat(LOCALE, { useGrouping: 'always' })
const decimalFormat = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: 'always',
})
const exactPercentageFormat = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: EXACT_PERCENTAGE_DECIMALS })

export const formatSharesCount = (value) => integerFormat.format(Number(value))

export const formatSharesPercentage = (value) => `${decimalFormat.format(Number(value))} %`

export const formatExactSharesPercentage = (value) => `${exactPercentageFormat.format(Number(value))} %`

export const formatShareCapital = (value) => `${decimalFormat.format(Number(value))} €`
