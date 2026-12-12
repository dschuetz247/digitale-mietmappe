# interface-language Specification

## Purpose

Fixes what language the interface speaks, how it addresses the tenant, and the number, date and vocabulary conventions that follow — so that every screen reads as one voice, and so the German can be checked by someone who does not read code.

## Requirements

### Requirement: The interface is German, the product record is not
Every string a tenant reads SHALL be German. The product record — the master document, the detail documents and these specifications — SHALL stay English.

The tenants are German and the record is a working document for the people building the product; holding both in one language would cost either the tenant's comprehension or the record's. A screen mixing the two SHALL be treated as a defect rather than a transitional state.

#### Scenario: A screen a tenant reads
- **WHEN** a tenant opens any screen of the application
- **THEN** every label, button, hint, notice and error message on it is German

#### Scenario: Playbook and rule-set text
- **WHEN** a tenant reads a step's label or hint, or an obligation's label
- **THEN** it is German in the neutral register, with any sourced figure and its source intact

#### Scenario: A refusal
- **WHEN** something a tenant entered is refused
- **THEN** the message is German, says why, and comes from the string resource rather than from the store's own wording

#### Scenario: Scaffolding that is not the product
- **WHEN** a prototype or internal tool carries both the interface and notes written for the team
- **THEN** the interface part is German and the team part is English, and the two are visibly separated rather than interleaved

### Requirement: Neither Sie nor du
The interface SHALL address the tenant in neither the formal nor the informal second person. It SHALL use imperative and nominal constructions instead — *Mangel schriftlich melden*, *Thermometer und Hygrometer ablesen*, *Fallakte exportieren*.

*du* sits badly beside the language of the reservation of rights, which is the most formal thing the product asks a tenant to do; *Sie* lengthens every string, and the minimum viewport is 360 px where that costs lines. Where a legal text cannot be expressed without a form of address — the reservation wording is the known case — the exception SHALL be recorded with the string rather than applied silently.

#### Scenario: An instruction to the tenant
- **WHEN** the interface asks the tenant to do something
- **THEN** it is worded as an instruction or a noun phrase, containing neither *Sie* nor *du* in any case form

#### Scenario: A legal wording that resists the neutral form
- **WHEN** a string carrying legal wording cannot be expressed without a form of address
- **THEN** it may use one, and the reason is recorded alongside that string

### Requirement: German number, date and time conventions
Numbers SHALL use the decimal comma, dates SHALL be written `TT.MM.JJJJ`, and times SHALL be given on a 24-hour clock. This SHALL hold in the interface and in the rendered body of the case file, which is read by an adviser.

Stored values are unaffected: timestamps remain ISO 8601 in the machine-readable block, because that block is read by the application rather than by a person.

#### Scenario: A measurement shown to a tenant
- **WHEN** a reading of 18.5 °C is displayed
- **THEN** it reads `18,5 °C`, and the same value in the machine-readable block is unchanged

#### Scenario: A date in the case file
- **WHEN** an entry dated 22 September 2026 at 08:05 appears in the rendered body
- **THEN** it reads `22.09.2026` and `08:05`, while the machine-readable block carries the ISO 8601 timestamp

### Requirement: Every user-facing string is reviewable in one place
The system SHALL hold every user-facing string in a single reviewable resource, organised by screen and readable without reference to the code around it. It SHALL NOT compose a sentence shown to a tenant from separately held fragments.

The German has to be corrected by someone who is not reading the code, and a sentence assembled at runtime cannot be read or corrected as a sentence. This is a constraint on the interface rather than a file-layout preference: it is what makes the language checkable at all.

Versioned content — the playbook's steps and the rule set's labels — SHALL be held in its own versioned file rather than in the string resource, because its version must name its wording. It is reviewed alongside the resource and is bound by every other requirement of this capability.

#### Scenario: Handing the German to a proofreader
- **WHEN** the German is given to someone for correction
- **THEN** it is one resource they can read end to end, and correcting a sentence there changes what the tenant sees without any other edit

#### Scenario: A sentence that varies
- **WHEN** a message varies by count, kind or state
- **THEN** each variant is held as a whole sentence rather than built from parts at display time

#### Scenario: A hint is reworded
- **WHEN** the wording of a playbook step's label or hint changes
- **THEN** `playbookVersion` changes with it
