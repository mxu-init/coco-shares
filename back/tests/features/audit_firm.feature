Feature: Audit firm

  Scenario Outline: Any authenticated role reads the audit firm
    Given the audit firm is "AMS Asociados"
    When a "<role>" requests the audit firm
    Then the response status is 200
    And the audit firm read is "AMS Asociados"

    Examples:
      | role    |
      | admin   |
      | manager |
      | user    |

  Scenario: The audit firm requires a session
    Given the audit firm is "AMS Asociados"
    When the audit firm is requested without a token
    Then the response status is 401

  Scenario: Without the audit firm a not found error is returned
    When a "user" requests the audit firm
    Then the response status is 404
    And the response detail is "Texto no encontrado"

  Scenario Outline: Admin and manager change the audit firm
    Given the audit firm is "AMS Asociados"
    When a "<role>" changes the audit firm to "Auditores Ibéricos"
    Then the response status is 200
    And the audit firm read is "Auditores Ibéricos"

    Examples:
      | role    |
      | admin   |
      | manager |

  Scenario: A shareholder cannot change the audit firm
    Given the audit firm is "AMS Asociados"
    When a "user" changes the audit firm to "Auditores Ibéricos"
    Then the response status is 403
