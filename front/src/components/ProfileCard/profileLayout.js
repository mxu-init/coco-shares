export const PROFILE_COLUMNS_SX = {
  display: 'grid',
  gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1.6fr) minmax(0, 1fr)' },
  gap: { xs: 3, md: 4 },
  alignItems: 'start',
}

export const PROFILE_FIELDS_SX = {
  display: 'grid',
  gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' },
  gap: 2,
}

export const FULL_ROW_SX = { gridColumn: '1 / -1' }
