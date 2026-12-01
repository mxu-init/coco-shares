import { useEffect, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  Alert, Box, CircularProgress, MenuItem, Select, Table, TableBody,
  TableCell, TableHead, TableRow, Typography,
} from "@mui/material";
import { fetchMeetings } from "../../services/meetingService";

const PHASES = [
  { value: "", label: "Todas" },
  { value: "draft", label: "Borrador" },
  { value: "current", label: "Vigente" },
  { value: "historic", label: "Histórica" },
];

export default function ManagementMeetings() {
  const [phase, setPhase] = useState("");
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchMeetings(phase || undefined)
      .then(setMeetings)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [phase]);

  return (
    <Box>
      <Typography variant="h5" gutterBottom>Gestión de juntas</Typography>
      <Select
        size="small"
        value={phase}
        onChange={(e) => setPhase(e.target.value)}
        inputProps={{ "aria-label": "Filtrar por fase" }}
        sx={{ mb: 2, minWidth: 180 }}
      >
        {PHASES.map((p) => (
          <MenuItem key={p.value} value={p.value}>{p.label}</MenuItem>
        ))}
      </Select>

      {error && <Alert severity="error">{error}</Alert>}
      {loading ? (
        <CircularProgress />
      ) : (
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Junta</TableCell>
              <TableCell>Fase</TableCell>
              <TableCell>Última convocatoria</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {meetings.map((m) => (
              <TableRow key={m.id} hover>
                <TableCell>
                  <RouterLink to={`/meetings/${m.id}`}>{m.title}</RouterLink>
                </TableCell>
                <TableCell>{PHASES.find((p) => p.value === m.phase)?.label}</TableCell>
                <TableCell>
                  {m.last_call_at ? new Date(m.last_call_at).toLocaleDateString("es-ES") : "—"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Box>
  );
}