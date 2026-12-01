import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Alert, Box, CircularProgress, Divider, List, ListItem, ListItemText, Typography } from "@mui/material";
import { getMeeting } from "../api/meetings";

export default function MeetingDetail() {
  const { meetingId } = useParams();
  const [meeting, setMeeting] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    getMeeting(meetingId)
      .then(setMeeting)
      .catch(() => setError("No se encontró la junta."));
  }, [meetingId]);

  if (error) return <Alert severity="error">{error}</Alert>;
  if (!meeting) return <CircularProgress />;

  return (
    <Box>
      <Typography variant="h5">{meeting.title}</Typography>
      <Divider sx={{ my: 2 }} />
      <Typography variant="h6">Documentos</Typography>
      {meeting.documents.length === 0 ? (
        <Alert severity="info">Esta junta no tiene documentos.</Alert>
      ) : (
        <List>
          {meeting.documents.map((d) => (
            <ListItem key={d.id}>
              <ListItemText
                primary={d.name}
                secondary={new Date(d.created_at).toLocaleDateString("es-ES")}
              />
            </ListItem>
          ))}
        </List>
      )}
    </Box>
  );
}