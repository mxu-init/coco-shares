Feature: List the received representation forms

  Background:
    Given the mail server is configured
    And a shareholder is logged in

  Scenario Outline: Managers and admins see the representation forms received for a meeting
    Given a current meeting whose first call is in 30 days
    And the shareholder already has a representation form with the status "sent"
    And another shareholder already has a representation form with the status "failed"
    When a "<role>" lists the representation forms of that meeting
    Then the response status is 200
    And the list shows the shareholder with the status "sent" and the other shareholder with the status "failed"

    Examples:
      | role    |
      | manager |
      | admin   |

  Scenario: A meeting without representation forms returns an empty list
    Given a current meeting whose first call is in 30 days
    When a "manager" lists the representation forms of that meeting
    Then the response status is 200
    And the list of representation forms is empty

  Scenario: The meeting must exist
    When a "manager" lists the representation forms of a meeting that does not exist
    Then the response status is 404
    And the response detail is "Junta no encontrada"

  Scenario: A shareholder cannot list the representation forms
    Given a current meeting whose first call is in 30 days
    When the shareholder lists the representation forms of that meeting
    Then the response status is 403
