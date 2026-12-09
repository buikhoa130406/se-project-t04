# Requirements–Test Traceability

The matrix traces the submitted PA2 requirements to PA3 design references and the PA4 test designs. Coverage refers to a planned verification. Execution and observed results belong to PA5.

Coverage inventory: 32 functional requirements, 9 non-functional requirements, 16 business rules, 13 Must use cases and 39 acceptance criteria. The four suites contain 218 distinct case IDs and 20 detailed specifications.

### Source evidence

| Test suite | Test design | Case list and specifications | Source commit | Approval on source |
| --- | --- | --- | --- | --- |
| Account and Facility Discovery | [Design](https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-design/account-discovery.md) | [Cases](https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md) | `6dd3b8c` | [buikhoa130406](https://github.com/buikhoa130406/se-project-t04/pull/58#pullrequestreview-6203312021), [nmt1206](https://github.com/buikhoa130406/se-project-t04/pull/58#pullrequestreview-6204403149) |
| Booking and Hold | [Design](https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-design/booking.md) | [Cases](https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md) | `cca984c` | [buikhoa130406](https://github.com/buikhoa130406/se-project-t04/pull/55#pullrequestreview-6203615959), [Lysivi2005](https://github.com/buikhoa130406/se-project-t04/pull/55#pullrequestreview-6204350157) |
| Owner Management and Schedule | [Design](https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-design/owner-management.md) | [Cases](https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md) | `3efc835` | [buikhoa130406](https://github.com/buikhoa130406/se-project-t04/pull/52#pullrequestreview-6201294480), [nmt1206](https://github.com/buikhoa130406/se-project-t04/pull/52#pullrequestreview-6204458263) |
| System and Acceptance | [Design](https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-design/system-acceptance.md) | [Cases](https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md) | `010c2e0` | [Lysivi2005](https://github.com/buikhoa130406/se-project-t04/pull/56#pullrequestreview-6200256902), [nmt1206](https://github.com/buikhoa130406/se-project-t04/pull/56#pullrequestreview-6204417454) |

Reference baselines: [submitted PA2](https://github.com/buikhoa130406/se-project-t04/blob/main/pa/PA2/T04-PA2-SoftwareRequirementsSpecification.docx), [submitted PA3](https://github.com/buikhoa130406/se-project-t04/blob/main/pa/PA3/T04-PA3-SoftwareDesign.docx), [PA3 traceability](https://github.com/buikhoa130406/se-project-t04/blob/92f478fca94dd94fc18a0e1eca35232dcd5169d8/docs/design/traceability.md) and [Test Plan](https://github.com/buikhoa130406/se-project-t04/blob/44c46709d9d4f73ed125beedde7746e90338f6df/docs/test/test-plan.md).

## Functional requirements

| PA2 ID | PA2 use cases | PA2 screens | PA3 design references | PA4 evidence | Covered by design? |
| --- | --- | --- | --- | --- | --- |
| FR-01 | UC-01, UC-02, UC-05 | SC-01, SC-02, SC-05, SC-06 | ASR-G4, C4-CMP, UI-03, UI-04, UI-06, CLS-01, SEQ-01, DB-TBL-01, API-AUTH | [TC-001], [TC-002], [TC-009], [TC-012], [TC-013], [TC-017], [TC-114], [TC-154], [TC-242], [TC-243], [TC-303], [TC-306], [TC-307] | Yes |
| FR-02 | UC-07, UC-08 | SC-07, SC-08 | ASR-G4, UI-09, UI-10, CLS-05, SEQ-03, API-BOOK | [TC-149], [TC-153], [TC-162], [TC-306] | Yes |
| FR-03 | UC-09, UC-10, UC-11, UC-12, UC-13 | SC-09, SC-10, SC-11, SC-12 | ASR-G4, DM-ENT-02, C4-CMP, UI-13, CLS-02, SEQ-04, SEQ-05, DB-TBL-04, API-AUTH, API-OWN | [TC-208], [TC-240], [TC-241], [TC-247], [TC-278], [TC-279], [TC-280], [TC-308], [TC-309] | Yes |
| FR-04 | UC-03 | SC-03 | ASR-G7, C4-CMP, UI-01, UI-02, CLS-02, DB-TBL-02, DB-TBL-04, API-FAC | [TC-040], [TC-041], [TC-042], [TC-045], [TC-046], [TC-060], [TC-246], [TC-301], [TC-304] | Yes |
| FR-05 | UC-03 | SC-03 | ASR-G7, DM-ENT-04, UI-02, CLS-02, DB-TBL-03, DB-TBL-05, API-FAC | [TC-043], [TC-044], [TC-046], [TC-301], [TC-304] | Yes |
| FR-06 | UC-04 | SC-04 | DM-ENT-02/03, UI-05, CLS-03, DB-TBL-07, API-FAC | [TC-050], [TC-055], [TC-246], [TC-301], [TC-305] | Yes |
| FR-07 | UC-04 | SC-04 | DM-ENT-06, UI-05, CLS-03, DB-TBL-08, DB-TBL-11, API-FAC, API-HOLD | [TC-050], [TC-053], [TC-214], [TC-301], [TC-305] | Yes |
| FR-08 | UC-04 | SC-04 | DM-ENT-07, STM-02, UI-06, API-FAC | [TC-050], [TC-051], [TC-052], [TC-054], [TC-061], [TC-104], [TC-301], [TC-302], [TC-305], [TC-311] | Yes |
| FR-09 | UC-05 | SC-05, SC-06 | ASR-G3, DM-INV-01/02, UI-06, CLS-05, SEQ-01, DB-TBL-11, API-HOLD | [TC-101], [TC-102], [TC-103], [TC-105], [TC-106], [TC-107], [TC-108], [TC-301], [TC-310] | Yes |
| FR-10 | UC-05, UC-13 | SC-05, SC-06, SC-12 | ASR-G3, DM-INV-05, STM-01, UI-07, CLS-04, SEQ-01, SEQ-05, DB-TBL-09, API-HOLD | [TC-101], [TC-102], [TC-121], [TC-301] | Yes |
| FR-11 | UC-06, UC-13 | SC-06, SC-12 | ASR-G1, STM-01, UI-07, CLS-04, SEQ-02, SEQ-05, DB-TBL-10, API-BOOK | [TC-125], [TC-126], [TC-128], [TC-129], [TC-130], [TC-134], [TC-170], [TC-261], [TC-301], [TC-313], [TC-327] | Yes |
| FR-12 | UC-06, UC-13 | SC-06, SC-12 | DM-INV-06, STM-03, UI-07/08, CLS-05, SEQ-02, SEQ-05, DB-TBL-10, API-BOOK | [TC-125], [TC-131], [TC-148], [TC-170], [TC-301] | Yes |
| FR-13 | UC-05 | SC-05, SC-06 | ASR-G1/G3, DM-INV-03/05, UI-06, CLS-04, CLS-08, SEQ-01, DB-TBL-11, API-01, API-HOLD | [TC-105], [TC-115], [TC-116], [TC-118], [TC-311], [TC-312] | Yes |
| FR-14 | UC-06 | SC-06 | ASR-G2, ARC-MAP, STM-01, UI-07, CLS-04, SEQ-02, SEQ-02B, DB-TBL-09, API-HOLD | [TC-124], [TC-127], [TC-130], [TC-137], [TC-139], [TC-141], [TC-142], [TC-143], [TC-146], [TC-147], [TC-313], [TC-314], [TC-315], [TC-317] | Yes |
| FR-15 | UC-06, UC-07 | SC-06, SC-07 | STM-03, UI-08/09, CLS-05, SEQ-02, API-BOOK | [TC-125], [TC-150], [TC-151], [TC-152], [TC-156] | Yes |
| FR-16 | UC-07, UC-08 | SC-07, SC-08 | STM-03, UI-09/10, CLS-05, SEQ-03, DB-TBL-10, DB-TBL-11, API-BOOK | [TC-149], [TC-150], [TC-151], [TC-152], [TC-156], [TC-302], [TC-306] | Yes |
| FR-17 | UC-09, UC-12 | SC-09, SC-10, SC-11 | DM-ENT-02/03, C4-CMP, UI-13, CLS-02, CLS-03, SEQ-04B, DB-TBL-04, DB-TBL-07, API-OWN | [TC-201], [TC-202], [TC-203], [TC-204], [TC-205], [TC-206], [TC-207], [TC-219], [TC-234], [TC-239], [TC-309], [TC-324] | Yes |
| FR-18 | UC-12 | SC-11 | ASR-G6, DM-ENT-05, STM-02, UI-14, CLS-02, SEQ-04B, DB-TBL-06, API-OWN | [TC-216], [TC-217], [TC-218], [TC-231], [TC-235], [TC-272], [TC-324] | Yes |
| FR-19 | UC-10 | SC-10 | DM-ENT-06, UI-13, CLS-03, DB-TBL-08, API-OWN | [TC-152], [TC-210], [TC-211], [TC-212], [TC-213], [TC-214], [TC-215], [TC-271], [TC-324] | Yes |
| FR-20 | UC-11 | SC-11 | ASR-G6, STM-02, UI-14, CLS-06, SEQ-04, DB-TBL-11, API-OWN | [TC-220], [TC-221], [TC-222], [TC-229], [TC-230], [TC-238], [TC-302], [TC-322] | Yes |
| FR-21 | UC-13 | SC-12 | ASR-G5, DM-ENT-09, UI-15, CLS-05, CLS-08, SEQ-05, DB-TBL-09, DB-TBL-10, API-OWN | [TC-123], [TC-250], [TC-251], [TC-254], [TC-257], [TC-258], [TC-262], [TC-263], [TC-319] | Yes |
| FR-22 | UC-11, UC-12, UC-13 | SC-11, SC-12 | ASR-G5, DM-INV-08, STM-02, C4-CMP, CLS-06, SEQ-04, SEQ-05, SEQ-04B, DB-TBL-11, API-OWN | [TC-165], [TC-230], [TC-256], [TC-259], [TC-264], [TC-265], [TC-270], [TC-302], [TC-311], [TC-319] | Yes |
| FR-23 | UC-02, UC-05 | SC-02, SC-05, SC-06 | ASR-G4, UI-03, UI-06, SEQ-01 | [TC-018], [TC-019], [TC-114], [TC-301] | Yes |
| FR-24 | UC-01, UC-02 | SC-01, SC-02 | ASR-G4, C4-CMP, UI-03/04, CLS-01, DB-TBL-01, API-AUTH | [TC-001], [TC-002], [TC-003], [TC-004], [TC-005], [TC-006], [TC-007], [TC-008], [TC-010], [TC-011], [TC-012], [TC-014], [TC-020], [TC-021], [TC-301], [TC-303] | Yes |
| FR-25 | UC-06 | SC-06 | ASR-G2, ARC-MAP, STM-01, UI-07, CLS-04, SEQ-02B, DB-TBL-09, API-HOLD | [TC-140], [TC-141], [TC-316] | Yes |
| FR-26 | UC-06 | SC-06 | ASR-G2, STM-01, UI-07, SEQ-02B, API-HOLD, DB-REL; authenticated presence heartbeat and expiry fallback | [TC-144], [TC-145], [TC-146], [TC-147], [TC-317] | Yes |
| FR-27 | UC-05, UC-13 | SC-05, SC-06, SC-12 | ASR-G3, STM-01, UI-06/15, CLS-08, SEQ-01, SEQ-05, API-HOLD, API-OWN | [TC-110], [TC-111], [TC-112], [TC-113], [TC-250], [TC-253], [TC-263], [TC-318], [TC-319] | Yes |
| FR-28 | UC-08 | SC-08 | ASR-G6, STM-03, UI-10, CLS-05, SEQ-03, DB-TBL-10, API-BOOK | [TC-157], [TC-158], [TC-159], [TC-160], [TC-161], [TC-163], [TC-164], [TC-165], [TC-166], [TC-167], [TC-168], [TC-169], [TC-320], [TC-321] | Yes |
| FR-29 | UC-11, UC-12 | SC-11 | ASR-G6, DM-INV-07, STM-02/03, UI-14, CLS-08, SEQ-04, SEQ-04B, DB-TBL-07, DB-TBL-10, API-OWN | [TC-219], [TC-223], [TC-224], [TC-225], [TC-226], [TC-227], [TC-228], [TC-229], [TC-233], [TC-235], [TC-236], [TC-237], [TC-248], [TC-249], [TC-277], [TC-302], [TC-322], [TC-323], [TC-324] | Yes |
| FR-30 | UC-07, UC-11, UC-12 | SC-07, SC-11 | ASR-G6, DM-ENT-12, ARC-MAP, UI-11/14, CLS-07, SEQ-04, SEQ-04B, DB-TBL-10, DB-TBL-12, API-NTF, API-OWN | [TC-156], [TC-225], [TC-235], [TC-236], [TC-275], [TC-276], [TC-302], [TC-325] | Yes |
| FR-31 | UC-06 | SC-06 | ASR-G2, STM-01, UI-07, SEQ-02, SEQ-02B, DB-TBL-09, API-01, API-HOLD | [TC-135], [TC-136], [TC-301], [TC-313], [TC-316] | Yes |
| FR-32 | UC-05 | SC-05, SC-06 | ASR-G3, STM-01, UI-06, CLS-08, SEQ-01, API-HOLD | [TC-109], [TC-115], [TC-117], [TC-171], [TC-311] | Yes |

## Non-functional requirements

| PA2 ID | PA2 use cases | PA2 screens | PA3 design references | PA4 evidence | Covered by design? |
| --- | --- | --- | --- | --- | --- |
| NFR-01 | UC-01 through UC-13 | SC-01 through SC-12 | ASR-G8, C4-CNT, UI-ACC-01 | [AC-01–AC-39 × four browser/device configurations](https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md#L37) | Yes |
| NFR-02 | UC-05, UC-06, UC-13 | SC-05, SC-06, SC-12 | ASR-G1, DM-INV-03/08, PAT-04, CLS-08, SEQ-01, SEQ-02, SEQ-05, DB-TBL-11, DB-CON-01, DB-ATOM | [TC-118], [TC-119], [TC-123], [TC-132], [TC-133], [TC-312] | Yes |
| NFR-03 | UC-06, UC-13 | SC-06, SC-12 | ASR-G2, ARC-MAP, STM-01, PAT-05, UI-07, CLS-04, SEQ-02, SEQ-02B, SEQ-05; measurement pending, DB-BV-03, DB-Q07, API-HOLD | [TC-126], [TC-127], [TC-133], [TC-137], [TC-138], [TC-139], [TC-140], [TC-148], [TC-313], [TC-314], [TC-316], [TC-317] | Yes |
| NFR-04 | UC-02, UC-08, UC-09, UC-10, UC-11, UC-12, UC-13 | SC-02, SC-08, SC-09, SC-10, SC-11, SC-12 | ASR-G4, C4-CMP, PRI-05, CLS-01, SEQ-03, SEQ-04, SEQ-05, API-01, API-OWN | [TC-013], [TC-017], [TC-128], [TC-153], [TC-162], [TC-240], [TC-241], [TC-242], [TC-243], [TC-244], [TC-245], [TC-246], [TC-247], [TC-254], [TC-278], [TC-279], [TC-280], [TC-307], [TC-308], [TC-327] | Yes |
| NFR-05 | UC-01, UC-02 | SC-01, SC-02 | ASR-G9, DM-ENT-01, C4-CMP, CLS-01, DB-TBL-01, API-AUTH | [TC-011], [TC-020], [TC-022] | Yes |
| NFR-06 | UC-03, UC-04 | SC-03, SC-04 | ASR-G7, ARC-MAP, UI-02/06; measurement pending, DB-Q01, DB-Q03 | [TC-060], [TC-061] | Yes |
| NFR-07 | UC-03, UC-05, UC-06 | SC-03, SC-05, SC-06 | ASR-G7, UI-FLOW-01, UI-ACC-01; measurement pending | [TC-326] | Yes |
| NFR-08 | UC-04, UC-10, UC-11, UC-12, UC-13 | SC-04, SC-10, SC-11, SC-12 | ASR-G5, STM-02, UI-06/14/15, SEQ-04, SEQ-05, DB-Q03 | [TC-264], [TC-270], [TC-271], [TC-272], [TC-302], [TC-319], [TC-324] | Yes |
| NFR-09 | UC-07, UC-11, UC-12 | SC-07, SC-11 | ASR-G9, DM-ENT-12, C4-CMP, UI-11, CLS-07, SEQ-04, DB-TBL-12, API-NTF | [TC-236], [TC-275], [TC-276], [TC-302], [TC-325] | Yes |

## Business rules

| PA2 ID | PA2 use cases | PA2 screens | PA3 design references | PA4 evidence | Covered by design? |
| --- | --- | --- | --- | --- | --- |
| BR-01 | UC-06 | SC-06 | ASR-G2, STM-01, UI-07, CLS-04, SEQ-02, SEQ-02B, DB-TBL-09, DB-BV-02, API-HOLD | [TC-126], [TC-127], [TC-136], [TC-313] | Yes |
| BR-02 | UC-05 | SC-05, SC-06 | DM-INV-03/08, STM-02, UI-06, CLS-04, SEQ-01, DB-TBL-11, DB-CON-01 | [TC-103], [TC-104] | Yes |
| BR-03 | UC-04, UC-05, UC-13 | SC-04, SC-05, SC-06, SC-12 | DM-INV-01/02, STM-01, UI-06, CLS-05, SEQ-01, SEQ-05, DB-TBL-11, DB-BV-01, API-HOLD | [TC-059], [TC-102], [TC-105], [TC-106], [TC-170], [TC-255], [TC-260], [TC-301], [TC-310] | Yes |
| BR-04 | UC-05 | SC-05, SC-06 | ASR-G3/G4, DM-INV-05, UI-06/07, SEQ-01 | [TC-101], [TC-103], [TC-301] | Yes |
| BR-05 | UC-05 | SC-05, SC-06 | ASR-G3, DM-INV-05, PAT-04, UI-06, CLS-08, SEQ-01, DB-ATOM | [TC-115], [TC-116], [TC-117], [TC-311] | Yes |
| BR-06 | UC-06 | SC-06 | DM-INV-06, STM-01/03, UI-07, SEQ-02, DB-CON-07 | [TC-125], [TC-170] | Yes |
| BR-07 | UC-06 | SC-06 | ASR-G2, STM-01, UI-07, SEQ-02B, DB-TBL-09, DB-BV-02 | [TC-127], [TC-137], [TC-142], [TC-144], [TC-313], [TC-314], [TC-315], [TC-316], [TC-317] | Yes |
| BR-08 | UC-05, UC-13 | SC-05, SC-06, SC-12 | ASR-G3, STM-01, UI-06/15, CLS-08, SEQ-01, SEQ-05, DB-BV-04 | [TC-110], [TC-111], [TC-253], [TC-263], [TC-318], [TC-319] | Yes |
| BR-09 | UC-08 | SC-08 | ASR-G6, STM-03, UI-10, CLS-05, SEQ-03, DB-BV-05, API-BOOK | [TC-157], [TC-158], [TC-160], [TC-161], [TC-320], [TC-321] | Yes |
| BR-10 | UC-09, UC-10, UC-11, UC-12, UC-13 | SC-09, SC-10, SC-11, SC-12 | ASR-G4, DM-ENT-02, UI-13, CLS-02, SEQ-04, SEQ-05, DB-TBL-04, DB-BV-10, API-OWN | [TC-059], [TC-208], [TC-240], [TC-308], [TC-309] | Yes |
| BR-11 | UC-11, UC-12 | SC-11 | ASR-G6, STM-02/03, UI-14, CLS-06, SEQ-04, SEQ-04B, DB-BV-07, DB-BV-08 | [TC-226], [TC-228], [TC-302], [TC-322], [TC-323] | Yes |
| BR-12 | UC-11 | SC-11 | ASR-G6, DM-ENT-11, STM-02, UI-14, CLS-06, SEQ-04, DB-BV-06 | [TC-220], [TC-221], [TC-229], [TC-322] | Yes |
| BR-13 | UC-11, UC-13 | SC-11, SC-12 | ASR-G5, DM-INV-08, C4-CMP, UI-15, CLS-06, SEQ-04, SEQ-05, DB-TBL-11, DB-CON-01, API-OWN | [TC-123], [TC-257], [TC-258], [TC-259], [TC-265], [TC-319] | Yes |
| BR-14 | UC-01, UC-02, UC-03, UC-04, UC-05 | SC-01, SC-02, SC-03, SC-04, SC-05, SC-06 | ASR-G4, UI-03/06, SEQ-01 | [TC-001], [TC-018], [TC-040], [TC-050], [TC-058], [TC-114] | Yes |
| BR-15 | UC-06 | SC-06 | CON-05, SEQ-02; no payment flow in this design | [TC-102], [TC-125] | Yes |
| BR-16 | UC-07, UC-11, UC-12 | SC-07, SC-11 | ASR-G9, DM-ENT-12, C4-CMP, UI-11, CLS-07, SEQ-04, DB-TBL-12, API-NTF | [TC-275], [TC-276], [TC-302], [TC-325] | Yes |

## Must use cases

| UC | PA2 use case | PA4 cases | Covered by design? |
| --- | --- | --- | --- |
| UC-01 | Register an account | [TC-001], [TC-002], [TC-003], [TC-004], [TC-005], [TC-006], [TC-007], [TC-008], [TC-009], [TC-010], [TC-011], [TC-020], [TC-021], [TC-022], [TC-303] | Yes |
| UC-02 | Sign in | [TC-011], [TC-012], [TC-013], [TC-014], [TC-015], [TC-016], [TC-017], [TC-018], [TC-019], [TC-020], [TC-021], [TC-022], [TC-114], [TC-301], [TC-307] | Yes |
| UC-03 | Search and filter facilities | [TC-040], [TC-041], [TC-042], [TC-043], [TC-044], [TC-045], [TC-046], [TC-047], [TC-048], [TC-049], [TC-060], [TC-301], [TC-304], [TC-326] | Yes |
| UC-04 | View facility details and court availability | [TC-050], [TC-051], [TC-052], [TC-053], [TC-054], [TC-055], [TC-056], [TC-057], [TC-058], [TC-059], [TC-061], [TC-301], [TC-302], [TC-305], [TC-308], [TC-310], [TC-311], [TC-319], [TC-324] | Yes |
| UC-05 | Select courts and proceed to a hold | [TC-018], [TC-101], [TC-102], [TC-103], [TC-104], [TC-105], [TC-106], [TC-107], [TC-108], [TC-109], [TC-110], [TC-111], [TC-112], [TC-113], [TC-114], [TC-115], [TC-116], [TC-117], [TC-118], [TC-119], [TC-120], [TC-121], [TC-122], [TC-123], [TC-124], [TC-171], [TC-172], [TC-301], [TC-310], [TC-311], [TC-312], [TC-318], [TC-326] | Yes |
| UC-06 | Confirm booking | [TC-113], [TC-118], [TC-124], [TC-125], [TC-126], [TC-127], [TC-128], [TC-129], [TC-130], [TC-131], [TC-132], [TC-133], [TC-134], [TC-135], [TC-136], [TC-137], [TC-138], [TC-139], [TC-140], [TC-141], [TC-142], [TC-143], [TC-144], [TC-145], [TC-146], [TC-147], [TC-148], [TC-170], [TC-301], [TC-313], [TC-314], [TC-315], [TC-316], [TC-317], [TC-326], [TC-327] | Yes |
| UC-07 | View bookings and notifications | [TC-149], [TC-150], [TC-151], [TC-152], [TC-153], [TC-154], [TC-155], [TC-156], [TC-276], [TC-302], [TC-306], [TC-325] | Yes |
| UC-08 | Cancel a booking | [TC-157], [TC-158], [TC-159], [TC-160], [TC-161], [TC-162], [TC-163], [TC-164], [TC-165], [TC-166], [TC-167], [TC-168], [TC-169], [TC-320], [TC-321] | Yes |
| UC-09 | Create and update a facility | [TC-201], [TC-202], [TC-203], [TC-204], [TC-205], [TC-206], [TC-207], [TC-208], [TC-239], [TC-240], [TC-242], [TC-243], [TC-278], [TC-279], [TC-307], [TC-308], [TC-309], [TC-324] | Yes |
| UC-10 | Update prices | [TC-209], [TC-210], [TC-211], [TC-212], [TC-213], [TC-214], [TC-244], [TC-271], [TC-307], [TC-308], [TC-324] | Yes |
| UC-11 | Mark time slots as unavailable | [TC-167], [TC-220], [TC-221], [TC-222], [TC-223], [TC-224], [TC-225], [TC-226], [TC-227], [TC-230], [TC-232], [TC-233], [TC-237], [TC-238], [TC-241], [TC-248], [TC-249], [TC-270], [TC-276], [TC-277], [TC-280], [TC-302], [TC-307], [TC-308], [TC-311], [TC-322], [TC-323], [TC-325] | Yes |
| UC-12 | Change operating hours or delete a court | [TC-167], [TC-216], [TC-217], [TC-218], [TC-219], [TC-231], [TC-232], [TC-233], [TC-234], [TC-235], [TC-236], [TC-237], [TC-247], [TC-248], [TC-249], [TC-272], [TC-280], [TC-307], [TC-308], [TC-322], [TC-323], [TC-324] | Yes |
| UC-13 | Enter an in-person booking | [TC-123], [TC-245], [TC-250], [TC-251], [TC-252], [TC-254], [TC-255], [TC-256], [TC-257], [TC-258], [TC-259], [TC-260], [TC-261], [TC-262], [TC-266], [TC-307], [TC-308], [TC-319] | Yes |

## Acceptance criteria

The System and Acceptance suite is the primary E2E evidence. Module cases provide focused verification of branches, data and boundaries.

| AC | PA2 functional requirements | Acceptance case(s) | Additional module cases | Covered by design? |
| --- | --- | --- | --- | --- |
| AC-01 | FR-04, FR-05, FR-06, FR-08 | [TC-301] | [TC-040], [TC-043], [TC-050] | Yes |
| AC-02 | FR-23 | [TC-301] | [TC-018], [TC-019], [TC-114] | Yes |
| AC-03 | FR-23, FR-24 | [TC-301] | [TC-018] | Yes |
| AC-04 | FR-24 | [TC-303] | [TC-001], [TC-020], [TC-021] | Yes |
| AC-05 | FR-01, FR-02 | [TC-306] | [TC-149] | Yes |
| AC-06 | FR-01 | [TC-307] | [TC-242], [TC-243] | Yes |
| AC-07 | FR-03 | [TC-308] | [TC-240], [TC-241], [TC-244], [TC-245], [TC-246], [TC-247], [TC-254], [TC-278], [TC-279], [TC-280] | Yes |
| AC-08 | FR-03, FR-17 | [TC-309] | [TC-208] | Yes |
| AC-09 | FR-04 | [TC-304] | [TC-040], [TC-041] | Yes |
| AC-10 | FR-05 | [TC-304] | [TC-043], [TC-044] | Yes |
| AC-11 | FR-06, FR-07, FR-08 | [TC-305] | [TC-050], [TC-051], [TC-053] | Yes |
| AC-12 | FR-09 | [TC-301] | [TC-103] | Yes |
| AC-13 | FR-09 | [TC-301] | [TC-102], [TC-170] | Yes |
| AC-14 | FR-09 | [TC-310] | [TC-106] | Yes |
| AC-15 | FR-10 | [TC-301] | [TC-101], [TC-102] | Yes |
| AC-16 | FR-08, FR-10 | [TC-301] | [TC-104] | Yes |
| AC-17 | FR-13 | [TC-311] | [TC-115] | Yes |
| AC-18 | FR-13 | [TC-312] | [TC-118] | Yes |
| AC-19 | FR-11, FR-12, FR-15 | [TC-301] | [TC-125] | Yes |
| AC-20 | FR-14 | [TC-313], [TC-314] | [TC-127], [TC-137], [TC-139] | Yes |
| AC-21 | FR-14 | [TC-315] | [TC-142], [TC-143] | Yes |
| AC-22 | FR-25 | [TC-316] | [TC-140] | Yes |
| AC-23 | FR-26 | [TC-317] | [TC-144], [TC-146], [TC-147] | Yes |
| AC-24 | FR-27 | [TC-318] | [TC-110], [TC-111] | Yes |
| AC-25 | FR-21, FR-27 | [TC-319] | [TC-250] | Yes |
| AC-26 | FR-28 | [TC-320] | [TC-157], [TC-158] | Yes |
| AC-27 | FR-28 | [TC-321] | [TC-161] | Yes |
| AC-28 | FR-29, FR-30 | [TC-302] | [TC-225] | Yes |
| AC-29 | FR-29 | [TC-322] | [TC-226], [TC-228] | Yes |
| AC-30 | FR-29 | [TC-323] | [TC-223], [TC-224], [TC-277] | Yes |
| AC-31 | FR-20 | [TC-322] | [TC-221] | Yes |
| AC-32 | FR-30 | [TC-302], [TC-325] | [TC-156], [TC-225], [TC-275] | Yes |
| AC-33 | FR-21, FR-22 | [TC-319] | [TC-123], [TC-257], [TC-258], [TC-264] | Yes |
| AC-34 | FR-17, FR-18, FR-19 | [TC-324] | [TC-201], [TC-205], [TC-206], [TC-210], [TC-214], [TC-218], [TC-219], [TC-231], [TC-235], [TC-239], [TC-271], [TC-272] | Yes |
| AC-35 | FR-11, FR-14 | [TC-313] | [TC-127], [TC-130] | Yes |
| AC-36 | FR-11 | [TC-327] | [TC-128] | Yes |
| AC-37 | FR-13, FR-32 | [TC-311] | [TC-115], [TC-117], [TC-171] | Yes |
| AC-38 | FR-31 | [TC-301] | [TC-135] | Yes |
| AC-39 | FR-31 | [TC-313] | [TC-136] | Yes |

## Coverage notes

- NFR-01 uses the [AC-01–AC-39 × four browser/device configurations](https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md#L37). Each of its 156 cells is planned. Real Safari evidence is required for the corresponding compatibility conclusion.
- NFR-06 uses [TC-060] and [TC-061]: 100 requests per endpoint at 50 concurrent users, with P95 evaluated independently.
- BR-15 is checked within the supported hold and confirmation flow by [TC-102] and [TC-125]. The design excludes initiating online payment or taking deposits.
- [TC-238] supplements FR-20/UC-11 via its invalid block alignment variant. [TC-242] and [TC-243] support FR-01/UC-09 via the owner role denial path; [TC-276] supplies channel-absence evidence for FR-30/BR-16.
- The case catalog contains every linked TC. The Account contribution from [PR #59](https://github.com/buikhoa130406/se-project-t04/pull/59) (`6d0c1d9`) was incorporated into the Account and Facility Discovery baseline in [PR #58](https://github.com/buikhoa130406/se-project-t04/pull/58) (`6dd3b8c`).

[TC-001]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L14
[TC-002]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L15
[TC-003]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L16
[TC-004]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L17
[TC-005]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L18
[TC-006]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L19
[TC-007]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L20
[TC-008]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L21
[TC-009]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L22
[TC-010]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L23
[TC-011]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L24
[TC-012]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L30
[TC-013]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L31
[TC-014]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L32
[TC-015]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L33
[TC-016]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L34
[TC-017]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L35
[TC-018]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L36
[TC-019]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L37
[TC-020]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L38
[TC-021]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L39
[TC-022]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L40
[TC-040]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L50
[TC-041]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L51
[TC-042]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L52
[TC-043]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L53
[TC-044]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L54
[TC-045]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L55
[TC-046]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L56
[TC-047]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L57
[TC-048]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L58
[TC-049]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L59
[TC-050]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L65
[TC-051]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L66
[TC-052]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L67
[TC-053]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L68
[TC-054]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L69
[TC-055]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L70
[TC-056]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L71
[TC-057]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L72
[TC-058]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L73
[TC-059]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L74
[TC-060]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L80
[TC-061]: https://github.com/buikhoa130406/se-project-t04/blob/6dd3b8cdcb88276dba397232dd861ce860981170/docs/test/test-cases/account-discovery.md#L81
[TC-101]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L22
[TC-102]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L23
[TC-103]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L24
[TC-104]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L25
[TC-105]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L26
[TC-106]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L27
[TC-107]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L28
[TC-108]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L29
[TC-109]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L30
[TC-110]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L31
[TC-111]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L32
[TC-112]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L33
[TC-113]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L34
[TC-114]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L35
[TC-115]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L36
[TC-116]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L37
[TC-117]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L38
[TC-118]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L39
[TC-119]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L40
[TC-120]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L41
[TC-121]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L42
[TC-122]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L43
[TC-123]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L44
[TC-124]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L45
[TC-125]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L53
[TC-126]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L54
[TC-127]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L55
[TC-128]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L56
[TC-129]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L57
[TC-130]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L58
[TC-131]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L59
[TC-132]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L60
[TC-133]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L61
[TC-134]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L62
[TC-135]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L63
[TC-136]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L64
[TC-137]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L65
[TC-138]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L66
[TC-139]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L67
[TC-140]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L68
[TC-141]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L69
[TC-142]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L70
[TC-143]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L71
[TC-144]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L72
[TC-145]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L73
[TC-146]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L74
[TC-147]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L75
[TC-148]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L76
[TC-149]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L83
[TC-150]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L84
[TC-151]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L85
[TC-152]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L86
[TC-153]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L87
[TC-154]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L88
[TC-155]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L89
[TC-156]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L90
[TC-157]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L98
[TC-158]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L99
[TC-159]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L100
[TC-160]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L101
[TC-161]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L102
[TC-162]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L103
[TC-163]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L104
[TC-164]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L105
[TC-165]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L106
[TC-166]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L107
[TC-167]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L108
[TC-168]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L109
[TC-169]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L110
[TC-170]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L77
[TC-171]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L46
[TC-172]: https://github.com/buikhoa130406/se-project-t04/blob/cca984ce0d0d24202726238da5dd6ee62a8d4f32/docs/test/test-cases/booking.md#L47
[TC-201]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L14
[TC-202]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L15
[TC-203]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L16
[TC-204]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L17
[TC-205]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L18
[TC-206]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L19
[TC-207]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L20
[TC-208]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L21
[TC-209]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L28
[TC-210]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L29
[TC-211]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L30
[TC-212]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L31
[TC-213]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L32
[TC-214]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L33
[TC-215]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L34
[TC-216]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L35
[TC-217]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L36
[TC-218]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L37
[TC-219]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L38
[TC-220]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L44
[TC-221]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L45
[TC-222]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L46
[TC-223]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L47
[TC-224]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L48
[TC-225]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L49
[TC-226]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L50
[TC-227]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L51
[TC-228]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L52
[TC-229]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L53
[TC-230]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L54
[TC-231]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L55
[TC-232]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L56
[TC-233]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L57
[TC-234]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L58
[TC-235]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L59
[TC-236]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L60
[TC-237]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L61
[TC-238]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L62
[TC-239]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L22
[TC-240]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L71
[TC-241]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L72
[TC-242]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L73
[TC-243]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L74
[TC-244]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L75
[TC-245]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L76
[TC-246]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L77
[TC-247]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L78
[TC-248]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L63
[TC-249]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L64
[TC-250]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L87
[TC-251]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L88
[TC-252]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L89
[TC-253]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L90
[TC-254]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L91
[TC-255]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L92
[TC-256]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L93
[TC-257]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L94
[TC-258]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L95
[TC-259]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L96
[TC-260]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L97
[TC-261]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L98
[TC-262]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L99
[TC-263]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L100
[TC-264]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L101
[TC-265]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L102
[TC-266]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L103
[TC-270]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L109
[TC-271]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L110
[TC-272]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L111
[TC-275]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L112
[TC-276]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L113
[TC-277]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L65
[TC-278]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L79
[TC-279]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L80
[TC-280]: https://github.com/buikhoa130406/se-project-t04/blob/3efc8358c08bf8b58c6b7a496b203b67d29ccb97/docs/test/test-cases/owner-management.md#L81
[TC-301]: https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md#L9
[TC-302]: https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md#L10
[TC-303]: https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md#L11
[TC-304]: https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md#L12
[TC-305]: https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md#L13
[TC-306]: https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md#L14
[TC-307]: https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md#L15
[TC-308]: https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md#L16
[TC-309]: https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md#L17
[TC-310]: https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md#L18
[TC-311]: https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md#L19
[TC-312]: https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md#L20
[TC-313]: https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md#L21
[TC-314]: https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md#L22
[TC-315]: https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md#L23
[TC-316]: https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md#L24
[TC-317]: https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md#L25
[TC-318]: https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md#L26
[TC-319]: https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md#L27
[TC-320]: https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md#L28
[TC-321]: https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md#L29
[TC-322]: https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md#L30
[TC-323]: https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md#L31
[TC-324]: https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md#L32
[TC-325]: https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md#L33
[TC-326]: https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md#L34
[TC-327]: https://github.com/buikhoa130406/se-project-t04/blob/010c2e0e8fd6f9623126f09466827453df2c84e9/docs/test/test-cases/system-acceptance.md#L35
