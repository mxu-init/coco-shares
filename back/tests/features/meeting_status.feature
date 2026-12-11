Feature: Meeting publication

  Scenario: A manager publishes a draft meeting
    Given a draft meeting with the first call in the future
    When a "manager" changes the meeting status to "published"
    Then the response status is 200
    And the meeting is published with its publication date

  Scenario: A draft meeting reloaded from the database can be published
    Given a draft meeting with the first call in the future
    And the meeting is reloaded from the database
    When a "manager" changes the meeting status to "published"
    Then the response status is 200

  Scenario: A meeting cannot be published while another one is current
    Given a current published meeting
    And a draft meeting with the first call in the future
    When a "manager" changes the meeting status to "published"
    Then the response status is 409
    And the response detail is "Ya hay otra junta vigente publicada"

  Scenario: A meeting with the first call in the past cannot be published
    Given a draft meeting with the first call in the past
    When a "manager" changes the meeting status to "published"
    Then the response status is 422
    And the response detail is "La primera convocatoria debe tener una fecha futura"

  Scenario: A meeting without announcement cannot be published
    Given a draft meeting without announcement
    When a "manager" changes the meeting status to "published"
    Then the response status is 422
    And the response detail is "El anuncio de la junta no puede estar vacío"

  Scenario: A manager unpublishes the current meeting
    Given a current published meeting
    When a "manager" changes the meeting status to "draft"
    Then the response status is 200
    And the meeting is a draft without publication date

  Scenario: A meeting with representation forms can be unpublished and keeps them
    Given a current published meeting with a representation form
    When a "manager" changes the meeting status to "draft"
    Then the response status is 200
    And the meeting is a draft without publication date
    And the meeting keeps its representation form

  Scenario: A past meeting cannot be unpublished
    Given a published meeting whose calls have already passed
    When a "manager" changes the meeting status to "draft"
    Then the response status is 422
    And the response detail is "Solo se puede despublicar la junta vigente"

  Scenario: A meeting already published cannot be published again
    Given a current published meeting
    When a "manager" changes the meeting status to "published"
    Then the response status is 409
    And the response detail is "La junta ya está publicada"

  Scenario: A meeting that does not exist returns not found
    When a "manager" changes the status of a meeting that does not exist
    Then the response status is 404
    And the response detail is "Junta no encontrada"

  Scenario: A shareholder cannot change the meeting status
    Given a draft meeting with the first call in the future
    When a "user" changes the meeting status to "published"
    Then the response status is 403
