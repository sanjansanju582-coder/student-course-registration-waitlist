# Project Report: Student Course Registration and Waitlist System

**Course Outcome Mapping:** CO1, CO2, CO4  
**Language:** C (ISO C11) + Companion Interactive Web Visualizer (`ElectiveFlow`)  
**Source File:** `course_registration.c`

---

## 1. Problem Statement & Objectives

Design a modular, menu-driven C application to manage student registrations for elective courses. Each course maintains a unique Course ID, course name, enrolment capacity, a confirmed list of registered students, and a waiting list for overflow requests.

### Objectives
- Apply **structures**, **pointers**, and **dynamic memory allocation** (`malloc`, `calloc`, `realloc`, `free`) to manage courses, student rosters, and waitlist nodes.
- Use appropriate **linear data structures** (dynamic arrays and a pointer-linked FIFO queue) for registrations and waiting lists.
- Implement **course creation, registration, withdrawal with automatic seat allocation, capacity expansion, multi-key search, and course-wise reporting**.
- Handle **normal, boundary, invalid, overflow, underflow, and empty-structure** conditions cleanly.

---

## 2. Data Structure Selection & Justification

This system uses a **hybrid linear data-structure design** combining **two dynamic arrays** and **a pointer-based singly-linked FIFO queue** inside nested C structures:

| Structure | Representation in C | Purpose | Justification |
| :--- | :--- | :--- | :--- |
| `Student` | `typedef struct { char usn[20]; char name[64]; }` | Stores student identity | Groups fixed-size metadata cleanly into a single value record. |
| `CourseSystem.courses` | Dynamic array (`Course *courses`) resized via `realloc()` | Holds an arbitrary number of elective courses | Unknown course count at compile time; contiguous layout gives fast iteration and doubles capacity amortizing reallocation cost to O(1). |
| `Course.registered` | Dynamic array (`Student *registered`) allocated via `calloc()` | Stores confirmed students up to `capacity` | Capacity is known when each course is added; O(1) indexed seat lookup and exact memory usage without wasting unused static slots. |
| `Course.waitlist` | Pointer-linked FIFO queue (`WaitlistNode *front, *rear; int size;`) | Stores overflow registration requests | First-Come-First-Served (FCFS) fairness strictly requires FIFO semantics. Linked nodes avoid fixed waitlist caps and give O(1) `enqueue` (at `rear`) and O(1) `dequeue` (at `front`) with zero shifting overhead. |

### Why Not Alternatives?
- **Static 2D arrays:** Wastes memory for small electives, cannot add courses beyond a hard limit, and caps waiting-list length arbitrarily.
- **Stack (LIFO) for waiting list:** Unfair — would promote the *latest* applicant instead of the *earliest* waiting student.
- **Single fixed array for both roster & waitlist:** Blurs capacity boundaries and requires O(n) shifts for every dequeue from the front.

---

## 3. Overflow, Underflow, Empty-Structure & Validation Handling

| Condition | Category | Handling in `course_registration.c` |
| :--- | :--- | :--- |
| Course count reaches `arrayCapacity` | Dynamic array overflow | Automatically doubles `arrayCapacity` using `realloc()` and verifies pointer != `NULL` before updating. |
| Confirmed roster reaches `capacity` | Seat capacity overflow | Redirects registration seamlessly into the FIFO `WaitlistQueue` via `enqueue()`. |
| `dequeue()` called on empty queue | Queue underflow | `isQueueEmpty()` check returns `0`; leaves pointers `front = rear = NULL` safely. |
| Display/report when no courses exist | Empty structure | Displays `"No elective courses available."` without dereferencing null pointers. |
| Course has 0 confirmed or 0 waitlisted | Empty structure | Prints `(None)` / `(Empty)` clearly per section. |
| Duplicate Course ID (case-insensitive) | Domain constraint | Normalized with `toUpperStr()` and rejected with error message. |
| Duplicate USN in same course | Domain constraint | Checks both `registered[]` and `waitlist` queue; blocks duplicate confirmation or duplicate waitlist entry. |
| Non-numeric menu/capacity input | Invalid input | `readInt()` uses `strtol()` and verifies the entire trimmed string parsed cleanly. |
| Empty or whitespace-only fields | Invalid input | `trimWhitespace()` strips leading/trailing whitespace and rejects empty strings. |
| Capacity ≤ 0 or > `MAX_COURSE_CAPACITY` (500) | Boundary / invalid | Rejected before calling `calloc()` / `realloc()` to prevent zero or runaway allocations. |
| `malloc` / `calloc` / `realloc` returns `NULL` | Allocation failure | Prints error to `stderr`/console and preserves existing valid state without leaking or corrupting pointers. |
| Program exit | Memory cleanup | `freeSystem()` frees every `Course.registered`, every `WaitlistNode`, and `sys->courses`. |

