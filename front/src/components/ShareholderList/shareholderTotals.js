const sumBy = (shareholders, getValue) =>
  shareholders.reduce((total, shareholder) => total + Number(getValue(shareholder)), 0)

export const calculateShareholderTotals = (shareholders) => ({
  shareholdersCount: shareholders.length,
  sharesCount: sumBy(shareholders, (shareholder) => shareholder.shares_count),
  sharesPercentage: sumBy(shareholders, (shareholder) => shareholder.shares_percentage),
  shareCapital: sumBy(shareholders, (shareholder) => shareholder.share_capital),
})
