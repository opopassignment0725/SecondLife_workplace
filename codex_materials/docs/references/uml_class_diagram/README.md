# UML Class Diagram — assessment baseline

## User-provided briefing
c) UML Class Diagram
1. ONE (1) Class Diagram for the entire system.
2. You may use reverse engineering to do the Class Diagram based on the ERD. (i.e. Do ERD first then only do Class Diagram.)
3. Must have complete Attributes for every Class. (May refer to ERD.)

## Reference slides
cls-073.png through cls-086.png are preserved copies of the existing local lecture-page images. They include the class symbol, associations, multiplicity and association-class examples supplied in the conversation, plus adjacent class-diagram pages. These are lecture-page copies, not claimed to be byte-identical copies of the uploaded screenshots.

## Drawing requirements
- One system-wide diagram with all 19 entity classes and every data-dictionary attribute.
- Follow the three-compartment class symbol: name, attributes, operations. The supplied briefing does not mandate invented methods; examples permit an empty operations compartment.
- Use association lines with meaningful labels and endpoint multiplicities reflecting business rules.
- Association-name reading direction is distinct from navigability and inheritance.
- Junction entities may be individual classes connected to both participating classes, as illustrated by Person–Borrow–Book.
- Do not invent inheritance, aggregation or composition simply to include extra symbols.
- Resolve attributes and relationships from codex_materials/docs/v1_Project_Plan.md sections 7–8 and codex_materials/docs/v1_Database_Schema.dbml.
- The plan specifies Users–Cart, Orders–Payments and Orders–Deliveries as 1:0..1. DBML lacks corresponding uniqueness declarations; do not silently interpret its foreign keys as proof of these constraints.
- ReportsDisputes subject associations are conditional on case_type.

## Preparation status
Local plan and DBML read on 2026-11-17. No existing class-diagram file was found in codex_materials/docs/diagrams. Await the user's next instruction before producing the final diagram.
