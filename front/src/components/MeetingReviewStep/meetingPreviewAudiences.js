export const PUBLIC_AUDIENCE = 'public'
export const PRIVATE_AUDIENCE = 'private'

export const PREVIEW_AUDIENCES = {
  [PUBLIC_AUDIENCE]: {
    label: 'Usuario público',
    viewer: 'un visitante sin iniciar sesión',
    note: 'Sin iniciar sesión solo se ve el anuncio y las convocatorias. La documentación queda en la zona privada.',
  },
  [PRIVATE_AUDIENCE]: {
    label: 'Usuario privado',
    viewer: 'un accionista con sesión iniciada',
    note: 'Con sesión iniciada se ve además la documentación y se puede enviar el boletín de representación.',
  },
}
