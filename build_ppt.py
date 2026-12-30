from pathlib import Path
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.util import Inches, Pt

# Palette matching ElectiveFlow
NAVY = RGBColor(0x0F, 0x17, 0x2A)
NAVY_SOFT = RGBColor(0x1E, 0x29, 0x3B)
COBALT = RGBColor(0x1D, 0x4E, 0xD8)
COBALT_SOFT = RGBColor(0xEF, 0xF6, 0xFF)
COBALT_BORDER = RGBColor(0xBF, 0xDB, 0xFE)
AMBER = RGBColor(0xB4, 0x53, 0x09)
AMBER_SOLID = RGBColor(0xD9, 0x77, 0x06)
AMBER_SOFT = RGBColor(0xFF, 0xFB, 0xEB)
AMBER_BORDER = RGBColor(0xFD, 0xE6, 0x8A)
GREEN = RGBColor(0x04, 0x78, 0x57)
GREEN_SOLID = RGBColor(0x05, 0x96, 0x69)
GREEN_SOFT = RGBColor(0xEC, 0xFD, 0xF5)
GREEN_BORDER = RGBColor(0xA7, 0xF3, 0xD0)
RED = RGBColor(0xB9, 0x1C, 0x1C)
RED_SOFT = RGBColor(0xFE, 0xF2, 0xF2)
RED_BORDER = RGBColor(0xFE, 0xCA, 0xCA)
BG = RGBColor(0xF5, 0xF7, 0xFB)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
BORDER = RGBColor(0xCB, 0xD5, 0xE1)
BORDER_LIGHT = RGBColor(0xE2, 0xE8, 0xF0)
TEXT_MUTED = RGBColor(0x64, 0x74, 0x8B)
TEXT_SEC = RGBColor(0x47, 0x55, 0x69)
LIGHT_CODE = RGBColor(0xE2, 0xE8, 0xF0)
CODE_CYAN = RGBColor(0x67, 0xE8, 0xF9)
CODE_GREEN = RGBColor(0x86, 0xEF, 0xAC)
CODE_AMBER = RGBColor(0xFC, 0xD3, 0x4D)
CODE_BLUE = RGBColor(0x93, 0xC5, 0xFD)

FONT_SANS = "Segoe UI"
FONT_MONO = "Consolas"

SLIDE_W = Inches(13.333)
SLIDE_H = Inches(7.5)


def set_bg(slide, color):
    bg = slide.background
    fill = bg.fill
    fill.solid()
    fill.fore_color.rgb = color


def add_rect(slide, x, y, w, h, fill_color=WHITE, border_color=None, border_pt=1.0, rounded=False):
    shape_type = MSO_SHAPE.ROUNDED_RECTANGLE if rounded else MSO_SHAPE.RECTANGLE
    s = slide.shapes.add_shape(shape_type, x, y, w, h)
    if rounded:
        s.adjustments[0] = 0.06
    s.fill.solid()
    s.fill.fore_color.rgb = fill_color
    if border_color is not None:
        s.line.color.rgb = border_color
        s.line.width = Pt(border_pt)
    else:
        s.line.fill.background()
    s.shadow.inherit = False
    return s


def add_text(slide, x, y, w, h, text, size=14, color=NAVY, bold=False, italic=False,
             font_name=FONT_SANS, align=PP_ALIGN.LEFT, valign=MSO_ANCHOR.TOP, line_spacing=1.18):
    tb = slide.shapes.add_textbox(x, y, w, h)
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = Inches(0.02)
    tf.margin_right = Inches(0.02)
    tf.margin_top = Inches(0.02)
    tf.margin_bottom = Inches(0.02)
    tf.vertical_anchor = valign
    p = tf.paragraphs[0]
    p.alignment = align
    p.line_spacing = line_spacing
    run = p.add_run()
    run.text = text
    run.font.name = font_name
    run.font.size = Pt(size)
    run.font.color.rgb = color
    run.font.bold = bold
    run.font.italic = italic
    return tb


def add_bullets(slide, x, y, w, h, items, size=12.5, color=TEXT_SEC, space_after=6, bullet_char="▪ "):
    tb = slide.shapes.add_textbox(x, y, w, h)
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = Inches(0.02)
    tf.margin_right = Inches(0.02)
    tf.margin_top = Inches(0.02)
    tf.margin_bottom = Inches(0.02)
    for idx, item in enumerate(items):
        p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
        p.space_after = Pt(space_after)
        p.line_spacing = 1.18
        if isinstance(item, tuple):
            lead, body = item
            r0 = p.add_run()
            r0.text = bullet_char + lead + " "
            r0.font.name = FONT_SANS
            r0.font.size = Pt(size)
            r0.font.bold = True
            r0.font.color.rgb = NAVY
            r1 = p.add_run()
            r1.text = body
            r1.font.name = FONT_SANS
            r1.font.size = Pt(size)
            r1.font.color.rgb = color
        else:
            r = p.add_run()
            r.text = bullet_char + item
            r.font.name = FONT_SANS
            r.font.size = Pt(size)
            r.font.color.rgb = color
    return tb


def add_pill(slide, x, y, w, h, text, fill_color, text_color, size=10, bold=True, mono=False):
    s = add_rect(slide, x, y, w, h, fill_color=fill_color, rounded=True)
    s.adjustments[0] = 0.45
    tf = s.text_frame
    tf.margin_left = Inches(0.04)
    tf.margin_right = Inches(0.04)
    tf.margin_top = Inches(0.01)
    tf.margin_bottom = Inches(0.01)
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run()
    r.text = text
    r.font.name = FONT_MONO if mono else FONT_SANS
    r.font.size = Pt(size)
    r.font.bold = bold
    r.font.color.rgb = text_color
    return s


def add_header(slide, eyebrow, title, subtitle, page_num, total=12):
    set_bg(slide, BG)
    # Thin cobalt top bar
    add_rect(slide, Inches(0), Inches(0), SLIDE_W, Inches(0.07), fill_color=COBALT)
    # Eyebrow
    add_text(slide, Inches(0.65), Inches(0.32), Inches(8), Inches(0.28),
             eyebrow.upper(), size=10, color=COBALT, bold=True, font_name=FONT_MONO)
    # Title
    add_text(slide, Inches(0.65), Inches(0.56), Inches(11.5), Inches(0.55),
             title, size=26, color=NAVY, bold=True)
    # Subtitle
    if subtitle:
        add_text(slide, Inches(0.65), Inches(1.06), Inches(11.5), Inches(0.35),
                 subtitle, size=13, color=TEXT_MUTED)
    # Footer
    add_rect(slide, Inches(0.65), Inches(7.0), Inches(12.03), Inches(0.015), fill_color=BORDER_LIGHT)
    add_text(slide, Inches(0.65), Inches(7.06), Inches(8), Inches(0.3),
             "Student Course Registration & Waitlist System  ·  ISO C11 & ElectiveFlow",
             size=9.5, color=TEXT_MUTED)
    add_text(slide, Inches(11.2), Inches(7.06), Inches(1.48), Inches(0.3),
             f"{page_num} / {total}", size=9.5, color=TEXT_MUTED, bold=True,
             font_name=FONT_MONO, align=PP_ALIGN.RIGHT)


def style_table_cell(cell, text, size=10.5, color=NAVY, bold=False, fill_color=None,
                     font_name=FONT_SANS, align=PP_ALIGN.LEFT):
    cell.vertical_anchor = MSO_ANCHOR.MIDDLE
    cell.margin_left = Inches(0.10)
    cell.margin_right = Inches(0.10)
    cell.margin_top = Inches(0.06)
    cell.margin_bottom = Inches(0.06)
    if fill_color is not None:
        cell.fill.solid()
        cell.fill.fore_color.rgb = fill_color
    tf = cell.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.alignment = align
    p.line_spacing = 1.12
    r = p.add_run()
    r.text = text
    r.font.name = font_name
    r.font.size = Pt(size)
    r.font.bold = bold
    r.font.color.rgb = color


