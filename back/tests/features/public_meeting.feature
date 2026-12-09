Feature: Public meeting announcement

  Scenario: The current meeting is announced without a session
    Given a published meeting whose calls are still to come
    When the public meeting is requested
    Then the response status is 200
    And the response includes the announcement with its calls

  Scenario: The public announcement hides the private data
    Given a published meeting whose calls are still to come
    When the public meeting is requested
    Then the response status is 200
    And the response does not include documents, legal terms or online links

  Scenario: A draft meeting is not announced
    Given a draft meeting whose calls are still to come
    When the public meeting is requested
    Then the response status is 404

  Scenario: A meeting whose last call has passed is not announced
    Given a published meeting whose calls have already passed
    When the public meeting is requested
    Then the response status is 404

  Scenario: Without a current meeting the informative text is returned
    Given the informative text for when there is no meeting
    When the public meeting is requested
    Then the response status is 404
    And the response detail is "A la fecha de hoy no hay ninguna junta convocada"

  Scenario: Without a current meeting or informative text the default message is returned
    When the public meeting is requested
    Then the response status is 404
    And the response detail is "No hay ninguna junta convocada"

  Scenario: The informative text for when there is no meeting is public
    Given the informative text for when there is no meeting
    When the informative text is requested
    Then the response status is 200
    And the response includes the title and the body of the informative text

  Scenario: Without informative text the default title is returned
    When the informative text is requested
    Then the response status is 200
    And the response includes the default title without body
