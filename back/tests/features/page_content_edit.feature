Feature: Editable page texts

  Background:
    Given the editable page texts

  Scenario Outline: Admin and manager list the editable texts
    When a "<role>" lists the editable texts
    Then the response status is 200
    And the response includes every editable text

    Examples:
      | role    |
      | admin   |
      | manager |

  Scenario: A user cannot list the editable texts
    When a "user" lists the editable texts
    Then the response status is 403
    And the response detail is "No tienes permiso para realizar esta acción"

  Scenario Outline: Admin and manager edit the body of a text
    When a "<role>" changes the body of "shareholder_info" to "Nuevo texto para los accionistas"
    Then the response status is 200
    And the body of "shareholder_info" is "Nuevo texto para los accionistas"
    And the text "shareholder_info" records who edited it

    Examples:
      | role    |
      | admin   |
      | manager |

  Scenario: The title of a text can be edited
    When an "admin" changes the title of "default_legal_terms" to "Marco legal de la sociedad"
    Then the response status is 200
    And the title of "default_legal_terms" is "Marco legal de la sociedad"

  Scenario: A text that does not exist cannot be edited
    When an "admin" changes the body of "unknown_text" to "Texto nuevo"
    Then the response status is 404
    And the response detail is "Texto no encontrado"

  Scenario: A user cannot edit a text
    When a "user" changes the body of "shareholder_info" to "Texto nuevo"
    Then the response status is 403
    And the body of "shareholder_info" is "Texto inicial"

  Scenario: Editing a text requires a session
    When the body of "shareholder_info" is changed without a token
    Then the response status is 401
    And the response detail is "No has iniciado sesión"

  Scenario Outline: A text cannot be left empty
    When an "admin" sends <payload> for "shareholder_info"
    Then the response status is 422
    And the body of "shareholder_info" is "Texto inicial"

    Examples:
      | payload                    |
      | {"body": "   "}            |
      | {"body": null}             |
      | {"title": null}            |
      | {"page_key": "other_text"} |
