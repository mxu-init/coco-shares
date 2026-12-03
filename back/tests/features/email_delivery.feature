Feature: Email delivery

  Background:
    Given the mail server is configured

  Scenario: An email is sent with a PDF attachment
    When an email with the attachment "boletin.pdf" is sent to "sociedad@example.com"
    Then the mail server receives one email for "sociedad@example.com"
    And the email has the attachment "boletin.pdf" as a PDF

  Scenario: An email cannot be sent without a recipient
    When an email with the attachment "boletin.pdf" is sent without a recipient
    Then the delivery fails with "No hay ningún destinatario configurado"
    And the mail server receives no email

  Scenario: An email cannot be sent without a mail server
    Given the mail server is not configured
    When an email with the attachment "boletin.pdf" is sent to "sociedad@example.com"
    Then the delivery fails with "El servidor de correo no está configurado"
    And the mail server receives no email

  Scenario: The mail server rejects an attachment that is too large
    Given the mail server rejects messages that are too large
    When an email with the attachment "boletin.pdf" is sent to "sociedad@example.com"
    Then the delivery fails with "El archivo es demasiado grande para enviarlo por correo. Suba un PDF más ligero"
    And the mail server receives no email
