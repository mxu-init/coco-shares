Feature: Meeting creation

  Scenario: A manager creates a draft meeting
    When a manager creates a meeting with both calls
    Then the response status is 201
    And the meeting is created as a draft with both calls

  Scenario: A meeting without first call is rejected
    When a manager creates a meeting without first call
    Then the response status is 422
    And the response detail is "Los datos enviados no son válidos"

  Scenario: A second call before the first call is rejected
    When a manager creates a meeting with the second call before the first call
    Then the response status is 422
    And the response detail is "Los datos enviados no son válidos"

  Scenario: A shareholder cannot create a meeting
    When a user creates a meeting with both calls
    Then the response status is 403

  Scenario: The default texts are preloaded
    Given the default meeting texts exist
    When a manager creates a meeting without texts
    Then the response status is 201
    And the meeting has the default texts

  Scenario: A manager gets the default texts for a new meeting
    Given the default meeting texts exist
    When a manager requests the default meeting texts
    Then the response status is 200
    And the meeting has the default texts

  Scenario: A shareholder cannot get the default meeting texts
    When a user requests the default meeting texts
    Then the response status is 403

  Scenario: A first call in the past is rejected
    When a manager creates a meeting with the first call in the past
    Then the response status is 422
    And the response detail is "Los datos enviados no son válidos"