---

## 4. Algorithms

### Algorithm 1: `addCourse(sys, id, name, capacity)`
1. Normalize `id` to uppercase and trim whitespace.
2. Validate `id` and `name` are non-empty, and `1 <= capacity <= MAX_COURSE_CAPACITY`.
3. Search `sys->courses[0..count-1]`; if `id` exists, report error and return `0`.
4. If `sys->count == sys->arrayCapacity`, double `newCap = sys->arrayCapacity * 2` and call `realloc(sys->courses, newCap * sizeof(Course))`. Abort safely if `NULL`.
5. Populate `courseId`, `courseName`, `capacity`, `registeredCount = 0`.
6. Allocate `c->registered = calloc(capacity, sizeof(Student))`; call `initQueue(&c->waitlist)`.
7. Increment `sys->count` and return `1`.

### Algorithm 2: `registerStudent(sys, courseId, usn, name)`
1. Normalize `courseId` and `usn` to uppercase; validate course exists and fields are non-empty.
2. If `usn` exists in `c->registered[]`, report already CONFIRMED and return.
3. If `usn` exists in `c->waitlist`, report already WAITLISTED with position and return.
4. If `c->registeredCount < c->capacity`:
   - Append student at `c->registered[c->registeredCount++]`.
   - Print confirmation with seat number.
5. Else (course full):
   - Allocate a `WaitlistNode`, link at `waitlist.rear`, increment `waitlist.size`.
   - Print waitlisted status with queue position.

### Algorithm 3: `withdrawStudent(sys, courseId, usn)`
1. Normalize `courseId` and `usn`; locate course `c`.
2. Search `c->registered[]` for `usn`:
   - **If found at index `rIdx`:**
     - Shift `c->registered[i] = c->registered[i+1]` for `i = rIdx` to `registeredCount - 2`; decrement `registeredCount`.
     - While `dequeue(&c->waitlist, &promoted)` succeeds:
       - If `promoted.usn` is not already in `c->registered[]`, insert at `c->registered[registeredCount++]`, report **AUTO-PROMOTED**, and stop.
     - If queue empty, report released seat and updated vacant count.
   - **Else search `c->waitlist`:**
     - If found, unlink node (`prev->next = curr->next`, update `front`/`rear` as needed), `free(curr)`, decrement `size`, and confirm waitlist removal.
   - **Else:** report student not found in course.

### Algorithm 4: `expandCourseCapacity(sys, courseId, extraSeats)`
1. Validate course exists, `extraSeats > 0`, and `capacity + extraSeats <= MAX_COURSE_CAPACITY`.
2. Call `realloc(c->registered, newCap * sizeof(Student))`; abort safely on `NULL`.
3. Update `c->capacity = newCap`.
4. While `c->registeredCount < c->capacity` and waitlist is non-empty, dequeue the front eligible student and insert into `c->registered[]`.

### Algorithm 5: `searchByUSN(sys, usn)` & `searchByCourseId(sys, courseId)`
- **By USN:** Scan every course; check `registered[]` (report seat index) or `waitlist` queue (report FIFO position `#k`). Print not-found notice if none match.
- **By Course ID:** Find course index; display capacity, confirmed count, waitlisted count, vacant seats, full confirmed array, and ordered FIFO queue.

