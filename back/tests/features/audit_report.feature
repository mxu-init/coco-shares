Feature: Audit reports

  Background:
    Given an audit report of 2023 signed by "Laura Méndez Ruiz" is stored

  Scenario Outline: Any logged in user lists the audit reports
    Given a "<role>" is logged in
    When the audit reports are listed
    Then the response status is 200
    And the listed fiscal years are "2023"

    Examples:
      | role    |
      | admin   |
      | manager |
      | user    |

  Scenario: Audit reports are listed from the newest fiscal year
    Given an audit report of 2021 signed by "Pedro Gil Sanz" is stored
    And an audit report of 2024 signed by "Laura Méndez Ruiz" is stored
    And a "user" is logged in
    When the audit reports are listed
    Then the listed fiscal years are "2024, 2023, 2021"

  Scenario: A visitor cannot list the audit reports
    Given nobody is logged in
    When the audit reports are listed
    Then the response status is 401

  Scenario Outline: Admin and manager upload an audit report
    Given a "<role>" is logged in
    When an audit report of 2024 signed by "Ana Ruiz Vega" is uploaded
    Then the response status is 201
    And there are 2 audit reports
    And the audit report of 2024 is signed by "Ana Ruiz Vega" and stored in the upload folder

    Examples:
      | role    |
      | admin   |
      | manager |

  Scenario: A shareholder cannot upload an audit report
    Given a "user" is logged in
    When an audit report of 2024 signed by "Ana Ruiz Vega" is uploaded
    Then the response status is 403
    And there are 1 audit reports

  Scenario: A file without the PDF signature is rejected
    Given a "manager" is logged in
    When an audit report of 2024 is uploaded with a file that is not a PDF
    Then the response status is 422
    And the response detail is "El archivo debe ser un PDF"
    And there are 1 audit reports
    And only the stored audit report file is in the upload folder

  Scenario: A PDF of exactly 25 MB is accepted
    Given a "manager" is logged in
    When an audit report of 2024 is uploaded with a PDF of exactly 25 MB
    Then the response status is 201

  Scenario: A PDF larger than 25 MB is rejected
    Given a "manager" is logged in
    When an audit report of 2024 is uploaded with a PDF larger than 25 MB
    Then the response status is 413
    And the response detail is "El archivo supera el tamaño máximo de 25 MB"
    And there are 1 audit reports
    And only the stored audit report file is in the upload folder

  Scenario: The fiscal year cannot be later than the current year
    Given a "manager" is logged in
    When an audit report of next year signed by "Ana Ruiz Vega" is uploaded
    Then the response status is 422
    And the response detail is "El ejercicio no puede ser posterior al año actual"
    And there are 1 audit reports

  Scenario Outline: Invalid fields are rejected on upload
    Given a "admin" is logged in
    When an audit report is uploaded with the fiscal year "<fiscal_year>" and the auditor "<auditor_name>"
    Then the response status is 422
    And the response detail is "Los datos enviados no son válidos"
    And the invalid field is "<field>"
    And there are 1 audit reports

    Examples:
      | fiscal_year | auditor_name  | field        |
      | 1899        | Ana Ruiz Vega | fiscal_year  |
      | dos mil     | Ana Ruiz Vega | fiscal_year  |
      | 2024        |               | auditor_name |

  Scenario: The PDF is required on upload
    Given a "admin" is logged in
    When an audit report of 2024 signed by "Ana Ruiz Vega" is uploaded without a file
    Then the response status is 422
    And the invalid field is "file"

  Scenario Outline: Admin and manager edit the fiscal year and the auditor
    Given a "<role>" is logged in
    When the audit report is edited to 2022 signed by "Marta León Gil"
    Then the response status is 200
    And the audit report of 2022 is signed by "Marta León Gil" and stored in the upload folder

    Examples:
      | role    |
      | admin   |
      | manager |

  Scenario: Replacing the PDF removes the previous file
    Given a "manager" is logged in
    When the PDF of the audit report is replaced
    Then the response status is 200
    And the audit report keeps its fiscal year and auditor
    And only the new PDF is in the upload folder

  Scenario: A replacement that is not a PDF keeps the previous file
    Given a "manager" is logged in
    When the PDF of the audit report is replaced with a file that is not a PDF
    Then the response status is 422
    And only the stored audit report file is in the upload folder

  Scenario: A shareholder cannot edit an audit report
    Given a "user" is logged in
    When the audit report is edited to 2022 signed by "Marta León Gil"
    Then the response status is 403
    And the audit report keeps its fiscal year and auditor

  Scenario: Editing an audit report that does not exist
    Given a "manager" is logged in
    When the audit report with id 999999 is edited
    Then the response status is 404
    And the response detail is "Informe de auditoría no encontrado"

  Scenario Outline: Admin and manager delete an audit report and its file
    Given a "<role>" is logged in
    When the audit report is deleted
    Then the response status is 204
    And there are 0 audit reports
    And the upload folder is empty

    Examples:
      | role    |
      | admin   |
      | manager |

  Scenario: A shareholder cannot delete an audit report
    Given a "user" is logged in
    When the audit report is deleted
    Then the response status is 403
    And there are 1 audit reports

  Scenario: Deleting an audit report that does not exist
    Given a "admin" is logged in
    When the audit report with id 999999 is deleted
    Then the response status is 404
    And the response detail is "Informe de auditoría no encontrado"

  Scenario: Any logged in user downloads the PDF of an audit report
    Given a "user" is logged in
    When the PDF of the audit report is downloaded
    Then the response status is 200
    And the downloaded file is the stored PDF named "Informe de auditoría 2023.pdf"

  Scenario: Downloading the PDF of an audit report that does not exist
    Given a "user" is logged in
    When the PDF of the audit report with id 999999 is downloaded
    Then the response status is 404
    And the response detail is "Informe de auditoría no encontrado"

  Scenario: A visitor cannot download the PDF of an audit report
    Given nobody is logged in
    When the PDF of the audit report is downloaded
    Then the response status is 401
