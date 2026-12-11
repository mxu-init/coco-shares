Feature: Board of directors

  Background:
    Given the board has a member "Isabel Romero Pardo" appointed on 2015-06-29

  Scenario Outline: Any logged in user lists the board members
    Given a "<role>" is logged in
    When the board members are listed
    Then the response status is 200
    And the listed board members are "Isabel Romero Pardo"

    Examples:
      | role    |
      | admin   |
      | manager |
      | user    |

  Scenario: Board members are listed by first appointment
    Given the board has a member "Fernando Álvarez Soto" appointed on 1991-06-22
    And a "user" is logged in
    When the board members are listed
    Then the listed board members are "Fernando Álvarez Soto, Isabel Romero Pardo"

  Scenario: A visitor cannot list the board members
    Given nobody is logged in
    When the board members are listed
    Then the response status is 401

  Scenario Outline: Admin and manager create a board member
    Given a "<role>" is logged in
    When a board member "Miguel Torres Blanco" is created as "Consejero" appointed on 2026-03-26 and reelected on <reelected>
    Then the response status is 201
    And the board has 2 members

    Examples:
      | role    | reelected  |
      | admin   | 2026-03-26 |
      | manager | none       |

  Scenario: The director type is optional and free text
    Given a "manager" is logged in
    When a board member is created with the body:
      """
      {"full_name": "Raquel Domínguez León", "position": "Secretaria", "director_type": "No consejera", "first_appointed_at": "2025-06-27"}
      """
    Then the response status is 201
    And the created board member has the director type "No consejera"

  Scenario Outline: Required fields are validated on creation
    Given a "admin" is logged in
    When a board member is created with the body:
      """
      <body>
      """
    Then the response status is 422
    And the response detail is "Los datos enviados no son válidos"
    And the invalid field is "<field>"
    And the board has 1 members

    Examples:
      | body                                                                                 | field              |
      | {"position": "Consejero", "first_appointed_at": "2020-01-01"}                        | full_name          |
      | {"full_name": "  ", "position": "Consejero", "first_appointed_at": "2020-01-01"}     | full_name          |
      | {"full_name": "Ana Ruiz", "first_appointed_at": "2020-01-01"}                        | position           |
      | {"full_name": "Ana Ruiz", "position": "Consejera"}                                   | first_appointed_at |
      | {"full_name": "Ana Ruiz", "position": "Consejera", "first_appointed_at": "no-date"}  | first_appointed_at |

  Scenario: The last reelection cannot be before the first appointment
    Given a "admin" is logged in
    When a board member "Miguel Torres Blanco" is created as "Consejero" appointed on 2026-03-26 and reelected on 2026-03-25
    Then the response status is 422
    And the error message is "La última reelección no puede ser anterior al primer nombramiento"
    And the board has 1 members

  Scenario Outline: Only admin and manager can create board members
    Given <who> is logged in
    When a board member "Miguel Torres Blanco" is created as "Consejero" appointed on 2026-03-26 and reelected on none
    Then the response status is <status>
    And the board has 1 members

    Examples:
      | who      | status |
      | a "user" | 403    |
      | nobody   | 401    |

  Scenario: A manager edits a board member
    Given a "manager" is logged in
    When the board member is edited with the body:
      """
      {"position": "Vicepresidenta", "last_reelected_at": "2021-04-05"}
      """
    Then the response status is 200
    And the board member has the position "Vicepresidenta" and was reelected on 2021-04-05

  Scenario: The last reelection can be removed
    Given the board member was reelected on 2021-04-05
    And a "admin" is logged in
    When the board member is edited with the body:
      """
      {"last_reelected_at": null}
      """
    Then the response status is 200
    And the board member has no reelection date

  Scenario: An edition cannot leave the reelection before the appointment
    Given the board member was reelected on 2021-04-05
    And a "admin" is logged in
    When the board member is edited with the body:
      """
      {"first_appointed_at": "2022-01-01"}
      """
    Then the response status is 422
    And the error message is "La última reelección no puede ser anterior al primer nombramiento"

  Scenario: A required field cannot be emptied on edition
    Given a "admin" is logged in
    When the board member is edited with the body:
      """
      {"full_name": null}
      """
    Then the response status is 422
    And the invalid field is "full_name"

  Scenario: A user cannot edit a board member
    Given a "user" is logged in
    When the board member is edited with the body:
      """
      {"position": "Presidenta"}
      """
    Then the response status is 403

  Scenario: An unknown board member cannot be edited
    Given a "admin" is logged in
    When the board member with id 999999 is edited
    Then the response status is 404
    And the response detail is "Consejero no encontrado"

  Scenario Outline: Admin and manager delete a board member
    Given a "<role>" is logged in
    When the board member is deleted
    Then the response status is 204
    And the board has 0 members

    Examples:
      | role    |
      | admin   |
      | manager |

  Scenario Outline: Only admin and manager can delete board members
    Given <who> is logged in
    When the board member is deleted
    Then the response status is <status>
    And the board has 1 members

    Examples:
      | who      | status |
      | a "user" | 403    |
      | nobody   | 401    |

  Scenario: An unknown board member cannot be deleted
    Given a "manager" is logged in
    When the board member with id 999999 is deleted
    Then the response status is 404
    And the response detail is "Consejero no encontrado"
