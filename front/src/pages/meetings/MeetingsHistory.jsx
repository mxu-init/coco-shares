import { useEffect, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import { Alert, Box, CircularProgress, List, ListItemButton, ListItemText, Typography } from "@mui/material";
import { getMeetings } from "../api/meetings";

export default function MeetingsHistory() {
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    getMeetings("historic")
      .then(setMeetings)
      .catch(() => setError("No se pudo cargar el histórico de juntas."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <CircularProgress />;
  if (error) return <Alert severity="error">{error}</Alert>;

  return (
    <Box>
      <Typography variant="h5" gutterBottom>Histórico de juntas</Typography>
      {meetings.length === 0 ? (
        <Alert severity="info">Todavía no hay juntas pasadas.</Alert>
      ) : (
        <List>
          {meetings.map((m) => (
            <ListItemButton key={m.id} component={RouterLink} to={`/meetings/${m.id}`}>
              <ListItemText
                primary={m.title}
                secondary={new Date(m.last_call_at).toLocaleDateString("es-ES")}
              />
            </ListItemButton>
          ))}
        </List>
      )}
    </Box>
  );
}