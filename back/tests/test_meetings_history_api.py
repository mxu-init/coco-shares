def test_historico_ordenado_de_mas_reciente_a_mas_antigua(client, user_headers, historic_meetings):
    r = client.get("/api/v1/meetings?phase=historic", headers=user_headers)
    assert r.status_code == 200
    dates = [m["last_call_at"] for m in r.json()]
    assert dates == sorted(dates, reverse=True)


def test_usuario_no_ve_borradores_en_el_listado(client, user_headers, draft_meeting):
    r = client.get("/api/v1/meetings", headers=user_headers)
    assert all(m["phase"] != "draft" for m in r.json())


def test_manager_ve_borradores_con_filtro(client, manager_headers, draft_meeting):
    r = client.get("/api/v1/meetings?phase=draft", headers=manager_headers)
    assert [m["id"] for m in r.json()] == [draft_meeting.id]


def test_usuario_no_puede_abrir_un_borrador(client, user_headers, draft_meeting):
    r = client.get(f"/api/v1/meetings/{draft_meeting.id}", headers=user_headers)
    assert r.status_code == 404


def test_detalle_historico_incluye_documentos_anadidos_despues(
    client, user_headers, historic_meeting_with_late_doc
):
    m = historic_meeting_with_late_doc
    r = client.get(f"/api/v1/meetings/{m.id}", headers=user_headers)
    assert len(r.json()["documents"]) == 2