---

## 5. System Architecture & Flowcharts

```mermaid
flowchart TD
    A["CourseSystem (Heap)"] --> B["Course *courses (Dynamic Array, realloc doubling)"]
    B --> C["Course: CS301"]
    C --> D["Student *registered (calloc, O(1) index)"]
    C --> E["WaitlistQueue (Linked FIFO)"]
    E --> F["front -> Node #1 -> Node #2 -> NULL <- rear"]
```

```mermaid
flowchart TD
    Start(["registerStudent(courseId, usn, name)"]) --> Find{"Course exists & fields valid?"}
    Find -- No --> Err["Print error & return"]
    Find -- Yes --> Dup{"USN in registered[] OR waitlist?"}
    Dup -- Yes --> Block["Block duplicate & report status"]
    Dup -- No --> Cap{"registeredCount < capacity?"}
    Cap -- Yes --> Ins["Insert into registered[count++] (CONFIRMED)"]
    Cap -- No --> Enq["enqueue() at waitlist.rear (WAITLISTED)"]
    Ins --> Done(["End"])
    Enq --> Done
    Err --> Done
    Block --> Done
```

```mermaid
flowchart TD
    WStart(["withdrawStudent(courseId, usn)"]) --> WFind{"In registered[]?"}
    WFind -- Yes --> Shift["Remove & shift array left; count--"]
    Shift --> QCheck{"Waitlist non-empty?"}
    QCheck -- Yes --> Deq["dequeue() front eligible student"]
    Deq --> Prom["Insert into registered[count++] (AUTO-PROMOTED)"]
    QCheck -- No --> Vac["Seat released (vacant++)"]
    WFind -- No --> WQueue{"In waitlist?"}
    WQueue -- Yes --> Unlink["Unlink node & free() (confirmed unchanged)"]
    WQueue -- No --> WErr["Report not found"]
```

---

## 6. Test Cases (Normal, Boundary, Invalid, Overflow/Underflow)

