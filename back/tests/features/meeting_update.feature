Feature: Meeting update

  Scenario: A manager edits every field of a draft meeting
    Given a draft meeting
    When a "manager" updates the meeting with every field
    Then the response status is 200
    And the meeting has the new data

  Scenario: A manager removes the second call of a draft meeting
    Given a draft meeting
    When a "manager" removes the second call of the meeting
    Then the response status is 200
    And the meeting only has the first call

  Scenario: A manager edits the texts and calls of the current meeting
    Given a current published meeting
    When a "manager" updates the texts and calls of the meeting
    Then the response status is 200
    And the meeting has the new texts and calls

  Scenario: The type of the current meeting cannot be changed
    Given a current published meeting
    When a "manager" changes the meeting type to "extraordinary"
    Then the response status is 409
    And the response detail is "No se puede cambiar el tipo de una junta vigente"

  Scenario: A historic meeting cannot be edited
    Given a historic meeting
    When a "manager" changes the meeting title to "Nuevo título"
    Then the response status is 409
    And the response detail is "No se puede editar una junta histórica"

  Scenario: A required field cannot be emptied
    Given a draft meeting
    When a "manager" sends the meeting title as null
    Then the response status is 422
    And the response detail is "Los datos enviados no son válidos"

  Scenario: A field that cannot be edited is rejected
    Given a draft meeting
    When a "manager" sends the meeting status in the update
    Then the response status is 422
    And the response detail is "Los datos enviados no son válidos"

  Scenario: The second call must be after the stored first call
    Given a draft meeting
    When a "manager" moves the second call before the first one
    Then the response status is 422
    And the response detail is "La segunda convocatoria debe ser posterior a la primera"

  Scenario: A meeting that does not exist returns not found
    When a "manager" updates a meeting that does not exist
    Then the response status is 404
    And the response detail is "Junta no encontrada"

  Scenario: A shareholder cannot edit a meeting
    Given a draft meeting
    When a "user" changes the meeting title to "Nuevo título"
    Then the response status is 403
