Feature: Document list and download

  Scenario Outline: Any role lists the documents of a published meeting
    Given a published meeting with the document "Orden del día"
    When a "<role>" lists the documents of the meeting
    Then the response status is 200
    And the list only shows the document "Orden del día" with its upload date

    Examples:
      | role    |
      | admin   |
      | manager |
      | user    |

  Scenario Outline: A manager or an admin lists the documents of a draft meeting
    Given a draft meeting with the document "Borrador del acta"
    When a "<role>" lists the documents of the meeting
    Then the response status is 200
    And the list only shows the document "Borrador del acta" with its upload date

    Examples:
      | role    |
      | admin   |
      | manager |

  Scenario: A user cannot list the documents of a draft meeting
    Given a draft meeting with the document "Borrador del acta"
    When a "user" lists the documents of the meeting
    Then the response status is 404
    And the response detail is "Junta no encontrada"

  Scenario Outline: Any role lists the documents of a historic meeting
    Given a historic meeting with the document "Acta de la junta"
    When a "<role>" lists the documents of the meeting
    Then the response status is 200
    And the list only shows the document "Acta de la junta" with its upload date

    Examples:
      | role    |
      | admin   |
      | manager |
      | user    |

  Scenario: The documents of a meeting that does not exist cannot be listed
    When a "user" lists the documents of a meeting that does not exist
    Then the response status is 404
    And the response detail is "Junta no encontrada"

  Scenario: An anonymous visitor cannot list the documents
    Given a published meeting with the document "Orden del día"
    When an anonymous visitor lists the documents of the meeting
    Then the response status is 401
    And the response detail is "No has iniciado sesión"

  Scenario Outline: Any role downloads a document of a published meeting
    Given a published meeting with the document "Orden del día"
    When a "<role>" downloads the document
    Then the response status is 200
    And the response is the stored PDF as a private attachment

    Examples:
      | role    |
      | admin   |
      | manager |
      | user    |

  Scenario Outline: A manager or an admin downloads a document of a draft meeting
    Given a draft meeting with the document "Borrador del acta"
    When a "<role>" downloads the document
    Then the response status is 200
    And the response is the stored PDF as a private attachment

    Examples:
      | role    |
      | admin   |
      | manager |

  Scenario: A user cannot download a document of a draft meeting
    Given a draft meeting with the document "Borrador del acta"
    When a "user" downloads the document
    Then the response status is 404
    And the response detail is "Documento no encontrado"

  Scenario: A user downloads a document of a historic meeting
    Given a historic meeting with the document "Acta de la junta"
    When a "user" downloads the document
    Then the response status is 200
    And the response is the stored PDF as a private attachment

  Scenario: An anonymous visitor cannot download a document
    Given a published meeting with the document "Orden del día"
    When an anonymous visitor downloads the document
    Then the response status is 401
    And the response detail is "No has iniciado sesión"

  Scenario: A document that does not exist cannot be downloaded
    When a "user" downloads a document that does not exist
    Then the response status is 404
    And the response detail is "Documento no encontrado"

  Scenario: A document whose file is missing from the storage cannot be downloaded
    Given a published meeting with a document whose file is missing from the storage
    When a "user" downloads the document
    Then the response status is 404
    And the response detail is "Archivo no encontrado"