Feature: Document upload

  Background:
    Given a meeting exists

  Scenario Outline: A manager or an admin uploads a valid PDF
    Given a "<role>" is logged in
    When they upload a valid PDF titled "Orden del día"
    Then the response status is 201
    And the meeting has a document titled "Orden del día" uploaded by them
    And the uploaded file is stored in the upload folder

    Examples:
      | role    |
      | manager |
      | admin   |

  Scenario Outline: Documents can be uploaded to meetings in any phase
    Given the meeting is <phase>
    And a "manager" is logged in
    When they upload a valid PDF titled "Acta de la junta"
    Then the response status is 201
    And the meeting has a document titled "Acta de la junta" uploaded by them

    Examples:
      | phase    |
      | draft    |
      | current  |
      | historic |

  Scenario: The stored file is removed when the document cannot be saved
    Given a "manager" is logged in
    And the database fails when saving the document
    When they upload a valid PDF titled "Orden del día" while the server fails
    Then the response status is 500
    And the meeting has no documents
    And the upload folder is empty

  Scenario: A partially written file is removed when writing fails
    Given a "manager" is logged in
    And the disk fails while writing the file
    When they upload a valid PDF titled "Orden del día" while the server fails
    Then the response status is 500
    And the meeting has no documents
    And the upload folder is empty

  Scenario: A file without the PDF signature is rejected
    Given a "manager" is logged in
    When they upload a file that is not a PDF titled "Orden del día"
    Then the response status is 422
    And the response detail is "El archivo debe ser un PDF"
    And the meeting has no documents
    And the upload folder is empty

  Scenario: A PDF of exactly 25 MB is accepted
    Given a "manager" is logged in
    When they upload a PDF of exactly 25 MB titled "Orden del día"
    Then the response status is 201

  Scenario: A PDF larger than 25 MB is rejected
    Given a "manager" is logged in
    When they upload a PDF larger than 25 MB titled "Orden del día"
    Then the response status is 413
    And the response detail is "El archivo supera el tamaño máximo de 25 MB"
    And the meeting has no documents
    And the upload folder is empty

  Scenario: The title is required
    Given a "manager" is logged in
    When they upload a valid PDF titled "   "
    Then the response status is 422
    And the meeting has no documents

  Scenario: Documents can only be uploaded to an existing meeting
    Given a "manager" is logged in
    When they upload a valid PDF titled "Orden del día" to a meeting that does not exist
    Then the response status is 404
    And the response detail is "Junta no encontrada"

  Scenario: A user without a management role cannot upload documents
    Given a "user" is logged in
    When they upload a valid PDF titled "Orden del día"
    Then the response status is 403
    And the meeting has no documents

  Scenario: An anonymous visitor cannot upload documents
    When an anonymous visitor uploads a valid PDF titled "Orden del día"
    Then the response status is 401
    And the meeting has no documents
