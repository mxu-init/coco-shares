Feature: Send the representation form

  Background:
    Given the mail server is configured
    And a shareholder is logged in

  Scenario: A shareholder sends the signed representation form
    Given a current meeting whose first call is in 30 days
    When the shareholder sends a signed PDF for that meeting
    Then the response status is 201
    And the representation form is registered as "sent"
    And the company receives the PDF by email

  Scenario: A shareholder cannot send a second representation form
    Given a current meeting whose first call is in 30 days
    And the shareholder already has a representation form with the status "sent"
    When the shareholder sends a signed PDF for that meeting
    Then the response status is 409
    And the response detail is "El boletín de representación de esta junta ya se ha enviado"
    And the company receives no email

  Scenario: A failed representation form can be sent again
    Given a current meeting whose first call is in 30 days
    And the shareholder already has a representation form with the status "failed"
    When the shareholder sends a signed PDF for that meeting
    Then the response status is 201
    And the representation form is registered as "sent"
    And the company receives the PDF by email

  Scenario: Without a configured recipient the representation form fails
    Given a current meeting whose first call is in 30 days
    And the representation email is not configured
    When the shareholder sends a signed PDF for that meeting
    Then the response status is 502
    And the response detail is "No hay ningún destinatario configurado"
    And the representation form is registered as "failed"

  Scenario: The representation form can only be sent for the current meeting
    Given a meeting whose calls have already passed
    When the shareholder sends a signed PDF for that meeting
    Then the response status is 409
    And the response detail is "Solo se puede enviar el boletín de representación de la junta vigente"
    And no representation form is registered

  Scenario: The representation form cannot be sent on the day of the meeting
    Given a current meeting whose first call is today
    When the shareholder sends a signed PDF for that meeting
    Then the response status is 409
    And the response detail is "El plazo para enviar el boletín de representación ha terminado"
    And no representation form is registered

  Scenario: Only a PDF is accepted
    Given a current meeting whose first call is in 30 days
    When the shareholder sends a file that is not a PDF
    Then the response status is 422
    And the response detail is "El archivo debe ser un PDF"
    And no representation form is registered

  Scenario: A file larger than the maximum size is rejected
    Given a current meeting whose first call is in 30 days
    And the maximum file size is 10 bytes
    When the shareholder sends a signed PDF for that meeting
    Then the response status is 413
    And no representation form is registered

  Scenario: A user without shareholder record cannot send it
    Given a current meeting whose first call is in 30 days
    When a user without shareholder record sends a signed PDF for that meeting
    Then the response status is 403
    And the response detail is "Solo los accionistas pueden enviar el boletín de representación"

  Scenario Outline: An admin or manager with a shareholder record can send it
    Given a "<role>" with a shareholder record is logged in
    And a current meeting whose first call is in 30 days
    When the shareholder sends a signed PDF for that meeting
    Then the response status is 201
    And the representation form is registered as "sent"
    And the company receives the PDF by email

    Examples:
      | role    |
      | admin   |
      | manager |

  Scenario Outline: An admin or manager without shareholder record cannot send it
    Given a current meeting whose first call is in 30 days
    When a "<role>" sends a signed PDF for that meeting
    Then the response status is 403
    And the response detail is "Solo los accionistas pueden enviar el boletín de representación"

    Examples:
      | role    |
      | admin   |
      | manager |