| ID | Category | Operation & Input | Expected Behavior |
| :--- | :--- | :--- | :--- |
| TC01 | Normal | Add unique course `CS305`, `"Distributed Systems"`, cap `2` | Added cleanly; dynamic array resized from 4 to 8 via `realloc()`. |
| TC02 | Normal | Register `1BM24CS010` into `CS303` (2/4 full) | Confirmed immediately at Seat #3; vacant becomes `1`. |
| TC03 | Overflow | Register `1BM24CS011` into `CS301` (3/3 full, Q=2) | Redirected to FIFO Waitlist at Position #3. |
| TC04 | Normal | Withdraw confirmed `1BM24CS001` from `CS301` (Q: Meera #1, Kabir #2) | `1BM24CS001` removed; array left-shifted; **Meera Iyer** auto-promoted to Seat #3; Kabir shifts to #1. |
| TC05 | Normal | Withdraw waitlisted `1BM24CS005` (Kabir) from `CS301` | Removed from queue; confirmed seats remain unchanged (3/3). |
| TC06 | Normal | Search by USN `1BM24CS002` (Diya Nair) | Displays both `CS301` (CONFIRMED) and `CS302` (CONFIRMED). |
| TC07 | Normal | Search by Course ID `CS302` | Shows capacity `2`, confirmed `2`, waitlist `1` (`1BM24CS007`), vacant `0`. |
| TC08 | Boundary | Expand `CS302` capacity by `+1` seat (`realloc`) | Capacity becomes `3`; **Vikram Menon** auto-promoted from Waitlist #1 to Seat #3; vacant `0`. |
| TC09 | Boundary | Add course with capacity `0` or `-3` or `999` | Rejected with range error (`1` to `500`); no allocation performed. |
| TC10 | Boundary | Register final vacant seat in `CS304` (capacity `3`, 3rd student) | Confirmed at Seat #3 (`3/3`), vacant `0`; next request will waitlist. |
| TC11 | Invalid | Add duplicate Course ID `cs301` (lowercase) | Normalized to `CS301` and rejected as duplicate. |
| TC12 | Invalid | Register duplicate USN `1BM24CS002` into `CS301` (confirmed) | Blocked as already CONFIRMED. |
| TC13 | Invalid | Register duplicate USN `1BM24CS004` into `CS301` (waitlisted) | Blocked as already WAITLISTED at `#1`. |
| TC14 | Invalid | Whitespace-only name `"   "` or non-numeric choice `"abc"` | Trimmed / rejected cleanly without infinite loop or crash. |
| TC15 | Underflow | Withdraw confirmed student when waitlist is empty (`CS303`) | `dequeue()` returns `0`; seat released cleanly (vacant increases). |
| TC16 | Empty | Display report & search USN on empty system (after freeing all) | Displays clean empty-structure messages with zero null-pointer dereference. |

---

## 7. Expected Sample CLI Output (Illustrative Transcript)

> **Note:** A C compiler (`gcc`/`clang`) was not installed in this environment, so the transcript below is an illustrative walkthrough matching the exact `printf` messages in `course_registration.c`.

```text
==============================================
 Student Course Registration & Waitlist System
==============================================
1. Add Elective Course
2. Display All Courses & Capacities
3. Register Student
4. Withdraw Student (Auto-Promote Waitlist)
5. Search by Student USN
6. Search by Course ID
7. Course-wise Confirmed / Waitlist / Vacant Report
8. Expand Course Capacity (realloc + Auto-Promote)
0. Exit (Free All Dynamic Memory)
Enter choice: 2

Course ID  | Course Name                  | Capacity | Confirmed | Waitlist | Vacant
------------------------------------------------------------------------------------
CS301      | Cloud Computing              |        3 |         3 |        2 |      0
CS302      | Machine Learning Foundations |        2 |         2 |        1 |      0
CS303      | Cybersecurity Essentials     |        4 |         2 |        0 |      2
CS304      | Embedded Systems & IoT       |        3 |         0 |        0 |      3

Enter choice: 3
Course ID: CS301
Student USN: 1BM24CS011
Student Name: Nikhil Rao
FULL [WAITLISTED]: Nikhil Rao (1BM24CS011) added to CS301 waitlist at position #3.

Enter choice: 4
Course ID: CS301
Student USN to withdraw: 1BM24CS001
WITHDRAWN: Aarav Sharma (1BM24CS001) removed from CS301.
AUTO-PROMOTED: Meera Iyer (1BM24CS004) moved from Waitlist -> Confirmed Seat #3 in CS301.

Enter choice: 8
Course ID: CS302
Additional seats to add: 1
EXPANDED: CS302 capacity increased to 3 seats via realloc().
  AUTO-PROMOTED: Vikram Menon (1BM24CS007) -> Seat #3.

Enter choice: 0
All dynamic memory freed. Goodbye!
```

---

## 8. How This Goes Beyond a Prescribed Lab Experiment

Rather than renaming a standalone static-queue exercise, this project integrates **multiple cooperating dynamic structures** to solve a real academic registration workflow:
1. **Two-tier dynamic memory management:** Top-level `Course *` array doubles via `realloc()`, while each course independently allocates/expands its own `Student *` roster and pointer-linked `WaitlistQueue`.
2. **Cross-structure atomic transition:** Withdrawal from the confirmed dynamic array automatically triggers an eligibility-checked `dequeue()` from the linked queue and promotes the next waiting student.
3. **Domain invariants:** Case-insensitive unique Course IDs, cross-structure duplicate USN blocking (confirmed + waitlisted), middle/front/rear waitlist removal, and capacity expansion with cascading promotions.
4. **Companion interactive visualizer (`ElectiveFlow`):** Lets evaluators inspect simulated heap addresses, run all 16 test cases live, export CSV reports, and print a complete submission packet.

---

## 9. How to Compile & Run

```bash
gcc -Wall -Wextra -std=c11 course_registration.c -o course_registration
./course_registration
```
