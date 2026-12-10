Feature: Meeting deletion

  Scenario: A manager deletes a draft meeting with its calls and documents
    Given a draft meeting with a document
    When a "manager" deletes the meeting
    Then the response status is 204
    And the meeting, its calls and its documents no longer exist
    And the document file is removed from the upload folder
    And the empty folder of the meeting is removed

  Scenario: A draft meeting is deleted with its representation forms
    Given a draft meeting with a representation form
    When a "manager" deletes the meeting
    Then the response status is 204
    And the meeting and its representation forms no longer exist

  Scenario: The meeting is deleted even if its document file cannot be removed
    Given a draft meeting with a document
    And the document file cannot be removed
    When a "manager" deletes the meeting
    Then the response status is 204
    And the meeting, its calls and its documents no longer exist

  Scenario Outline: A published meeting cannot be deleted
    Given a <phase> meeting
    When a "manager" deletes the meeting
    Then the response status is 409
    And the response detail is "Solo se pueden borrar juntas en borrador"
    And the meeting still exists

    Examples:
      | phase    |
      | current  |
      | historic |

  Scenario: A meeting that does not exist returns not found
    When a "manager" deletes a meeting that does not exist
    Then the response status is 404
    And the response detail is "Junta no encontrada"

  Scenario: A shareholder cannot delete a meeting
    Given a draft meeting with a document
    When a "user" deletes the meeting
    Then the response status is 403
    And the meeting still exists
