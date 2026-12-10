Feature: Meeting notice email

  Background:
    Given the mail server is configured
    And two active shareholders, an inactive shareholder and a user without shareholder record
    And a draft meeting with the first call in the future

  Scenario: Publishing with the notice emails every active shareholder
    When a "manager" publishes the meeting with the notice
    Then the response status is 200
    And the meeting is published
    And the notice is emailed to the active shareholders only
    And the notice delivery reports 2 recipients and no failures

  Scenario: Publishing without the notice sends no email
    When a "manager" publishes the meeting without the notice
    Then the response status is 200
    And no email is sent
    And the response has no notice delivery

  Scenario: A refused recipient is reported and the meeting is still published
    Given the mail server refuses the first active shareholder
    When a "manager" publishes the meeting with the notice
    Then the response status is 200
    And the meeting is published
    And the notice delivery reports 2 recipients and the first active shareholder as failed

  Scenario: Every recipient is reported as failed when the mail server is not configured
    Given the mail server is not configured
    When a "manager" publishes the meeting with the notice
    Then the response status is 200
    And the meeting is published
    And the notice delivery reports every active shareholder as failed

  Scenario: No notice is sent when the meeting cannot be published
    Given another meeting is current
    When a "manager" publishes the meeting with the notice
    Then the response status is 409
    And no email is sent

  Scenario: The notice can only be sent when publishing
    When a "manager" unpublishes the meeting with the notice
    Then the response status is 422
    And the response detail is "Los datos enviados no son válidos"

  Scenario: The notice needs a subject
    When a "manager" publishes the meeting with a notice without subject
    Then the response status is 422
    And no email is sent

  Scenario Outline: Managers can count the notice recipients
    When a "<role>" requests the number of notice recipients
    Then the response status is 200
    And the number of notice recipients is 2

    Examples:
      | role    |
      | admin   |
      | manager |

  Scenario: A shareholder cannot count the notice recipients
    When a "user" requests the number of notice recipients
    Then the response status is 403
