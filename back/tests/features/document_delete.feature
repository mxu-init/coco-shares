Feature: Document deletion

  Background:
    Given a meeting with a stored document exists

  Scenario Outline: A manager or an admin deletes a document
    Given a "<role>" is logged in
    When they delete the document
    Then the response status is 204
    And the document no longer exists
    And the document file is removed from the upload folder

    Examples:
      | role    |
      | manager |
      | admin   |

  Scenario: A document is deleted even if its file is already missing
    Given a "manager" is logged in
    And the document file is missing
    When they delete the document
    Then the response status is 204
    And the document no longer exists

  Scenario: Deleting a document that does not exist
    Given a "manager" is logged in
    When they delete a document that does not exist
    Then the response status is 404
    And the response detail is "Documento no encontrado"

  Scenario: A user without a management role cannot delete documents
    Given a "user" is logged in
    When they delete the document
    Then the response status is 403
    And the document still exists
    And the document file is kept in the upload folder

  Scenario: An anonymous visitor cannot delete documents
    When an anonymous visitor deletes the document
    Then the response status is 401
    And the document still exists
    And the document file is kept in the upload folder
