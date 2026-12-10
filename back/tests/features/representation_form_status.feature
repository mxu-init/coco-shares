Feature: Check my representation form

  Background:
    Given the mail server is configured
    And a shareholder is logged in

  Scenario: A shareholder who has not sent it yet sees it as pending
    Given a current meeting whose first call is in 30 days
    When the shareholder checks the representation form of that meeting
    Then the response status is 200
    And the representation form status is "pending"
    And the shareholder can submit the representation form
    And the deadline is the start of the day of the first call

  Scenario: A shareholder sees the representation form already sent
    Given a current meeting whose first call is in 30 days
    And the shareholder already has a representation form with the status "sent"
    When the shareholder checks the representation form of that meeting
    Then the response status is 200
    And the representation form status is "sent"
    And the shareholder cannot submit the representation form

  Scenario: A shareholder can send again a representation form that failed
    Given a current meeting whose first call is in 30 days
    And the shareholder already has a representation form with the status "failed"
    When the shareholder checks the representation form of that meeting
    Then the response status is 200
    And the representation form status is "failed"
    And the shareholder can submit the representation form

  Scenario: The representation form of another shareholder is not shown
    Given a current meeting whose first call is in 30 days
    And another shareholder already has a representation form with the status "sent"
    When the shareholder checks the representation form of that meeting
    Then the response status is 200
    And the representation form status is "pending"

  Scenario: The representation form cannot be submitted once the deadline has passed
    Given a current meeting whose first call is today
    When the shareholder checks the representation form of that meeting
    Then the response status is 200
    And the representation form status is "pending"
    And the shareholder cannot submit the representation form

  Scenario: The current meeting can still be checked after its last call on the same day
    Given a current meeting whose calls took place earlier today
    When the shareholder checks the representation form of that meeting
    Then the response status is 200
    And the representation form status is "pending"
    And the shareholder cannot submit the representation form

  Scenario: Only the current meeting can be checked
    Given a meeting whose calls have already passed
    When the shareholder checks the representation form of that meeting
    Then the response status is 404
    And the response detail is "No se ha encontrado la junta vigente"

  Scenario: A user without shareholder record cannot check it
    Given a current meeting whose first call is in 30 days
    When a user without shareholder record checks the representation form of that meeting
    Then the response status is 403
    And the response detail is "Solo los accionistas pueden enviar el boletín de representación"

  Scenario Outline: An admin or manager with a shareholder record can check it
    Given a "<role>" with a shareholder record is logged in
    And a current meeting whose first call is in 30 days
    When the shareholder checks the representation form of that meeting
    Then the response status is 200
    And the representation form status is "pending"
    And the shareholder can submit the representation form

    Examples:
      | role    |
      | admin   |
      | manager |
