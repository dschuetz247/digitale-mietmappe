# measurements Specification

## Purpose

Records the room conditions and the tenant's own airing, as numbers rather than prose, because a series read at comparable times is what answers a "you caused it" argument.

## Requirements

### Requirement: Record a temperature and humidity reading as validated numbers
The system SHALL let a tenant record a temperature (−20 to 60°C, one decimal) and a humidity (0–100%, integer) against a named room as a `measurement` entry, **as validated numeric fields rather than free text**, and SHALL reject values outside those ranges naming the offending field. The entry's free-text field remains available for context.

The reason for keeping these structured while every other kind uses free text is that the series has to be readable as data: one reading proves nothing, and an adviser or an expert reads the sequence, not the prose around it.

#### Scenario: A reading inside range
- **WHEN** a tenant records 18.5°C and 72% for "bedroom"
- **THEN** both are stored as numbers against that room and appear as values, not prose, in the case file

#### Scenario: A reading outside range
- **WHEN** a tenant enters a humidity of 140%
- **THEN** the save is refused and the message names the field

### Requirement: Log a ventilation event as validated values
The system SHALL let a tenant record a ventilation event with a room and a duration in minutes (1–240) as a `ventilation` entry, also as validated fields, evidencing the tenant's own conduct.

#### Scenario: Logging an airing
- **WHEN** a tenant records airing the bedroom for 15 minutes
- **THEN** the room and duration are stored as values and a duration outside 1–240 is refused
