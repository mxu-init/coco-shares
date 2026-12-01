import client from "./client";

export const getMeetings = (phase) =>
  client.get("/meetings", { params: phase ? { phase } : {} }).then((r) => r.data);

export const getMeeting = (id) =>
  client.get(`/meetings/${id}`).then((r) => r.data);