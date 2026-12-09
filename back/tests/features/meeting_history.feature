Feature: Meeting history and phases

  Scenario: A draft meeting is a draft whatever its dates are
    Given a draft meeting whose last call is on "2026-12-10T10:00" Madrid time
    When the phase is calculated on "2026-12-20T10:00" Madrid time
    Then the phase is "draft"

  Scenario Outline: A published meeting changes phase at the end of the Madrid day of its last call
    Given a published meeting whose last call is on "<call>" Madrid time
    When the phase is calculated on "<now>" Madrid time
    Then the phase is "<phase>"

    Examples:
      | call             | now              | phase    |
      | 2026-12-10T10:00 | 2026-12-05T10:00 | current  |
      | 2026-12-10T10:00 | 2026-12-10T10:01 | current  |
      | 2026-12-10T10:00 | 2026-12-10T23:59 | current  |
      | 2026-12-10T10:00 | 2026-12-11T00:00 | historic |
      | 2026-12-10T10:00 | 2026-12-20T10:00 | historic |
      | 2026-07-10T10:00 | 2026-07-10T23:59 | current  |
      | 2026-07-10T10:00 | 2026-07-11T00:00 | historic |

  Scenario: The phase is calculated with the last call of the meeting
    Given a published meeting with calls on "2026-12-01T10:00" and "2026-12-15T10:00" Madrid time
    When the phase is calculated on "2026-12-10T10:00" Madrid time
    Then the phase is "current"

  Scenario: The historic meetings are listed from the most recent to the oldest
    Given published meetings whose last calls were 30, 10 and 20 days ago
    When a "user" requests the meetings in phase "historic"
    Then the response status is 200
    And the meeting titles are "Junta 10 days ago, Junta 20 days ago, Junta 30 days ago"

  Scenario: The meetings list includes the documents of each meeting in upload order
    Given a published meeting whose calls have already passed
    And a document added after the meeting
    When a "user" requests the meetings in phase "historic"
    Then the response status is 200
    And the listed meeting shows its documents in upload order

  Scenario: The meetings can be filtered by phase
    Given a published meeting whose calls have already passed
    And a published meeting whose calls are still to come
    When a "manager" requests the meetings in phase "current"
    Then the response status is 200
    And the meeting phases are "current"

  Scenario: Users do not see draft meetings in the list
    Given a draft meeting whose calls are still to come
    And a published meeting whose calls have already passed
    When a "user" requests all the meetings
    Then the response status is 200
    And the meeting phases are "historic"

  Scenario: Users get no results when they filter by draft
    Given a draft meeting whose calls are still to come
    When a "user" requests the meetings in phase "draft"
    Then the response status is 200
    And no meetings are returned

  Scenario Outline: Managers and admins see draft meetings in the list
    Given a draft meeting whose calls are still to come
    When a "<role>" requests the meetings in phase "draft"
    Then the response status is 200
    And the meeting phases are "draft"

    Examples:
      | role    |
      | admin   |
      | manager |

  Scenario: An unknown phase is rejected
    When a "user" requests the meetings in phase "archived"
    Then the response status is 422

  Scenario: The detail of a historic meeting includes the documents added later
    Given a published meeting whose calls have already passed
    And a document added after the meeting
    When a "user" requests that meeting
    Then the response status is 200
    And the meeting is historic and shows its documents in upload order

  Scenario: Users cannot open a draft meeting
    Given a draft meeting whose calls are still to come
    When a "user" requests that meeting
    Then the response status is 404
    And the response detail is "Junta no encontrada"

  Scenario: Managers can open a draft meeting
    Given a draft meeting whose calls are still to come
    When a "manager" requests that meeting
    Then the response status is 200

  Scenario: A meeting that does not exist is not found
    When a "user" requests the meeting 9999
    Then the response status is 404
    And the response detail is "Junta no encontrada"

  Scenario: The meetings require a session
    When the meetings are requested without a token
    Then the response status is 401
    And the response detail is "No has iniciado sesión"
