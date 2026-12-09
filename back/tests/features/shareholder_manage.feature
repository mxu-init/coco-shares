Feature: Shareholder record management

  Background:
    Given an active admin is logged in
    And a user with phone and address exists

  Scenario: An admin creates the shareholder record of a user
    When the admin creates the shareholder record with 1500 shares, 12.3456 percent and 1500.00 of capital
    Then the response status is 201
    And the user has a shareholder record with 1500 shares, 12.3456 percent and 1500.00 of capital

  Scenario: A user can only have one shareholder record
    Given the user already has a shareholder record
    When the admin creates the shareholder record with 1500 shares, 12.3456 percent and 1500.00 of capital
    Then the response status is 409
    And the response detail is "El usuario ya tiene una ficha de accionista"

  Scenario Outline: Values out of range are rejected on creation
    When the admin creates the shareholder record with <shares> shares, <percentage> percent and <capital> of capital
    Then the response status is 422
    And the response detail is "Los datos enviados no son válidos"
    And the invalid field is "<field>"
    And the user has no shareholder record

    Examples:
      | shares | percentage | capital | field             |
      | -1     | 10         | 100.00  | shares_count      |
      | 100    | -0.0001    | 100.00  | shares_percentage |
      | 100    | 100.0001   | 100.00  | shares_percentage |
      | 100    | 10.12345   | 100.00  | shares_percentage |
      | 100    | 10         | -0.01   | share_capital     |
      | 100    | 10         | 100.123 | share_capital     |

  Scenario: A shareholder record needs the phone and address of the user
    Given the user has no phone
    When the admin creates the shareholder record with 1500 shares, 12.3456 percent and 1500.00 of capital
    Then the response status is 422
    And the response detail is "El usuario debe tener teléfono y dirección para tener ficha de accionista"

  Scenario: An admin edits the shareholder record and the values are kept as typed
    Given the user already has a shareholder record
    When the admin changes the shares to 2000 and the representative name to "Lucía Gómez"
    Then the response status is 200
    And the user has a shareholder record with 2000 shares, 10.0000 percent and 1000.00 of capital
    And the representative name is "Lucía Gómez"

  Scenario: An admin edits the representative tax id and it is normalized
    Given the user already has a shareholder record
    When the admin changes the representative tax id to " 11111111-h "
    Then the response status is 200
    And the representative tax id is "11111111H"

  Scenario: Values out of range are rejected on edition
    Given the user already has a shareholder record
    When the admin changes the percentage to 101
    Then the response status is 422
    And the response detail is "Los datos enviados no son válidos"
    And the invalid field is "shares_percentage"
    And the user has a shareholder record with 1000 shares, 10.0000 percent and 1000.00 of capital

  Scenario: An admin deletes a shareholder record without dependencies
    Given the user already has a shareholder record
    When the admin deletes the shareholder record
    Then the response status is 204
    And the user has no shareholder record

  Scenario: A shareholder record with representation forms cannot be deleted
    Given the user already has a shareholder record with a representation form
    When the admin deletes the shareholder record
    Then the response status is 409
    And the response detail is "No se puede eliminar la ficha porque tiene boletines de representación"
    And the user has a shareholder record with 1000 shares, 10.0000 percent and 1000.00 of capital

  Scenario: The shareholder record of a company cannot be deleted
    Given the user is a company
    And the user already has a shareholder record
    When the admin deletes the shareholder record
    Then the response status is 409
    And the response detail is "No se puede eliminar la ficha de una persona jurídica"
    And the user has a shareholder record with 1000 shares, 10.0000 percent and 1000.00 of capital

  Scenario: The representative of a company cannot be removed
    Given the user is a company
    And the user already has a shareholder record
    When the admin removes the representative name
    Then the response status is 422
    And the response detail is "Una persona jurídica debe tener un representante"

  Scenario: A user without shareholder record cannot be edited
    When the admin changes the percentage to 50
    Then the response status is 404
    And the response detail is "El usuario no tiene ficha de accionista"

  Scenario: An unknown user cannot get a shareholder record
    When the admin creates a shareholder record for the user with id 999999
    Then the response status is 404
    And the response detail is "Usuario no encontrado"

  Scenario Outline: Only an admin can manage shareholder records
    Given a "<role>" is logged in instead
    When the admin creates the shareholder record with 1500 shares, 12.3456 percent and 1500.00 of capital
    Then the response status is 403

    Examples:
      | role    |
      | manager |
      | user    |
