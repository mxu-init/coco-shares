Feature: Information for the shareholders

  Scenario Outline: Any authenticated role can read the information for the shareholders
    Given the information for the shareholders
    When a "<role>" requests the information for the shareholders
    Then the response status is 200
    And the response includes the title and the body of the information

    Examples:
      | role    |
      | admin   |
      | manager |
      | user    |

  Scenario: The information for the shareholders requires a session
    Given the information for the shareholders
    When the information for the shareholders is requested without a token
    Then the response status is 401
    And the response detail is "No has iniciado sesión"

  Scenario: Without the information for the shareholders a not found error is returned
    When a "user" requests the information for the shareholders
    Then the response status is 404
    And the response detail is "Texto no encontrado"
