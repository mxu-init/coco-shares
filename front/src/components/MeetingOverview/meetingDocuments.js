export const withDocument = (meeting, document) => ({ ...meeting, documents: [...meeting.documents, document] })

export const withoutDocument = (meeting, documentId) => ({
  ...meeting,
  documents: meeting.documents.filter((document) => document.id !== documentId),
})
