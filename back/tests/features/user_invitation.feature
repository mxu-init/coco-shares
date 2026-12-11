Feature: User invitation by email

  Background:
    Given the mail server is configured

  Scenario: An admin creates a user with only the name and the email
    When an admin invites "Ana" with the email "ana.lopez@correo.es"
    Then the response status is 201
    And the created user has no tax id
    And the activation email is sent to "ana.lopez@correo.es" with the link to the activation page

  Scenario: The user only completes the data the admin left empty
    Given an invited shareholder "ana.lopez@correo.es" with the tax id "12345678Z"
    When the invited user opens the activation link
    Then the response status is 200
    And the activation details show the tax id "12345678Z" and still ask for the personal data

  Scenario: A shareholder can be invited without phone and address
    When an admin invites "Ana" with the email "ana.lopez@correo.es" and a shareholder record
    Then the response status is 201

  Scenario: The user is created even if the activation email fails
    Given the mail server rejects the messages
    When an admin invites "Ana" with the email "ana.lopez@correo.es"
    Then the response status is 201
    And the activation email is reported as not sent

  Scenario: Resetting the password emails a new activation link
    Given an invited user "ana.lopez@correo.es"
    When the admin resets the password of the invited user
    Then the response status is 200
    And the password reset email is sent to "ana.lopez@correo.es"

  Scenario: The activation details say which data is missing
    Given an invited shareholder "ana.lopez@correo.es"
    When the invited user opens the activation link
    Then the response status is 200
    And the activation details ask for the personal data of a shareholder

  Scenario: The invited user completes the data and activates the account
    Given an invited shareholder "ana.lopez@correo.es"
    When the invited user activates the account with the tax id "12345678Z"
    Then the response status is 204
    And the invited user has the tax id "12345678Z"
    And the invited user can log in

  Scenario: The tax id is required to activate a pending account
    Given an invited shareholder "ana.lopez@correo.es"
    When the invited user activates the account without tax id
    Then the response status is 422
    And the response detail is "Los datos enviados no son válidos"

  Scenario: A shareholder needs phone and address to activate the account
    Given an invited shareholder "ana.lopez@correo.es"
    When the invited user activates the account without phone
    Then the response status is 422
    And the response detail is "Los datos enviados no son válidos"

  Scenario: A repeated tax id is rejected on activation
    Given another user with the tax id "12345678Z"
    And an invited shareholder "ana.lopez@correo.es"
    When the invited user activates the account with the tax id "12345678Z"
    Then the response status is 409
    And the response detail is "Ya existe un usuario con ese NIF"