def add_arrow_label(slide, x, y, w, h, text, color=COBALT):
    add_text(slide, x, y, w, h, text, size=18, color=color, bold=True,
             font_name=FONT_MONO, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)


def build_deck(out_path: Path, screenshot_path: Path | None):
    prs = Presentation()
    prs.slide_width = SLIDE_W
    prs.slide_height = SLIDE_H
    blank = prs.slide_layouts[6]

    # ==========================================================
    # SLIDE 1: TITLE SLIDE
    # ==========================================================
    s1 = prs.slides.add_slide(blank)
    set_bg(s1, NAVY)
    # Accent bars
    add_rect(s1, Inches(0), Inches(0), Inches(0.18), SLIDE_H, fill_color=COBALT)
    add_rect(s1, Inches(9.5), Inches(0.9), Inches(3.2), Inches(5.7), fill_color=NAVY_SOFT,
             border_color=RGBColor(0x33, 0x41, 0x55), border_pt=1.0, rounded=True)

    # Decorative struct preview on right card
    add_text(s1, Inches(9.8), Inches(1.22), Inches(2.6), Inches(0.32),
             "DATA STRUCTURES", size=10, color=CODE_BLUE, bold=True, font_name=FONT_MONO)
    add_text(s1, Inches(9.8), Inches(1.62), Inches(2.6), Inches(2.1),
             "struct Course {\n"
             "  char courseId[16];\n"
             "  int capacity;\n"
             "  int registeredCount;\n"
             "  Student *registered;\n"
             "  WaitlistQueue waitlist;\n"
             "};",
             size=11.5, color=LIGHT_CODE, font_name=FONT_MONO, line_spacing=1.35)
    add_rect(s1, Inches(9.8), Inches(3.95), Inches(2.6), Inches(0.02), fill_color=RGBColor(0x33, 0x41, 0x55))
    add_text(s1, Inches(9.8), Inches(4.18), Inches(2.6), Inches(0.3),
             "OPERATIONS", size=10, color=CODE_GREEN, bold=True, font_name=FONT_MONO)
    mini_ops = [
        ("malloc / calloc / realloc", CODE_CYAN),
        ("FIFO enqueue / dequeue", CODE_AMBER),
        ("Auto-promote on withdraw", CODE_GREEN),
        ("Search by USN / Course ID", LIGHT_CODE),
        ("16 / 16 Live Tests Passed", CODE_GREEN),
    ]
    yy = 4.56
    for txt, col in mini_ops:
        add_text(s1, Inches(9.8), Inches(yy), Inches(2.6), Inches(0.3),
                 f"▸  {txt}", size=10.5, color=col, font_name=FONT_MONO)
        yy += 0.36

    # Left title content
    add_pill(s1, Inches(0.85), Inches(1.15), Inches(2.4), Inches(0.36),
             "MINI-PROJECT  ·  PROJECT 1", RGBColor(0x1E, 0x3A, 0x8A), CODE_BLUE, size=10, mono=True)

    add_text(s1, Inches(0.85), Inches(1.85), Inches(8.1), Inches(1.8),
             "Student Course\nRegistration & Waitlist\nSystem",
             size=44, color=WHITE, bold=True, line_spacing=1.08)

    add_text(s1, Inches(0.85), Inches(4.22), Inches(7.8), Inches(0.85),
             "A modular, menu-driven C11 application using nested structures, dynamic arrays, pointers, and FIFO linked queues — paired with ElectiveFlow, an interactive web visualizer.",
             size=15, color=RGBColor(0xCB, 0xD5, 0xE1), line_spacing=1.35)

    # CO pills
    add_pill(s1, Inches(0.85), Inches(5.38), Inches(0.85), Inches(0.36), "CO1", RGBColor(0x1D, 0x4E, 0xD8), WHITE, size=11, mono=True)
    add_pill(s1, Inches(1.82), Inches(5.38), Inches(0.85), Inches(0.36), "CO2", RGBColor(0x05, 0x96, 0x69), WHITE, size=11, mono=True)
    add_pill(s1, Inches(2.79), Inches(5.38), Inches(0.85), Inches(0.36), "CO4", RGBColor(0xD9, 0x77, 0x06), WHITE, size=11, mono=True)

    add_rect(s1, Inches(0.85), Inches(6.15), Inches(7.8), Inches(0.02), fill_color=RGBColor(0x33, 0x41, 0x55))
    add_text(s1, Inches(0.85), Inches(6.32), Inches(7.8), Inches(0.45),
             "Presented by: [Your Name]  |  USN: [Your USN]  |  Department of CSE",
             size=12.5, color=RGBColor(0x94, 0xA3, 0xB8))

    # ==========================================================
    # SLIDE 2: PROBLEM STATEMENT & OBJECTIVES
    # ==========================================================
    s2 = prs.slides.add_slide(blank)
    add_header(s2, "Overview", "Problem Statement & Objectives",
               "Managing elective course enrolments fairly when student demand exceeds seat capacity.", 2)

    # Problem description banner
    add_rect(s2, Inches(0.65), Inches(1.58), Inches(12.03), Inches(1.22), fill_color=WHITE, border_color=COBALT_BORDER, border_pt=1.5, rounded=True)
    add_rect(s2, Inches(0.65), Inches(1.58), Inches(0.1), Inches(1.22), fill_color=COBALT)
    add_text(s2, Inches(0.95), Inches(1.74), Inches(2.6), Inches(0.28),
             "PROBLEM DESCRIPTION", size=10, color=COBALT, bold=True, font_name=FONT_MONO)
    add_text(s2, Inches(0.95), Inches(2.04), Inches(11.45), Inches(0.68),
             "Design a C-based application to manage student registrations for elective courses. Each course has a unique course ID, course name, enrolment capacity, and list of registered students. When capacity is reached, subsequent requests must be maintained in a waiting list.",
             size=13.5, color=NAVY, line_spacing=1.28)

    # 3 structured cards below
    cards_s2 = [
        ("01  ·  OBJECTIVES", COBALT, COBALT_SOFT, [
            ("Dynamic Structures:", "Apply C structs, pointers, and dynamic memory allocation for course and student details."),
            ("Linear Data Structures:", "Choose dynamic arrays and a FIFO queue to model rosters and waiting lists."),
            ("Automated Operations:", "Implement registration, withdrawal, and instant seat auto-allocation."),
            ("Robustness:", "Handle boundary, invalid, overflow, underflow, and empty-structure cases."),
        ]),
        ("02  ·  CORE FUNCTIONALITIES", GREEN_SOLID, GREEN_SOFT, [
            "Add and display elective courses with unique IDs and capacities.",
            "Register students when a seat is open; enqueue into FIFO waitlist when full.",
            "Withdraw a registered student and auto-promote Waitlist #1.",
            "Search registrations by Student USN or Course ID.",
            "Display course-wise confirmed, waiting list, and vacant seats.",
        ]),
        ("03  ·  ADDED ENHANCEMENTS", AMBER_SOLID, AMBER_SOFT, [
            ("Expand Capacity:", "Menu option 8 resizes roster via realloc() and auto-promotes queued students."),
            ("Waitlist Removal:", "Cancel directly from front, middle, or rear of the FIFO queue."),
            ("Input Hardening:", "trimWhitespace(), strtol() validation, and duplicate USN blocking."),
            ("ElectiveFlow App:", "Live visual memory lab, CSV export, PDF report, and 16-case test suite."),
        ]),
    ]
    cx = 0.65
    for header_txt, accent, soft_bg, items in cards_s2:
        add_rect(s2, Inches(cx), Inches(3.08), Inches(3.84), Inches(3.62), fill_color=WHITE, border_color=BORDER_LIGHT, rounded=True)
        add_rect(s2, Inches(cx), Inches(3.08), Inches(3.84), Inches(0.46), fill_color=soft_bg, border_color=BORDER_LIGHT)
        add_text(s2, Inches(cx + 0.2), Inches(3.19), Inches(3.44), Inches(0.28),
                 header_txt, size=10.5, color=accent, bold=True, font_name=FONT_MONO)
        add_bullets(s2, Inches(cx + 0.2), Inches(3.7), Inches(3.44), Inches(2.85),
                    items, size=11.8, color=TEXT_SEC, space_after=8)
        cx += 4.09

    # ==========================================================
    # SLIDE 3: DATA STRUCTURE SELECTION & JUSTIFICATION
    # ==========================================================
    s3 = prs.slides.add_slide(blank)
    add_header(s3, "Design Decisions", "Data Structure Selection & Justification",
               "Why a hybrid design of nested structs, dynamic arrays, and a linked FIFO queue best fits this problem.", 3)

    tbl_shape = s3.shapes.add_table(5, 4, Inches(0.65), Inches(1.62), Inches(12.03), Inches(3.7))
    t3 = tbl_shape.table
    t3.columns[0].width = Inches(2.45)
    t3.columns[1].width = Inches(2.85)
    t3.columns[2].width = Inches(3.98)
    t3.columns[3].width = Inches(2.75)

    headers3 = ["Component", "Chosen Structure", "Why It Fits This Problem", "Rejected Alternative"]
    for c, h in enumerate(headers3):
        style_table_cell(t3.cell(0, c), h, size=11, color=WHITE, bold=True, fill_color=NAVY)

    rows3 = [
        ("CourseSystem.courses", "Dynamic Array\n(Course * + realloc)",
         "Unknown number of electives at compile time. Doubles capacity automatically for amortized O(1) growth and contiguous traversal.",
         "Fixed-size array — wastes memory or hits a hard course cap."),
        ("Course.registered", "Dynamic Array\n(Student * + calloc)",
         "Course capacity is known at creation. Offers O(1) indexed seat access and exact heap allocation with zero unused static slots.",
         "Static 2D matrix — rigid and wasteful for small courses."),
        ("Course.waitlist", "Pointer-Linked FIFO Queue\n(front, rear, size)",
         "Fair First-Come-First-Served (FCFS) promotion requires FIFO order. Linked nodes allow unbounded queue size & O(1) enqueue/dequeue.",
         "Stack (LIFO) — unfair, promotes the latest applicant first."),
        ("Entity Grouping", "Nested C Structures\n& Pointers",
         "Encapsulates course metadata, roster pointer, and waitlist queue cleanly inside one self-contained Course record.",
         "Parallel arrays — error-prone and hard to maintain."),
    ]
    for r_idx, row in enumerate(rows3, start=1):
        bg_c = WHITE if r_idx % 2 == 1 else RGBColor(0xF8, 0xFA, 0xFC)
        for c_idx, val in enumerate(row):
            style_table_cell(t3.cell(r_idx, c_idx), val, size=10.8,
                             color=COBALT if c_idx == 0 else (NAVY if c_idx == 1 else TEXT_SEC),
                             bold=(c_idx in (0, 1)),
                             fill_color=bg_c,
                             font_name=FONT_MONO if c_idx == 0 else FONT_SANS)

    # Bottom 3 takeaway cards
    takeaways = [
        ("O(1) Indexed Seats", "Direct seat lookup via registered[i] inside contiguous heap memory.", COBALT_SOFT, COBALT_BORDER, COBALT),
        ("Strict FCFS Fairness", "Oldest waiting student at front is always promoted first on withdrawal.", AMBER_SOFT, AMBER_BORDER, AMBER),
        ("Zero Wasted Memory", "All rosters & nodes allocated on demand and released cleanly via free().", GREEN_SOFT, GREEN_BORDER, GREEN),
    ]
    tx = 0.65
    for title, desc, fill, bdr, col in takeaways:
        add_rect(s3, Inches(tx), Inches(5.6), Inches(3.84), Inches(1.1), fill_color=fill, border_color=bdr, border_pt=1.2, rounded=True)
        add_text(s3, Inches(tx + 0.2), Inches(5.76), Inches(3.44), Inches(0.32), title, size=13, color=col, bold=True)
        add_text(s3, Inches(tx + 0.2), Inches(6.1), Inches(3.44), Inches(0.5), desc, size=11.5, color=NAVY)
        tx += 4.09

    # ==========================================================
    # SLIDE 4: SYSTEM ARCHITECTURE & C STRUCTS
    # ==========================================================
    s4 = prs.slides.add_slide(blank)
    add_header(s4, "Architecture", "Memory Layout & C Structure Design",
               "Two-tier dynamic heap allocation linking Course arrays, Student rosters, and FIFO waitlist nodes.", 4)

    # Left: visual diagram card
    add_rect(s4, Inches(0.65), Inches(1.62), Inches(7.55), Inches(5.05), fill_color=WHITE, border_color=BORDER_LIGHT, rounded=True)
    add_text(s4, Inches(0.92), Inches(1.8), Inches(6.5), Inches(0.3),
             "RUNTIME HEAP ARCHITECTURE (EXAMPLE: CS301 FULL WITH WAITLIST = 2)",
             size=10, color=TEXT_MUTED, bold=True, font_name=FONT_MONO)

    # CourseSystem box
    add_rect(s4, Inches(0.95), Inches(2.28), Inches(2.15), Inches(0.95), fill_color=NAVY, rounded=True)
    add_text(s4, Inches(1.1), Inches(2.4), Inches(1.85), Inches(0.7),
             "CourseSystem\ncount = 4\narrayCapacity = 4", size=11, color=WHITE, font_name=FONT_MONO, line_spacing=1.25)

    add_arrow_label(s4, Inches(3.15), Inches(2.5), Inches(0.45), Inches(0.45), "→", COBALT)

    # Course dynamic array strip
    add_rect(s4, Inches(3.65), Inches(2.28), Inches(4.25), Inches(0.95), fill_color=COBALT_SOFT, border_color=COBALT, border_pt=1.5, rounded=True)
    add_text(s4, Inches(3.8), Inches(2.36), Inches(4.0), Inches(0.25),
             "Course *courses   @ 0x1000  (realloc doubling)", size=9.2, color=COBALT, bold=True, font_name=FONT_MONO)
    course_ids = ["[0] CS301", "[1] CS302", "[2] CS303", "[3] CS304"]
    bx = 3.8
    for idx, cid in enumerate(course_ids):
        add_rect(s4, Inches(bx), Inches(2.67), Inches(0.94), Inches(0.42),
                 fill_color=COBALT if idx == 0 else WHITE,
                 border_color=COBALT, border_pt=1.0)
        add_text(s4, Inches(bx + 0.03), Inches(2.74), Inches(0.88), Inches(0.28),
                 cid, size=8.8, color=WHITE if idx == 0 else NAVY, bold=True,
                 font_name=FONT_MONO, align=PP_ALIGN.CENTER)
        bx += 1.01

    # Connector down from CS301
    add_arrow_label(s4, Inches(4.04), Inches(3.26), Inches(0.45), Inches(0.35), "↓", COBALT)

    # Registered dynamic array
    add_rect(s4, Inches(0.95), Inches(3.65), Inches(6.95), Inches(1.22), fill_color=COBALT_SOFT, border_color=COBALT_BORDER, border_pt=1.3, rounded=True)
    add_text(s4, Inches(1.15), Inches(3.75), Inches(6.55), Inches(0.26),
             "Student *registered  (calloc, Base 0x2000, stride 84 B) — Confirmed Roster",
             size=9.5, color=COBALT, bold=True, font_name=FONT_MONO)
    students_demo = [("[0] 0x2000", "Aarav Sharma", "1BM24CS001"),
                     ("[1] 0x2054", "Diya Nair", "1BM24CS002"),
                     ("[2] 0x20A8", "Rohan Kulkarni", "1BM24CS003")]
    sx = 1.15
    for slot, sname, usn in students_demo:
        add_rect(s4, Inches(sx), Inches(4.06), Inches(2.08), Inches(0.68), fill_color=WHITE, border_color=COBALT, border_pt=1.1, rounded=True)
        add_text(s4, Inches(sx + 0.1), Inches(4.11), Inches(1.88), Inches(0.19), slot, size=8.2, color=TEXT_MUTED, font_name=FONT_MONO)
        add_text(s4, Inches(sx + 0.1), Inches(4.29), Inches(1.88), Inches(0.21), sname, size=10.2, color=NAVY, bold=True)
        add_text(s4, Inches(sx + 0.1), Inches(4.49), Inches(1.88), Inches(0.19), usn, size=8.8, color=COBALT, font_name=FONT_MONO)
        sx += 2.24

    # WaitlistQueue linked list
    add_rect(s4, Inches(0.95), Inches(5.06), Inches(6.95), Inches(1.38), fill_color=AMBER_SOFT, border_color=AMBER_BORDER, border_pt=1.3, rounded=True)
    add_text(s4, Inches(1.15), Inches(5.16), Inches(6.55), Inches(0.26),
             "WaitlistQueue  (Linked FIFO) — front: 0x2400  |  rear: 0x2460  |  size: 2",
             size=9.5, color=AMBER, bold=True, font_name=FONT_MONO)

    add_pill(s4, Inches(1.15), Inches(5.48), Inches(0.65), Inches(0.22), "front", GREEN_SOFT, GREEN, size=8, mono=True)
    add_rect(s4, Inches(1.15), Inches(5.74), Inches(2.2), Inches(0.58), fill_color=WHITE, border_color=AMBER_SOLID, border_pt=1.2, rounded=True)
    add_text(s4, Inches(1.26), Inches(5.78), Inches(2.0), Inches(0.25), "Meera Iyer · 0x2400", size=9.5, color=NAVY, bold=True)
    add_text(s4, Inches(1.26), Inches(6.03), Inches(2.0), Inches(0.22), "1BM24CS004  next→0x2460", size=8.0, color=AMBER, font_name=FONT_MONO)

    add_arrow_label(s4, Inches(3.42), Inches(5.8), Inches(0.4), Inches(0.45), "→", AMBER_SOLID)

    add_pill(s4, Inches(3.88), Inches(5.48), Inches(0.6), Inches(0.22), "rear", AMBER_BORDER, AMBER, size=8, mono=True)
    add_rect(s4, Inches(3.88), Inches(5.74), Inches(2.2), Inches(0.58), fill_color=WHITE, border_color=AMBER_SOLID, border_pt=1.2, rounded=True)
    add_text(s4, Inches(3.99), Inches(5.78), Inches(2.0), Inches(0.25), "Kabir Verma · 0x2460", size=9.5, color=NAVY, bold=True)
    add_text(s4, Inches(3.99), Inches(6.03), Inches(2.0), Inches(0.22), "1BM24CS005  next→NULL", size=8.0, color=AMBER, font_name=FONT_MONO)

    add_arrow_label(s4, Inches(6.15), Inches(5.8), Inches(0.4), Inches(0.45), "→", AMBER_SOLID)
    add_rect(s4, Inches(6.62), Inches(5.84), Inches(0.95), Inches(0.38), fill_color=BORDER_LIGHT, rounded=True)
    add_text(s4, Inches(6.62), Inches(5.89), Inches(0.95), Inches(0.28), "NULL", size=10.5, color=NAVY, bold=True,
             font_name=FONT_MONO, align=PP_ALIGN.CENTER)

    # Right: dark C struct code block
    add_rect(s4, Inches(8.42), Inches(1.62), Inches(4.26), Inches(5.05), fill_color=NAVY, rounded=True)
    add_text(s4, Inches(8.68), Inches(1.82), Inches(3.8), Inches(0.28),
             "course_registration.c  ·  Structs", size=10, color=CODE_BLUE, bold=True, font_name=FONT_MONO)
    add_text(s4, Inches(8.68), Inches(2.18), Inches(3.85), Inches(4.3),
             "typedef struct {\n"
             "  char usn[20];\n"
             "  char name[64];\n"
             "} Student;\n\n"
             "typedef struct WaitlistNode {\n"
             "  Student student;\n"
             "  struct WaitlistNode *next;\n"
             "} WaitlistNode;\n\n"
             "typedef struct {\n"
             "  WaitlistNode *front;\n"
             "  WaitlistNode *rear;\n"
             "  int size;\n"
             "} WaitlistQueue;\n\n"
             "typedef struct {\n"
             "  char courseId[16], courseName[64];\n"
             "  int capacity, registeredCount;\n"
             "  Student *registered;\n"
             "  WaitlistQueue waitlist;\n"
             "} Course;",
             size=10.3, color=LIGHT_CODE, font_name=FONT_MONO, line_spacing=1.23)

    # ==========================================================
    # SLIDE 5: ALGORITHM — REGISTRATION & OVERFLOW QUEUEING
    # ==========================================================
    s5 = prs.slides.add_slide(blank)
    add_header(s5, "Core Algorithm  ·  Part 1", "Registration & Overflow Waitlist Flow",
               "Confirms seats immediately when vacant; redirects overflow cleanly into the FIFO queue.", 5)

    # Left: Flowchart
    add_rect(s5, Inches(0.65), Inches(1.62), Inches(6.9), Inches(5.05), fill_color=WHITE, border_color=BORDER_LIGHT, rounded=True)
    add_pill(s5, Inches(2.2), Inches(1.9), Inches(3.8), Inches(0.48),
             "1. Normalize & Validate Input", COBALT, WHITE, size=12)
    add_arrow_label(s5, Inches(3.85), Inches(2.38), Inches(0.5), Inches(0.32), "↓", COBALT)

    add_rect(s5, Inches(1.75), Inches(2.74), Inches(4.7), Inches(0.54), fill_color=BG, border_color=BORDER, border_pt=1.3, rounded=True)
    add_text(s5, Inches(1.85), Inches(2.85), Inches(4.5), Inches(0.32),
             "Course exists & fields non-empty?", size=12, color=NAVY, bold=True, align=PP_ALIGN.CENTER)

    # No -> error
    add_arrow_label(s5, Inches(6.45), Inches(2.78), Inches(0.34), Inches(0.4), "→", RED)
    add_pill(s5, Inches(6.8), Inches(2.82), Inches(0.6), Inches(0.36), "Err", RED_SOFT, RED, size=10)

    add_arrow_label(s5, Inches(3.85), Inches(3.28), Inches(0.5), Inches(0.32), "↓", COBALT)
    add_text(s5, Inches(4.32), Inches(3.28), Inches(0.6), Inches(0.28), "Yes", size=10, color=COBALT, bold=True)

    add_rect(s5, Inches(1.75), Inches(3.64), Inches(4.7), Inches(0.54), fill_color=BG, border_color=BORDER, border_pt=1.3, rounded=True)
    add_text(s5, Inches(1.85), Inches(3.75), Inches(4.5), Inches(0.32),
             "USN already in registered[] OR waitlist?", size=11.8, color=NAVY, bold=True, align=PP_ALIGN.CENTER)
    add_arrow_label(s5, Inches(6.45), Inches(3.68), Inches(0.34), Inches(0.4), "→", RED)
    add_pill(s5, Inches(6.8), Inches(3.72), Inches(0.6), Inches(0.36), "Blk", RED_SOFT, RED, size=10)

    add_arrow_label(s5, Inches(3.85), Inches(4.18), Inches(0.5), Inches(0.32), "↓", COBALT)
    add_text(s5, Inches(4.32), Inches(4.18), Inches(0.6), Inches(0.28), "No", size=10, color=COBALT, bold=True)

    add_rect(s5, Inches(1.95), Inches(4.54), Inches(4.3), Inches(0.54), fill_color=COBALT_SOFT, border_color=COBALT, border_pt=1.5, rounded=True)
    add_text(s5, Inches(2.05), Inches(4.65), Inches(4.1), Inches(0.32),
             "registeredCount < capacity ?", size=12, color=COBALT, bold=True, font_name=FONT_MONO, align=PP_ALIGN.CENTER)

    # Branch left: CONFIRMED
    add_text(s5, Inches(2.0), Inches(5.16), Inches(0.8), Inches(0.28), "↙  Yes", size=10.5, color=GREEN, bold=True)
    add_rect(s5, Inches(0.95), Inches(5.48), Inches(2.95), Inches(0.92), fill_color=GREEN_SOFT, border_color=GREEN_SOLID, border_pt=1.5, rounded=True)
    add_text(s5, Inches(1.1), Inches(5.58), Inches(2.65), Inches(0.3), "CONFIRMED", size=12, color=GREEN, bold=True, align=PP_ALIGN.CENTER)
    add_text(s5, Inches(1.1), Inches(5.9), Inches(2.65), Inches(0.36), "registered[count++] = s\nSeat # allocated", size=9.8, color=NAVY, font_name=FONT_MONO, align=PP_ALIGN.CENTER)

    # Branch right: WAITLISTED
    add_text(s5, Inches(5.4), Inches(5.16), Inches(1.1), Inches(0.28), "No (Full)  ↘", size=10.5, color=AMBER, bold=True)
    add_rect(s5, Inches(4.28), Inches(5.48), Inches(2.95), Inches(0.92), fill_color=AMBER_SOFT, border_color=AMBER_SOLID, border_pt=1.5, rounded=True)
    add_text(s5, Inches(4.43), Inches(5.58), Inches(2.65), Inches(0.3), "WAITLISTED (FIFO)", size=12, color=AMBER, bold=True, align=PP_ALIGN.CENTER)
    add_text(s5, Inches(4.43), Inches(5.9), Inches(2.65), Inches(0.36), "enqueue(&waitlist, s)\nQueue Pos #size", size=9.8, color=NAVY, font_name=FONT_MONO, align=PP_ALIGN.CENTER)

    # Right: Key rules & constraints
    add_rect(s5, Inches(7.82), Inches(1.62), Inches(4.86), Inches(5.05), fill_color=WHITE, border_color=BORDER_LIGHT, rounded=True)
    add_text(s5, Inches(8.12), Inches(1.88), Inches(4.3), Inches(0.35),
             "Key Constraints Enforced", size=16, color=NAVY, bold=True)
    add_bullets(s5, Inches(8.12), Inches(2.38), Inches(4.25), Inches(3.2), [
        ("Case Normalization:", "Course IDs and USNs are uppercased via toUpperStr() to eliminate 'cs301' vs 'CS301' duplicates."),
        ("Cross-Structure Uniqueness:", "A student cannot hold both a confirmed seat and a waitlist spot in the same course."),
        ("Multi-Course Freedom:", "The same USN (e.g., Diya Nair, 1BM24CS002) can register across different electives."),
        ("Zero Lost Requests:", "Full capacity never rejects a valid student — it preserves exact arrival order via malloc()'d queue nodes."),
        ("Allocation Guard:", "If malloc() returns NULL, enqueue() safely reports failure without mutating front/rear."),
    ], size=12, color=TEXT_SEC, space_after=11)

    add_rect(s5, Inches(8.12), Inches(5.78), Inches(4.25), Inches(0.62), fill_color=NAVY, rounded=True)
    add_text(s5, Inches(8.3), Inches(5.9), Inches(3.9), Inches(0.38),
             "enqueue() complexity: O(1) via rear pointer", size=10.5, color=CODE_AMBER, font_name=FONT_MONO, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)

    # ==========================================================
    # SLIDE 6: ALGORITHM — WITHDRAWAL & AUTO-PROMOTION
    # ==========================================================
    s6 = prs.slides.add_slide(blank)
    add_header(s6, "Core Algorithm  ·  Part 2", "Withdrawal, Auto-Promotion & realloc()",
               "Cross-structure state transition keeps seats full and FIFO promotion strictly fair.", 6)

    # Left card: Confirmed withdrawal flow
    add_rect(s6, Inches(0.65), Inches(1.62), Inches(6.05), Inches(5.05), fill_color=WHITE, border_color=BORDER_LIGHT, rounded=True)
    add_rect(s6, Inches(0.65), Inches(1.62), Inches(6.05), Inches(0.48), fill_color=COBALT_SOFT)
    add_text(s6, Inches(0.9), Inches(1.74), Inches(5.5), Inches(0.28),
             "CASE A  ·  WITHDRAW CONFIRMED STUDENT", size=10.5, color=COBALT, bold=True, font_name=FONT_MONO)

    steps_a = [
        ("1", "Locate in registered[]", "Find matching index rIdx via findStudentInRegistered().", COBALT),
        ("2", "Left-Shift Dynamic Array", "Shift elements [rIdx+1 .. count-1] one position left; decrement count.", COBALT),
        ("3", "Dequeue Front Eligible", "Check isQueueEmpty(&waitlist). If non-empty, dequeue() node at front & free(node).", AMBER_SOLID),
        ("4", "Auto-Allocate Freed Seat", "Insert promoted student at registered[count++] — skips any duplicate USN defensively.", GREEN_SOLID),
    ]
    sy = 2.34
    for num, stitle, sdesc, scol in steps_a:
        add_pill(s6, Inches(0.95), Inches(sy + 0.08), Inches(0.44), Inches(0.44), num, scol, WHITE, size=13, mono=True)
        add_text(s6, Inches(1.56), Inches(sy), Inches(4.85), Inches(0.28), stitle, size=13, color=NAVY, bold=True)
        add_text(s6, Inches(1.56), Inches(sy + 0.28), Inches(4.85), Inches(0.48), sdesc, size=11.3, color=TEXT_SEC)
        if num != "4":
            add_arrow_label(s6, Inches(0.95), Inches(sy + 0.56), Inches(0.44), Inches(0.3), "↓", BORDER)
        sy += 1.05

    # Right top: Waitlist withdrawal
    add_rect(s6, Inches(6.98), Inches(1.62), Inches(5.7), Inches(2.4), fill_color=WHITE, border_color=BORDER_LIGHT, rounded=True)
    add_rect(s6, Inches(6.98), Inches(1.62), Inches(5.7), Inches(0.46), fill_color=AMBER_SOFT)
    add_text(s6, Inches(7.24), Inches(1.74), Inches(5.1), Inches(0.28),
             "CASE B  ·  WITHDRAW FROM WAITLIST", size=10.5, color=AMBER, bold=True, font_name=FONT_MONO)
    add_bullets(s6, Inches(7.24), Inches(2.26), Inches(5.15), Inches(1.6), [
        "Supports removing a student from the front, middle, or rear of the linked FIFO queue.",
        "Updates prev->next (or front/rear pointers) cleanly and calls free(curr).",
        "Confirmed dynamic array and vacant seats remain completely untouched.",
    ], size=11.8, color=TEXT_SEC, space_after=9)

    # Right bottom: expandCourseCapacity
    add_rect(s6, Inches(6.98), Inches(4.24), Inches(5.7), Inches(2.43), fill_color=WHITE, border_color=GREEN_BORDER, border_pt=1.3, rounded=True)
    add_rect(s6, Inches(6.98), Inches(4.24), Inches(5.7), Inches(0.46), fill_color=GREEN_SOFT)
    add_text(s6, Inches(7.24), Inches(4.36), Inches(5.1), Inches(0.28),
             "BONUS  ·  expandCourseCapacity() VIA realloc()", size=10.5, color=GREEN, bold=True, font_name=FONT_MONO)
    add_bullets(s6, Inches(7.24), Inches(4.88), Inches(5.15), Inches(1.6), [
        "Validates extraSeats > 0 and total ≤ MAX_COURSE_CAPACITY (500).",
        "Calls realloc(c->registered, newCap * sizeof(Student)) safely with NULL check.",
        "Cascades auto-promotions from waitlist front until new seats are filled or queue empties.",
    ], size=11.8, color=TEXT_SEC, space_after=9)

    # ==========================================================
    # SLIDE 7: OVERFLOW, UNDERFLOW & VALIDATION HANDLING
    # ==========================================================
    s7 = prs.slides.add_slide(blank)
    add_header(s7, "Defensive Engineering", "Overflow, Underflow & Invalid-Input Handling",
               "Every boundary, allocation failure, and empty-structure path is explicitly guarded.", 7)

    guards = [
        ("Dynamic Array Overflow", "OVERFLOW", COBALT, COBALT_SOFT,
         "When sys->count == sys->arrayCapacity, addCourse() doubles capacity using realloc(). Pointer is updated only if non-NULL."),
        ("Seat Capacity Overflow", "OVERFLOW", AMBER, AMBER_SOFT,
         "When registeredCount == capacity, valid registrations seamlessly enqueue into the FIFO WaitlistQueue — zero out-of-bounds writes."),
        ("Empty Queue Underflow", "UNDERFLOW", TEXT_SEC, RGBColor(0xF1, 0xF5, 0xF9),
         "dequeue() checks isQueueEmpty() first and returns 0 cleanly, leaving front = rear = NULL without crashing."),
        ("Empty Structures", "EMPTY STATE", TEXT_SEC, RGBColor(0xF1, 0xF5, 0xF9),
         "Display, report, and search functions handle 0 courses, 0 confirmed students, and empty waitlists cleanly."),
        ("Invalid & Whitespace Input", "VALIDATION", RED, RED_SOFT,
         "trimWhitespace() rejects blank entries; readInt() uses strtol() to reject 'abc' or '12xy'; capacity restricted to [1, 500]."),
        ("Memory Leak Prevention", "CLEANUP", GREEN, GREEN_SOFT,
         "freeSystem() loops through every course to free(registered), frees every WaitlistNode via freeQueue(), and frees courses."),
    ]
    gx, gy = 0.65, 1.65
    for idx, (gtitle, badge_txt, col, bg_soft, gdesc) in enumerate(guards):
        col_i = idx % 3
        row_i = idx // 3
        x = gx + col_i * 4.09
        y = gy + row_i * 2.52
        add_rect(s7, Inches(x), Inches(y), Inches(3.84), Inches(2.26), fill_color=WHITE, border_color=BORDER_LIGHT, rounded=True)
        add_rect(s7, Inches(x), Inches(y), Inches(3.84), Inches(0.08), fill_color=col)
        add_pill(s7, Inches(x + 0.22), Inches(y + 0.28), Inches(1.38), Inches(0.28), badge_txt, bg_soft, col, size=8.5, mono=True)
        add_text(s7, Inches(x + 0.22), Inches(y + 0.7), Inches(3.4), Inches(0.36), gtitle, size=14.5, color=NAVY, bold=True)
        add_text(s7, Inches(x + 0.22), Inches(y + 1.12), Inches(3.4), Inches(0.95), gdesc, size=11.6, color=TEXT_SEC, line_spacing=1.28)

    # ==========================================================
    # SLIDE 8: TIME & SPACE COMPLEXITY ANALYSIS
    # ==========================================================
    s8 = prs.slides.add_slide(blank)
    add_header(s8, "Performance", "Time & Space Complexity Analysis",
               "Let C = courses, S = confirmed students in a course, Q = waitlisted students in a course.", 8)

    ts8 = s8.shapes.add_table(7, 4, Inches(0.65), Inches(1.65), Inches(12.03), Inches(4.05)).table
    ts8.columns[0].width = Inches(3.15)
    ts8.columns[1].width = Inches(2.65)
    ts8.columns[2].width = Inches(2.35)
    ts8.columns[3].width = Inches(3.88)

    for c, h in enumerate(["Operation", "Structure(s)", "Time Complexity", "Notes"]):
        style_table_cell(ts8.cell(0, c), h, size=11, color=WHITE, bold=True, fill_color=NAVY)

    comp_rows = [
        ("Add Elective Course", "Dynamic Array (Course *)", "O(C) / Amortized O(1)", "Unique ID check over C courses; doubling realloc()."),
        ("Register (Seat Available)", "Dynamic Array (Student *)", "O(S + Q)", "Duplicate USN check then O(1) append at end."),
        ("Register (Course Full)", "FIFO WaitlistQueue", "O(S + Q) / O(1) insert", "Duplicate check then O(1) enqueue() at rear."),
        ("Withdraw + Auto-Promote", "Array + Linked Queue", "O(S) / O(1) dequeue", "Left-shift array on removal; O(1) dequeue from front."),
        ("Expand Capacity (+k seats)", "realloc() + Linked Queue", "O(S + k)", "Resizes roster; promotes up to k waiting students."),
        ("Search by Student USN", "All Courses & Queues", "O(Σ(Sᵢ + Qᵢ))", "Returns confirmed seat index or FIFO queue position."),
    ]
    for r_i, row in enumerate(comp_rows, start=1):
        bg_c = WHITE if r_i % 2 == 1 else RGBColor(0xF8, 0xFA, 0xFC)
        for c_i, val in enumerate(row):
            style_table_cell(ts8.cell(r_i, c_i), val, size=10.8,
                             color=COBALT if c_i == 2 else (NAVY if c_i == 0 else TEXT_SEC),
                             bold=(c_i in (0, 2)),
                             font_name=FONT_MONO if c_i == 2 else FONT_SANS,
                             fill_color=bg_c)

    add_rect(s8, Inches(0.65), Inches(5.92), Inches(12.03), Inches(0.78), fill_color=NAVY, rounded=True)
    add_text(s8, Inches(0.95), Inches(6.05), Inches(11.4), Inches(0.52),
             "Overall Space Complexity:   O(C + Σ(capacityᵢ + Qᵢ))   —   Grows strictly with active electives, allocated seat capacities, and actual waiting students.",
             size=12, color=CODE_GREEN, bold=True, font_name=FONT_MONO, align=PP_ALIGN.CENTER, valign=MSO_ANCHOR.MIDDLE)

    # ==========================================================
    # SLIDE 9: TEST CASES & 16 / 16 VERIFICATION
    # ==========================================================
    s9 = prs.slides.add_slide(blank)
    add_header(s9, "Verification", "Test Cases & Results Summary",
               "16 structured test cases covering normal, overflow, boundary, invalid, underflow, and empty-structure paths.", 9)

    # KPI strip
    tkpis = [
        ("TOTAL CASES", "16", NAVY),
        ("PASSED (WEB SANDBOX)", "16 / 16", GREEN_SOLID),
        ("CATEGORIES", "6", COBALT),
        ("CONSOLE ERRORS", "0", GREEN_SOLID),
    ]
    kx = 0.65
    for lbl, val, col in tkpis:
        add_rect(s9, Inches(kx), Inches(1.56), Inches(2.86), Inches(0.92), fill_color=WHITE, border_color=BORDER_LIGHT, rounded=True)
        add_rect(s9, Inches(kx), Inches(1.56), Inches(2.86), Inches(0.06), fill_color=col)
        add_text(s9, Inches(kx + 0.18), Inches(1.69), Inches(2.5), Inches(0.24), lbl, size=9, color=TEXT_MUTED, bold=True, font_name=FONT_MONO)
        add_text(s9, Inches(kx + 0.18), Inches(1.94), Inches(2.5), Inches(0.45), val, size=24, color=col, bold=True)
        kx += 3.06

    # Compact representative test table
    ts9 = s9.shapes.add_table(9, 4, Inches(0.65), Inches(2.68), Inches(12.03), Inches(3.88)).table
    ts9.columns[0].width = Inches(1.0)
    ts9.columns[1].width = Inches(1.45)
    ts9.columns[2].width = Inches(6.08)
    ts9.columns[3].width = Inches(3.5)

    for c, h in enumerate(["ID", "Category", "Test Scenario (from 16-Case Suite)", "Verified Outcome"]):
        style_table_cell(ts9.cell(0, c), h, size=10.5, color=WHITE, bold=True, fill_color=NAVY)

    tc_rows = [
        ("TC01", "Normal", "Add CS305 when courses[] is full (4/4)", "PASS · realloc() doubles cap to 8"),
        ("TC03", "Overflow", "Register 1BM24CS011 into full CS301 (3/3, Q=2)", "PASS · Enqueued at Waitlist #3"),
        ("TC04", "Normal", "Withdraw confirmed 1BM24CS001 from CS301", "PASS · Meera auto-promoted to #3"),
        ("TC05", "Normal", "Withdraw waitlisted 1BM24CS005 from CS301", "PASS · Node freed; seats intact"),
        ("TC08", "Boundary", "Expand CS302 capacity from 2 → 3 (+1 realloc)", "PASS · Vikram auto-promoted"),
        ("TC09", "Boundary", "Add course with capacity 0, -3, or 999", "PASS · Rejected pre-allocation"),
        ("TC11–14", "Invalid", "Duplicate 'cs301', dup USNs, whitespace name", "PASS · Normalized & blocked"),
        ("TC15–16", "Underflow / Empty", "Withdraw with empty waitlist & empty system", "PASS · Safe guard, no crash"),
    ]
    for r_i, row in enumerate(tc_rows, start=1):
        bg_c = WHITE if r_i % 2 == 1 else RGBColor(0xF8, 0xFA, 0xFC)
        for c_i, val in enumerate(row):
            style_table_cell(ts9.cell(r_i, c_i), val, size=10.2,
                             color=GREEN if c_i == 3 else (COBALT if c_i == 0 else TEXT_SEC),
                             bold=(c_i in (0, 3)),
                             font_name=FONT_MONO if c_i == 0 else FONT_SANS,
                             fill_color=bg_c)

    add_text(s9, Inches(0.65), Inches(6.62), Inches(12.03), Inches(0.32),
             "Note: Automated suite verified in isolated ElectiveFlow JS mirror of C logic. Compile C file locally with gcc -Wall -Wextra -std=c11.",
             size=9.8, color=TEXT_MUTED, italic=True)

    # ==========================================================
    # SLIDE 10: SAMPLE EXPECTED CLI OUTPUT
    # ==========================================================
    s10 = prs.slides.add_slide(blank)
    add_header(s10, "Terminal Walkthrough", "Sample Expected CLI Output",
               "Illustrative transcript matching the exact printf messages inside course_registration.c.", 10)

    add_rect(s10, Inches(0.65), Inches(1.58), Inches(12.03), Inches(4.85), fill_color=NAVY, rounded=True)
    # mac-style terminal header dots
    add_rect(s10, Inches(0.92), Inches(1.8), Inches(0.14), Inches(0.14), fill_color=RGBColor(0xEF, 0x44, 0x44), rounded=True)
    add_rect(s10, Inches(1.14), Inches(1.8), Inches(0.14), Inches(0.14), fill_color=RGBColor(0xF5, 0x9E, 0x0B), rounded=True)
    add_rect(s10, Inches(1.36), Inches(1.8), Inches(0.14), Inches(0.14), fill_color=RGBColor(0x10, 0xB9, 0x81), rounded=True)
    add_text(s10, Inches(1.68), Inches(1.75), Inches(7.0), Inches(0.25),
             "gcc -Wall -Wextra -std=c11 course_registration.c -o course_registration && ./course_registration",
             size=9.5, color=RGBColor(0x94, 0xA3, 0xB8), font_name=FONT_MONO)

    transcript = (
        "Course ID  | Course Name                  | Capacity | Confirmed | Waitlist | Vacant\n"
        "------------------------------------------------------------------------------------\n"
        "CS301      | Cloud Computing              |        3 |         3 |        2 |      0\n"
        "CS302      | Machine Learning Foundations |        2 |         2 |        1 |      0\n"
        "CS303      | Cybersecurity Essentials     |        4 |         2 |        0 |      2\n"
        "CS304      | Embedded Systems & IoT       |        3 |         0 |        0 |      3\n\n"
        "Enter choice: 3   (Course: CS301 | USN: 1BM24CS011 | Name: Nikhil Rao)\n"
        "FULL [WAITLISTED]: Nikhil Rao (1BM24CS011) added to CS301 waitlist at position #3.\n\n"
        "Enter choice: 4   (Course: CS301 | USN: 1BM24CS001)\n"
        "WITHDRAWN: Aarav Sharma (1BM24CS001) removed from CS301.\n"
        "AUTO-PROMOTED: Meera Iyer (1BM24CS004) moved from Waitlist -> Confirmed Seat #3 in CS301.\n\n"
        "Enter choice: 8   (Course: CS302 | Additional seats: 1)\n"
        "EXPANDED: CS302 capacity increased to 3 seats via realloc().\n"
        "  AUTO-PROMOTED: Vikram Menon (1BM24CS007) -> Seat #3.\n\n"
        "Enter choice: 0\n"
        "All dynamic memory freed. Goodbye!"
    )
    add_text(s10, Inches(0.95), Inches(2.16), Inches(11.45), Inches(4.05),
             transcript, size=10.8, color=CODE_GREEN, font_name=FONT_MONO, line_spacing=1.22)

    add_text(s10, Inches(0.65), Inches(6.55), Inches(12.03), Inches(0.32),
             "Note: gcc/clang was not installed on this workstation; run the command above locally to capture live compiled stdout.",
             size=10, color=TEXT_MUTED, italic=True)

    # ==========================================================
    # SLIDE 11: COMPANION WEB APP — ELECTIVEFLOW
    # ==========================================================
    s11 = prs.slides.add_slide(blank)
    add_header(s11, "Interactive Companion", "ElectiveFlow — Live Web Visualizer",
               "Real-time visual demo of dynamic arrays, FIFO linked queues, heap addresses, and printable deliverables.", 11)

    # Left: Real browser screenshot if available
    add_rect(s11, Inches(0.65), Inches(1.62), Inches(7.55), Inches(5.05), fill_color=WHITE, border_color=BORDER, border_pt=1.2, rounded=True)
    if screenshot_path and screenshot_path.exists():
        pic = s11.shapes.add_picture(str(screenshot_path), Inches(0.82), Inches(1.8), height=Inches(4.38))
        pic.left = int(Inches(0.65) + (Inches(7.55) - pic.width) / 2)
        add_text(s11, Inches(0.82), Inches(6.28), Inches(7.2), Inches(0.28),
                 "Live browser capture: ElectiveFlow Memory & Queue Lab (http://127.0.0.1:5500/)",
                 size=9.5, color=TEXT_MUTED, italic=True, align=PP_ALIGN.CENTER)
    else:
        add_text(s11, Inches(1.2), Inches(3.8), Inches(6.4), Inches(0.6),
                 "ElectiveFlow Interactive Visualizer (index.html)", size=16, color=NAVY, bold=True, align=PP_ALIGN.CENTER)

    # Right: Feature highlights
    add_rect(s11, Inches(8.42), Inches(1.62), Inches(4.26), Inches(5.05), fill_color=WHITE, border_color=BORDER_LIGHT, rounded=True)
    add_text(s11, Inches(8.72), Inches(1.86), Inches(3.7), Inches(0.32),
             "7 Interactive Views", size=16, color=NAVY, bold=True)
    add_bullets(s11, Inches(8.72), Inches(2.3), Inches(3.68), Inches(3.45), [
        ("Dashboard & Courses:", "KPI cards, seat fill bars, filters, and Add Course modal."),
        ("Register & Withdraw:", "Live availability hint & auto-promotion preview."),
        ("Search Records:", "Lookup by Student USN or Course ID."),
        ("Memory & Queue Lab:", "Simulated hex addresses, strides, and +1 Seat realloc()."),
        ("Course-wise Report:", "Export CSV or Print cleanly."),
        ("Submission Pack:", "SVG flowchart, 16 live tests & PDF export."),
        ("C Source & CO Map:", "Syntax-highlighted viewer + Download .c."),
    ], size=11.4, color=TEXT_SEC, space_after=8)

    add_pill(s11, Inches(8.72), Inches(6.0), Inches(3.66), Inches(0.42),
             "Zero Build · Works Offline via file://", COBALT_SOFT, COBALT, size=10, mono=True)

    # ==========================================================
    # SLIDE 12: CO MAPPING, ORIGINALITY & CONCLUSION
    # ==========================================================
    s12 = prs.slides.add_slide(blank)
    add_header(s12, "Conclusion", "CO Mapping, Originality & Takeaways",
               "How the project meets all course outcomes and goes beyond a prescribed lab experiment.", 12)

    cos = [
        ("CO1", "Structures & Dynamic Memory",
         "Designs nested structs (Student, WaitlistNode, WaitlistQueue, Course, CourseSystem) using malloc(), calloc(), realloc(), and full freeSystem() cleanup.",
         COBALT, COBALT_SOFT, COBALT_BORDER),
        ("CO2", "Linear Structures & Pointers",
         "Combines contiguous dynamic arrays for O(1) indexed seat lookup with a pointer-linked FIFO queue (front, rear, next) for fair FCFS waitlisting.",
         GREEN, GREEN_SOFT, GREEN_BORDER),
        ("CO4", "Problem Solving & Constraints",
         "Enforces unique Course IDs, cross-structure duplicate USN blocking, overflow queueing, auto-promotion, and 16 verified test cases.",
         AMBER, AMBER_SOFT, AMBER_BORDER),
    ]
    cx = 0.65
    for code, title, desc, col, soft, bdr in cos:
        add_rect(s12, Inches(cx), Inches(1.65), Inches(3.84), Inches(2.05), fill_color=WHITE, border_color=bdr, border_pt=1.3, rounded=True)
        add_pill(s12, Inches(cx + 0.22), Inches(1.88), Inches(0.75), Inches(0.34), code, soft, col, size=11, mono=True)
        add_text(s12, Inches(cx + 0.22), Inches(2.34), Inches(3.4), Inches(0.32), title, size=13.5, color=NAVY, bold=True)
        add_text(s12, Inches(cx + 0.22), Inches(2.7), Inches(3.4), Inches(0.88), desc, size=11, color=TEXT_SEC, line_spacing=1.25)
        cx += 4.09

    # Beyond a lab experiment + future scope
    add_rect(s12, Inches(0.65), Inches(3.98), Inches(6.05), Inches(1.85), fill_color=WHITE, border_color=BORDER_LIGHT, rounded=True)
    add_text(s12, Inches(0.92), Inches(4.16), Inches(5.5), Inches(0.3), "BEYOND A PRESCRIBED LAB EXPERIMENT", size=10, color=COBALT, bold=True, font_name=FONT_MONO)
    add_bullets(s12, Inches(0.92), Inches(4.5), Inches(5.5), Inches(1.2), [
        "Two-tier dynamic memory (Course * + Student * + linked FIFO queue).",
        "Cross-structure atomic promotion triggered by withdrawal or realloc().",
        "Accompanied by PROJECT_REPORT.md and live ElectiveFlow web app.",
    ], size=11.5, color=TEXT_SEC, space_after=6)

    add_rect(s12, Inches(6.98), Inches(3.98), Inches(5.7), Inches(1.85), fill_color=WHITE, border_color=BORDER_LIGHT, rounded=True)
    add_text(s12, Inches(7.24), Inches(4.16), Inches(5.2), Inches(0.3), "FUTURE ENHANCEMENTS", size=10, color=GREEN, bold=True, font_name=FONT_MONO)
    add_bullets(s12, Inches(7.24), Inches(4.5), Inches(5.15), Inches(1.2), [
        "File persistence (save/load courses & waitlists to disk in C).",
        "Prerequisite validation & timetable clash detection per student.",
        "CGPA/seniority-aware priority queue option alongside FCFS mode.",
    ], size=11.5, color=TEXT_SEC, space_after=6)

    # Closing bar
    add_rect(s12, Inches(0.65), Inches(6.08), Inches(12.03), Inches(0.7), fill_color=NAVY, rounded=True)
    add_text(s12, Inches(0.95), Inches(6.22), Inches(8.2), Inches(0.42),
             "Thank You!   ·   Questions & Live Demo Ready", size=16, color=WHITE, bold=True, valign=MSO_ANCHOR.MIDDLE)
    add_text(s12, Inches(9.2), Inches(6.22), Inches(3.2), Inches(0.42),
             "course_registration.c  ·  ElectiveFlow", size=10.5, color=CODE_BLUE,
             font_name=FONT_MONO, align=PP_ALIGN.RIGHT, valign=MSO_ANCHOR.MIDDLE)

    prs.save(str(out_path))
    print(f"SAVED_PPTX: {out_path} ({out_path.stat().st_size} bytes, {len(prs.slides)} slides)")


if __name__ == "__main__":
    out = Path(r"C:\Users\sanja\.gemini\antigravity\scratch\student-course-registration\Student_Course_Registration_Waitlist.pptx")
    shot = Path(r"C:\Users\sanja\.gemini\antigravity\brain\1833f9c2-23b9-483c-b357-21dc456c52af\browser_evidence\fdb0b4f9-0569-4222-bdcc-1a8b5830ad91\final_step_6.png")
    build_deck(out, shot if shot.exists() else None)
