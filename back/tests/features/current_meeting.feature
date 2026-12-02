Feature: Current meeting

  Scenario: A published meeting with calls still to come is the current one
    Given a published meeting whose calls are still to come
    When a "user" requests the current meeting
    Then the response status is 200
    And the response includes the meeting with its calls and documents

  Scenario: A draft meeting is not the current one
    Given a draft meeting whose calls are still to come
    When a "user" requests the current meeting
    Then the response status is 404

  Scenario: A meeting whose last call has passed is no longer the current one
    Given a published meeting whose calls have already passed
    When a "user" requests the current meeting
    Then the response status is 404

  Scenario: A meeting whose last call was earlier today is still the current one
    Given a published meeting whose only call was at the start of today in Madrid
    When a "user" requests the current meeting
    Then the response status is 200

  Scenario: Without a current meeting the informative text is returned
    Given the informative text for when there is no meeting
    When a "user" requests the current meeting
    Then the response status is 404
    And the response detail is "Hoy no hay ninguna junta convocada"

  Scenario Outline: Any authenticated role can see the current meeting
    Given a published meeting whose calls are still to come
    When a "<role>" requests the current meeting
    Then the response status is 200

    Examples:
      | role    |
      | admin   |
      | manager |
      | user    |

  Scenario: The current meeting requires a session
    When the current meeting is requested without a token
    Then the response status is 401
    And the response detail is "No has iniciado sesión"