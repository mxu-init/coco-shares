const SHAREHOLDER_ROLE = 'user'

export const canSendRepresentationForm = (user) => user?.role === SHAREHOLDER_ROLE && Boolean(user?.shareholder)
