# ElectiveFlow — Student Course Registration & Waitlist System

A mini-project implementing a **Student Course Registration and Waitlist System** in **ISO C11** (`course_registration.c`) paired with **ElectiveFlow**, an interactive web visualizer and submission hub.

**Course Outcomes:** `CO1` · `CO2` · `CO4`

## What's Included
- **`index.html` / `styles.css` / `app.js`** — Interactive web application featuring:
  - Dashboard & Elective Courses management (unique Course ID validation, dynamic array doubling)
  - Student Registration & Withdrawal with duplicate USN blocking and FIFO auto-promotion preview
  - Search by Student USN or Course ID
  - **Memory & Queue Lab** (live dynamic array slots, simulated heap addresses, pointer-linked FIFO queue, `+1 Seat (realloc)`)
  - Course-wise Confirmed / Waitlist / Vacant Report (CSV export & Print view)
  - **Submission Pack** (Data structure justification, SVG flowchart, algorithms, **16/16 live automated tests**, CLI sample output, PDF print, and direct downloads)
  - **C Source & CO Map** (syntax-highlighted viewer + `.c` download)
- **`course_registration.c`** — Standalone, modular, menu-driven C11 implementation using nested `struct`s, dynamic arrays (`malloc`/`calloc`/`realloc`), pointer-linked FIFO queues, defensive input/boundary checks, and leak-free `freeSystem()` cleanup.
- **`PROJECT_REPORT.md`** — Full brief project report, data structure justification, algorithms, Mermaid flowcharts, test cases, and illustrative CLI sample output.
- **`Student_Course_Registration_Waitlist.pptx`** — 12-slide widescreen presentation deck (also downloadable from the Submission Pack page).
- **`build_ppt.py`** — Script to regenerate the PowerPoint deck if you edit details.

## Compile & Run the C Program
```bash
gcc -Wall -Wextra -std=c11 course_registration.c -o course_registration
./course_registration
```
