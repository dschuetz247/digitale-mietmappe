## ADDED Requirements

### Requirement: Limit how sign-in codes can be guessed and requested
The system SHALL accept at most five attempts against a sign-in code. Once five attempts have been made, the code SHALL be refused even when correct, until a new code replaces it. Attempts arriving at the same moment SHALL count exactly as attempts made one after another.

The system SHALL NOT issue a new code for an address while an unexpired code for that address was issued less than 60 seconds ago, whether or not that code is locked. Such a request SHALL receive the same response as a request that sent a code, and the earlier code SHALL remain valid. A code that has been used SHALL NOT hold up a new one.

The system SHALL refuse more than five code requests from one client IP address within ten minutes, whichever addresses they name.

No refusal under this requirement SHALL reveal whether an address is known. A locked code SHALL be refused exactly as an invalid, expired or already-used code is. Only the per-client refusal SHALL say that there were too many requests, because it depends on the caller and never on the address.

Because the service does not say why a code was refused, the application SHALL keep its own count: after its fifth failed attempt at a code it SHALL say the code is locked and offer a new one, and after each request it SHALL hold back requesting another for 60 seconds, showing the time remaining.

These limits SHALL add no state beyond the short-lived sign-in code. What they need SHALL be kept with the code and discarded with it, and the service SHALL NOT keep any record of client IP addresses or of past requests.

#### Scenario: Five wrong attempts lock the code
- **WHEN** five wrong codes have been entered against a code
- **THEN** the correct code is refused afterwards, exactly as an invalid code is

#### Scenario: The fifth attempt can still succeed
- **WHEN** four wrong codes have been entered against a code and the correct one is entered next
- **THEN** the tenant is signed in

#### Scenario: Simultaneous guesses count the same
- **WHEN** many attempts against one code arrive at the same moment
- **THEN** no more than five of them are compared against the code

#### Scenario: The tenant is told to request a new code
- **WHEN** the application's fifth attempt at a code fails
- **THEN** it says the code is locked and offers to request a new one

#### Scenario: A second request inside a minute
- **WHEN** a code is requested for an address that was sent one less than 60 seconds ago
- **THEN** no new code is sent, the response is the same as when one is, and the earlier code still works

#### Scenario: A lock cannot be reset at once
- **WHEN** a code is locked and it was issued less than 60 seconds ago
- **THEN** a request for a new code for that address sends nothing

#### Scenario: A new code after the wait
- **WHEN** 60 seconds have passed since a code was issued and a new one is requested
- **THEN** a new code is sent with all five attempts, and the earlier code no longer works

#### Scenario: A used code does not hold up the next
- **WHEN** a tenant has signed in with a code and a new code is requested for the same address straight away
- **THEN** a new code is sent

#### Scenario: The application holds back its own request
- **WHEN** a tenant has just requested a code
- **THEN** requesting another is unavailable for 60 seconds, and the application shows how long remains

#### Scenario: Many addresses from one client
- **WHEN** one client requests codes for six different addresses within ten minutes
- **THEN** the sixth request is refused, and the application says there were too many requests and to try again later

#### Scenario: Nothing is kept beyond the code
- **WHEN** the service's store is inspected after any of these limits has applied
- **THEN** it holds short-lived sign-in codes and reminder preferences only, and no record of client IP addresses or past requests
