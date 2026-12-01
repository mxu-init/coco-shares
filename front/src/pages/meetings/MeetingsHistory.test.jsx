import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import MeetingsHistory from "./MeetingsHistory";
import * as api from "../api/meetings";

vi.mock("../api/meetings");

const renderPage = () => render(<MemoryRouter><MeetingsHistory /></MemoryRouter>);

test("pide solo las históricas y las muestra en el orden recibido", async () => {
  api.getMeetings.mockResolvedValue([
    { id: 2, title: "Junta 2026", last_call_at: "2026-06-10T10:00:00+02:00" },
    { id: 1, title: "Junta 2025", last_call_at: "2025-06-10T10:00:00+02:00" },
  ]);
  renderPage();
  const items = await screen.findAllByRole("button");
  expect(api.getMeetings).toHaveBeenCalledWith("historic");
  expect(items[0]).toHaveTextContent("Junta 2026");
  expect(items[1]).toHaveTextContent("Junta 2025");
});

test("muestra un mensaje si no hay juntas pasadas", async () => {
  api.getMeetings.mockResolvedValue([]);
  renderPage();
  expect(await screen.findByText(/todavía no hay juntas pasadas/i)).toBeInTheDocument();
});