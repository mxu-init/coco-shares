Feature: Profile update

  Scenario: A user updates an editable field of their profile
    Given a logged in user
    When the user changes their "first_name" to "Lucía"
    Then the response status is 200
    And the profile "first_name" is "Lucía"

  Scenario Outline: A user cannot update a non editable field
    Given a logged in user
    When the user changes their "<field>" to "<value>"
    Then the response status is 422
    And the response detail is "Los datos enviados no son válidos"

    Examples:
      | field     | value              |
      | email     | nuevo@correo.es    |
      | role      | admin              |
      | is_active | false              |

  Scenario: A repeated tax id is rejected
    Given a logged in user
    And another user with tax id "87654321X" exists
    When the user changes their "tax_id" to "87654321X"
    Then the response status is 409
    And the response detail is "Ya existe un usuario con ese NIF"

  Scenario: A user becomes a company with a valid NIF
    Given a logged in user
    And the user has a shareholder record
    When the user becomes a company with tax id "B12345674"
    Then the response status is 200
    And the profile has no last name

  Scenario: A user cannot become a company with a DNI
    Given a logged in user
    And the user has a shareholder record
    When the user becomes a company with tax id "12345678Z"
    Then the response status is 422
    And the response detail is "Los datos enviados no son válidos"

  Scenario: A user without shareholder record cannot become a company
    Given a logged in user
    When the user becomes a company with tax id "B12345674"
    Then the response status is 422
    And the response detail is "Una persona jurídica debe tener ficha de accionista"

  Scenario: A shareholder updates the representative tax id and it is normalized
    Given a logged in user
    And the user has a shareholder record
    When the user changes their representative tax id to "11111111-h"
    Then the response status is 200
    And the profile representative tax id is "11111111H"

  Scenario: A company cannot remove its representative
    Given a logged in user
    And the user has a shareholder record
    And the user is a company
    When the user removes their representative
    Then the response status is 422
    And the response detail is "Una persona jurídica debe tener un representante"
