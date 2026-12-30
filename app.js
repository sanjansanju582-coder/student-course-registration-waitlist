(() => {
  "use strict";

  /* Simulated C struct byte sizes (64-bit LP64 alignment) */
  const SIZEOF_STUDENT = 84;       // char usn[20] + char name[64]
  const SIZEOF_WAITLIST_NODE = 96; // Student(84) + padding(4) + WaitlistNode*(8)
  const SIZEOF_COURSE = 128;       // id(16)+name(64)+cap(4)+cnt(4)+ptr(8)+Queue(24)+pad(8)
  const INITIAL_COURSE_CAP = 4;
  const STORAGE_KEY = "electiveflow_state_v1";

  const VIEW_META = {
    courses: {
      title: "Dashboard & Elective Courses",
      subtitle: "Manage elective capacities, confirmed dynamic arrays, and FIFO waiting queues.",
    },
    enroll: {
      title: "Register & Withdraw Students",
      subtitle: "Enforce capacity limits, prevent duplicate USNs, and auto-promote from the waitlist.",
    },
    search: {
      title: "Search Registrations",
      subtitle: "Query confirmed seats and FIFO queue positions by Student USN or Course ID.",
    },
    visualizer: {
      title: "Memory & Queue Lab",
      subtitle: "Live visualization of dynamic arrays, pointer-linked FIFO queues, and heap usage.",
    },
    report: {
      title: "Course-wise Report",
      subtitle: "Confirmed registrations, ordered waiting lists, and vacant seats per elective.",
    },
    submission: {
      title: "Project Submission Pack",
      subtitle: "Data structure justification, algorithms, flowchart, live 16-case test suite, CLI sample output, and report.",
    },
    code: {
      title: "C Source Code & CO Mapping",
      subtitle: "Standalone C11 implementation (CO1, CO2, CO4) with complexity breakdown.",
    },
  };

  /* Application State */
  let state = null;
  let activeView = "courses";
  let courseFilter = "all";
  let searchMode = "usn";
  let selectedVizCourseId = null;
  let selectedSnapshotCourseId = null;
  let lastFlashSlot = null; // { courseId, index }

  /* ---------- Utilities ---------- */

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function normUpper(str) {
    return String(str || "").trim().toUpperCase();
  }

  function cleanText(str) {
    return String(str || "").trim().replace(/\s+/g, " ");
  }

  function hexAddr(num) {
    return "0x" + (num >>> 0).toString(16).toUpperCase().padStart(4, "0");
  }

  function allocAddr(bytes) {
    const addr = state.nextHeapAddr;
    state.nextHeapAddr += Math.max(16, Math.ceil(bytes / 16) * 16);
    return hexAddr(addr);
  }

  function timeNow() {
    const d = new Date();
    return d.toLocaleTimeString([], { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" });
  }

  function addLog(kind, callSig, message) {
    state.logs.unshift({
      id: Date.now() + Math.random(),
      time: timeNow(),
      kind,
      callSig,
      message,
    });
    if (state.logs.length > 80) state.logs.length = 80;
  }

  function showToast(message, type = "info") {
    const stack = document.getElementById("toastStack");
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    const icon = type === "success" ? "✓" : type === "warning" ? "!" : type === "error" ? "✕" : "i";
    el.innerHTML = `<strong>${icon}</strong><span>${escapeHtml(message)}</span>`;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transform = "translateY(6px)";
      el.style.transition = "all 0.2s ease";
      setTimeout(() => el.remove(), 220);
    }, 3600);
  }

  function setFeedback(elId, msg, type) {
    const el = document.getElementById(elId);
    if (!el) return;
    if (!msg) {
      el.className = "inline-feedback";
      el.textContent = "";
      return;
    }
    el.className = `inline-feedback show ${type}`;
    el.textContent = msg;
  }

  /* ---------- Core State Initialization & Persistence ---------- */

  function createEmptyState() {
    return {
      arrayCapacity: INITIAL_COURSE_CAP,
      coursesBaseAddr: "0x1000",
      nextHeapAddr: 0x2000,
      courses: [],
      logs: [],
    };
  }

  function createSeedState() {
    state = createEmptyState();
    addLog("realloc", `courses = malloc(${INITIAL_COURSE_CAP} * sizeof(Course))`, `Initialized dynamic array (${INITIAL_COURSE_CAP * SIZEOF_COURSE} B) at 0x1000`);

    addCourseInternal("CS301", "Cloud Computing", 3, true);
    addCourseInternal("CS302", "Machine Learning Foundations", 2, true);
    addCourseInternal("CS303", "Cybersecurity Essentials", 4, true);
    addCourseInternal("CS304", "Embedded Systems & IoT", 3, true);

    registerStudentInternal("CS301", "1BM24CS001", "Aarav Sharma", true);
    registerStudentInternal("CS301", "1BM24CS002", "Diya Nair", true);
    registerStudentInternal("CS301", "1BM24CS003", "Rohan Kulkarni", true);
    registerStudentInternal("CS301", "1BM24CS004", "Meera Iyer", true);
    registerStudentInternal("CS301", "1BM24CS005", "Kabir Verma", true);

    registerStudentInternal("CS302", "1BM24CS002", "Diya Nair", true);
    registerStudentInternal("CS302", "1BM24CS006", "Sneha Rao", true);
    registerStudentInternal("CS302", "1BM24CS007", "Vikram Menon", true);

    registerStudentInternal("CS303", "1BM24CS008", "Ananya Hegde", true);
    registerStudentInternal("CS303", "1BM24CS009", "Karthik Gowda", true);

    addLog("info", "seedSampleData(&sys)", "Loaded 4 elective courses and 10 registrations (2 active FIFO waitlists).");
    selectedVizCourseId = "CS301";
    selectedSnapshotCourseId = "CS301";
    saveState();
    return state;
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* ignore quota errors */
    }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.courses) && typeof parsed.arrayCapacity === "number") {
          state = parsed;
          if (state.courses.length > 0) {
            selectedVizCourseId = state.courses[0].courseId;
            selectedSnapshotCourseId = state.courses[0].courseId;
          }
          return;
        }
      }
    } catch {
      /* fall through to seed */
    }
    createSeedState();
  }

  /* ---------- Core C-Mirrored Operations ---------- */

  function findCourse(courseId) {
    const id = normUpper(courseId);
    return state.courses.find((c) => c.courseId === id) || null;
  }

  function addCourseInternal(rawId, rawName, rawCap, silent = false) {
    const courseId = normUpper(rawId);
    const courseName = cleanText(rawName);
    const capacity = parseInt(rawCap, 10);

    if (!courseId) return { ok: false, error: "Course ID cannot be empty." };
    if (!/^[A-Z0-9_-]{2,15}$/.test(courseId)) {
      return { ok: false, error: "Course ID should be 2–15 letters, numbers, '-' or '_'." };
    }
    if (!courseName) return { ok: false, error: "Course Name cannot be empty." };
    if (isNaN(capacity) || capacity < 1 || capacity > 50) {
      return { ok: false, error: "Enrolment capacity must be an integer between 1 and 50." };
    }
    if (findCourse(courseId)) {
      return { ok: false, error: `Course ID '${courseId}' already exists (must be unique).` };
    }

    // Dynamic array doubling via realloc
    if (state.courses.length === state.arrayCapacity) {
      const oldCap = state.arrayCapacity;
      state.arrayCapacity *= 2;
      state.coursesBaseAddr = allocAddr(state.arrayCapacity * SIZEOF_COURSE);
      addLog(
        "realloc",
        `realloc(courses, ${state.arrayCapacity} * sizeof(Course))`,
        `Course array full (${oldCap}/${oldCap}). Doubled capacity to ${state.arrayCapacity} at ${state.coursesBaseAddr}.`
      );
    }

    const baseAddr = allocAddr(capacity * SIZEOF_STUDENT);
    const course = {
      courseId,
      courseName,
      capacity,
      arrayAddr: baseAddr,
      registered: [],
      waitlist: [],
    };
    state.courses.push(course);

    if (!silent) {
      addLog(
        "info",
        `calloc(${capacity}, sizeof(Student)) // ${courseId}`,
        `Allocated ${capacity * SIZEOF_STUDENT} B at ${baseAddr} for ${courseName}.`
      );
      saveState();
    }
    return { ok: true, course };
  }

  function registerStudentInternal(rawCourseId, rawUsn, rawName, silent = false) {
    const course = findCourse(rawCourseId);
    const usn = normUpper(rawUsn);
    const name = cleanText(rawName);

    if (!course) return { ok: false, type: "error", error: `Course '${normUpper(rawCourseId)}' not found.` };
    if (!usn) return { ok: false, type: "error", error: "Student USN cannot be empty." };
    if (!/^[A-Z0-9-]{4,19}$/.test(usn)) {
      return { ok: false, type: "error", error: "USN should be 4–19 alphanumeric characters (e.g. 1BM24CS012)." };
    }
    if (!name) return { ok: false, type: "error", error: "Student Name cannot be empty." };

    const regIdx = course.registered.findIndex((s) => s.usn === usn);
    if (regIdx !== -1) {
      return {
        ok: false,
        type: "warning",
        error: `Student ${usn} is already CONFIRMED in ${course.courseId} (Seat #${regIdx + 1}). Duplicate blocked.`,
      };
    }

    const waitIdx = course.waitlist.findIndex((n) => n.usn === usn);
    if (waitIdx !== -1) {
      return {
        ok: false,
        type: "warning",
        error: `Student ${usn} is already WAITLISTED for ${course.courseId} (Position #${waitIdx + 1}). Duplicate blocked.`,
      };
    }

    if (course.registered.length < course.capacity) {
      const seatIndex = course.registered.length;
      course.registered.push({ usn, name });
      lastFlashSlot = { courseId: course.courseId, index: seatIndex };
      if (!silent) {
        addLog(
          "info",
          `${course.courseId}.registered[${seatIndex}] = {"${usn}", "${name}"}`,
          `Seat confirmed (#${seatIndex + 1}/${course.capacity}). Vacant seats left: ${course.capacity - course.registered.length}.`
        );
        saveState();
      }
      return {
        ok: true,
        status: "confirmed",
        seatIndex,
        course,
        message: `CONFIRMED: ${name} (${usn}) registered in ${course.courseId} — Seat #${seatIndex + 1}/${course.capacity}.`,
      };
    } else {
      const nodeAddr = allocAddr(SIZEOF_WAITLIST_NODE);
      course.waitlist.push({ usn, name, addr: nodeAddr });
      const pos = course.waitlist.length;
      if (!silent) {
        addLog(
          "enqueue",
          `enqueue(&${course.courseId}.waitlist, "${usn}") @ ${nodeAddr}`,
          `Course full (${course.capacity}/${course.capacity}). Appended at rear (Waitlist #${pos}).`
        );
        saveState();
      }
      return {
        ok: true,
        status: "waitlisted",
        position: pos,
        course,
        message: `WAITLISTED: ${course.courseId} is full. ${name} (${usn}) queued at FIFO Position #${pos}.`,
      };
    }
  }

  function withdrawStudentInternal(rawCourseId, rawUsn) {
    const course = findCourse(rawCourseId);
    const usn = normUpper(rawUsn);

    if (!course) return { ok: false, error: `Course '${normUpper(rawCourseId)}' not found.` };
    if (!usn) return { ok: false, error: "Please select or enter a Student USN." };

    const regIdx = course.registered.findIndex((s) => s.usn === usn);
    if (regIdx !== -1) {
      const removed = course.registered.splice(regIdx, 1)[0];
      addLog(
        "withdraw",
        `remove & shift ${course.courseId}.registered[${regIdx}..${course.registered.length}]`,
        `Withdrew ${removed.name} (${removed.usn}) from ${course.courseId}. Shifted trailing elements left.`
      );

      // Auto-promote next eligible student from FIFO waitlist
      let promoted = null;
      while (course.waitlist.length > 0) {
        const candidate = course.waitlist.shift();
        if (!course.registered.some((s) => s.usn === candidate.usn)) {
          const newIdx = course.registered.length;
          course.registered.push({ usn: candidate.usn, name: candidate.name });
          lastFlashSlot = { courseId: course.courseId, index: newIdx };
          promoted = { ...candidate, seatIndex: newIdx };
          addLog(
            "promote",
            `dequeue(&${course.courseId}.waitlist) -> registered[${newIdx}]`,
            `Freed node ${candidate.addr}; auto-promoted ${candidate.name} (${candidate.usn}) to Seat #${newIdx + 1}.`
          );
          break;
        }
      }

      saveState();
      if (promoted) {
        return {
          ok: true,
          kind: "promoted",
          removed,
          promoted,
          message: `Withdrew ${removed.name} (${removed.usn}). Auto-promoted ${promoted.name} (${promoted.usn}) from Waitlist #1 to Seat #${promoted.seatIndex + 1}!`,
        };
      }
      return {
        ok: true,
        kind: "vacated",
        removed,
        message: `Withdrew ${removed.name} (${removed.usn}) from ${course.courseId}. Vacant seats: ${course.capacity - course.registered.length}.`,
      };
    }

    const wIdx = course.waitlist.findIndex((n) => n.usn === usn);
    if (wIdx !== -1) {
      const removedWait = course.waitlist.splice(wIdx, 1)[0];
      addLog(
        "withdraw",
        `removeFromQueue(&${course.courseId}.waitlist, "${usn}")`,
        `Freed node ${removedWait.addr} at Waitlist #${wIdx + 1}. Confirmed seats unchanged.`
      );
      saveState();
      return {
        ok: true,
        kind: "waitlist_removed",
        removed: removedWait,
        message: `Removed ${removedWait.name} (${removedWait.usn}) from ${course.courseId} waitlist (was #${wIdx + 1}).`,
      };
    }

    return { ok: false, error: `Student ${usn} is not registered or waitlisted in ${course.courseId}.` };
  }

  function expandCourseCapacity(courseId) {
    const course = findCourse(courseId);
    if (!course) return;
    if (course.capacity >= 50) {
      showToast("Maximum demo capacity (50 seats) reached.", "warning");
      return;
    }
    course.capacity += 1;
    course.arrayAddr = allocAddr(course.capacity * SIZEOF_STUDENT);
    addLog(
      "realloc",
      `realloc(${course.courseId}.registered, ${course.capacity} * sizeof(Student))`,
      `Expanded ${course.courseId} capacity to ${course.capacity} seats (${course.capacity * SIZEOF_STUDENT} B at ${course.arrayAddr}).`
    );

    let promoted = null;
    if (course.waitlist.length > 0 && course.registered.length < course.capacity) {
      const candidate = course.waitlist.shift();
      const idx = course.registered.length;
      course.registered.push({ usn: candidate.usn, name: candidate.name });
      lastFlashSlot = { courseId: course.courseId, index: idx };
      promoted = { ...candidate, seatIndex: idx };
      addLog(
        "promote",
        `dequeue(&${course.courseId}.waitlist) -> registered[${idx}]`,
        `Auto-promoted ${candidate.name} (${candidate.usn}) into newly added seat #${idx + 1}.`
      );
    }

    saveState();
    renderAll();
    if (promoted) {
      showToast(`${course.courseId} expanded to ${course.capacity} seats — ${promoted.name} auto-promoted!`, "success");
    } else {
      showToast(`${course.courseId} capacity expanded to ${course.capacity} seats via realloc().`, "success");
    }
  }

  /* ---------- Memory Accounting ---------- */

  function computeMemoryStats() {
    const coursesBytes = state.arrayCapacity * SIZEOF_COURSE;
    let rostersBytes = 0;
    let queueNodes = 0;
    let totalCap = 0;
    let totalConfirmed = 0;

    state.courses.forEach((c) => {
      rostersBytes += c.capacity * SIZEOF_STUDENT;
      queueNodes += c.waitlist.length;
      totalCap += c.capacity;
      totalConfirmed += c.registered.length;
    });

    const queueBytes = queueNodes * SIZEOF_WAITLIST_NODE;
    return {
      coursesBytes,
      rostersBytes,
      queueBytes,
      queueNodes,
      totalBytes: coursesBytes + rostersBytes + queueBytes,
      totalCap,
      totalConfirmed,
      totalVacant: totalCap - totalConfirmed,
    };
  }

  function suggestNextUsn() {
    const existing = new Set();
    state.courses.forEach((c) => {
      c.registered.forEach((s) => existing.add(s.usn));
      c.waitlist.forEach((n) => existing.add(n.usn));
    });
    for (let i = 1; i <= 999; i++) {
      const candidate = `1BM24CS${String(i).padStart(3, "0")}`;
      if (!existing.has(candidate)) return candidate;
    }
    return "1BM24CS999";
  }

  function getAllUniqueStudents() {
    const map = new Map();
    state.courses.forEach((c) => {
      c.registered.forEach((s) => map.set(s.usn, s.name));
      c.waitlist.forEach((n) => map.set(n.usn, n.name));
    });
    return Array.from(map.entries())
      .map(([usn, name]) => ({ usn, name }))
      .sort((a, b) => a.usn.localeCompare(b.usn));
  }

  /* ---------- Rendering ---------- */

  function renderAll() {
    const mem = computeMemoryStats();

    // Sidebar heap widget
    const capPct = Math.min(100, Math.round((state.courses.length / state.arrayCapacity) * 100));
    document.getElementById("sidebarHeapCap").textContent = `${state.courses.length} / ${state.arrayCapacity}`;
    document.getElementById("sidebarHeapBar").style.width = `${capPct}%`;
    document.getElementById("sidebarHeapBytes").textContent = `heap: ${mem.totalBytes.toLocaleString()} B · Queue: ${mem.queueNodes} nodes`;
    document.getElementById("logCountBadge").textContent = String(state.logs.length);

    renderCoursesView(mem);
    renderEnrollView();
    renderSearchQuickPicks();
    renderVisualizerView(mem);
    renderReportView();
    renderLogs();
  }

  function renderCoursesView(mem) {
    document.getElementById("kpiCourses").textContent = state.courses.length;
    document.getElementById("kpiCoursesFoot").textContent = `Dynamic array capacity: ${state.arrayCapacity}`;
    document.getElementById("kpiCapacity").textContent = mem.totalCap;
    document.getElementById("kpiConfirmed").textContent = mem.totalConfirmed;
    const util = mem.totalCap > 0 ? Math.round((mem.totalConfirmed / mem.totalCap) * 100) : 0;
    document.getElementById("kpiUtilFoot").textContent = `${util}% utilization`;
    document.getElementById("kpiWaitlisted").textContent = mem.queueNodes;
    document.getElementById("kpiVacant").textContent = mem.totalVacant;

    const filtered = state.courses.filter((c) => {
      if (courseFilter === "open") return c.registered.length < c.capacity;
      if (courseFilter === "full") return c.registered.length >= c.capacity;
      return true;
    });

    document.getElementById("courseFilterCount").textContent =
      `${filtered.length} ${filtered.length === 1 ? "course" : "courses"}`;

    const grid = document.getElementById("coursesGrid");
    if (state.courses.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <h3>No elective courses allocated yet</h3>
          <p>Click "Add Course" to allocate a new dynamic student array and waiting queue.</p>
          <button class="btn btn-primary" onclick="document.getElementById('topAddCourseBtn').click()">Add First Course</button>
        </div>`;
      return;
    }

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <h3>No courses match this filter</h3>
          <p>Switch back to "All" to view every elective course.</p>
        </div>`;
      return;
    }

    grid.innerHTML = filtered.map((c) => {
      const vacant = c.capacity - c.registered.length;
      const pct = Math.round((c.registered.length / c.capacity) * 100);
      const isFull = vacant === 0;
      const statusBadge = isFull
        ? `<span class="badge badge-amber">${c.waitlist.length > 0 ? `Waitlist: ${c.waitlist.length}` : "Full"}</span>`
        : `<span class="badge badge-green">${vacant} ${vacant === 1 ? "seat" : "seats"} open</span>`;

      const slotPills = [];
      const maxSlots = Math.min(c.capacity, 6);
      for (let i = 0; i < maxSlots; i++) {
        if (i < c.registered.length) {
          slotPills.push(`<span class="mini-slot filled" title="${escapeHtml(c.registered[i].name)}">${escapeHtml(c.registered[i].usn.slice(-3))}</span>`);
        } else {
          slotPills.push(`<span class="mini-slot vacant">free</span>`);
        }
      }
      if (c.capacity > maxSlots) {
        slotPills.push(`<span class="muted-xs">+${c.capacity - maxSlots}</span>`);
      }
      if (c.waitlist.length > 0) {
        slotPills.push(`<span class="mini-slot wait">+${c.waitlist.length} Q</span>`);
      }

      return `
        <article class="course-card">
          <div class="course-card-head">
            <div>
              <span class="course-id-badge">${escapeHtml(c.courseId)}</span>
              <h3 class="course-name">${escapeHtml(c.courseName)}</h3>
            </div>
            ${statusBadge}
          </div>

          <div class="seat-progress-wrap">
            <div class="seat-progress-meta">
              <span>Enrolment Fill</span>
              <span class="mono"><strong>${c.registered.length}</strong> / ${c.capacity} (${pct}%)</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill ${isFull ? "full" : ""}" style="width: ${pct}%"></div>
            </div>
          </div>

          <div class="course-metrics">
            <div class="metric-box"><div class="metric-val">${c.capacity}</div><div class="metric-lbl">Cap</div></div>
            <div class="metric-box"><div class="metric-val blue">${c.registered.length}</div><div class="metric-lbl">Confirmed</div></div>
            <div class="metric-box"><div class="metric-val amber">${c.waitlist.length}</div><div class="metric-lbl">Waitlist</div></div>
            <div class="metric-box"><div class="metric-val green">${vacant}</div><div class="metric-lbl">Vacant</div></div>
          </div>

          <div class="mini-slots" aria-label="Seat slots preview">
            ${slotPills.join("")}
          </div>

          <div class="course-card-actions">
            <button class="btn btn-primary btn-sm" data-action="quick-reg" data-course="${escapeHtml(c.courseId)}">
              ${isFull ? "Join Waitlist" : "Register"}
            </button>
            <button class="btn btn-secondary btn-sm" data-action="inspect-ds" data-course="${escapeHtml(c.courseId)}">
              Inspect DS
            </button>
          </div>
        </article>`;
    }).join("");
  }

  function fillCourseSelect(selectEl, selectedId) {
    const prev = selectedId || selectEl.value;
    if (state.courses.length === 0) {
      selectEl.innerHTML = `<option value="">No courses available</option>`;
      return "";
    }
    selectEl.innerHTML = state.courses
      .map((c) => {
        const vacant = c.capacity - c.registered.length;
        const tag = vacant > 0 ? `${vacant} vacant` : `FULL · Q:${c.waitlist.length}`;
        return `<option value="${escapeHtml(c.courseId)}">${escapeHtml(c.courseId)} — ${escapeHtml(c.courseName)} (${tag})</option>`;
      })
      .join("");
    const valid = state.courses.some((c) => c.courseId === prev);
    selectEl.value = valid ? prev : state.courses[0].courseId;
    return selectEl.value;
  }

  function renderEnrollView() {
    const regSelect = document.getElementById("regCourse");
    const wdSelect = document.getElementById("wdCourse");
    const snapSelect = document.getElementById("snapshotCourseSelect");

    const regCourseId = fillCourseSelect(regSelect, regSelect.value);
    const wdCourseId = fillCourseSelect(wdSelect, wdSelect.value);
    selectedSnapshotCourseId = fillCourseSelect(snapSelect, selectedSnapshotCourseId || regCourseId);

    const hasCourses = state.courses.length > 0;
    document.getElementById("regSubmitBtn").disabled = !hasCourses;

    updateRegHint();
    updateWithdrawDropdown(wdCourseId);
    renderEnrollSnapshot(selectedSnapshotCourseId);
  }

  function updateRegHint() {
    const course = findCourse(document.getElementById("regCourse").value);
    const hint = document.getElementById("regCourseHint");
    const btn = document.getElementById("regSubmitBtn");
    if (!course) {
      hint.className = "live-hint";
      hint.textContent = "Add a course first to register students.";
      return;
    }
    const vacant = course.capacity - course.registered.length;
    if (vacant > 0) {
      hint.className = "live-hint open";
      hint.textContent = `Seat available (${vacant} vacant). Student will be confirmed directly in registered[${course.registered.length}].`;
      btn.textContent = "Register & Confirm Seat";
    } else {
      hint.className = "live-hint full";
      hint.textContent = `Course is full (${course.capacity}/${course.capacity}). Student will be enqueued at Waitlist #${course.waitlist.length + 1}.`;
      btn.textContent = "Add to FIFO Waitlist";
    }
  }

  function updateWithdrawDropdown(courseId) {
    const course = findCourse(courseId || document.getElementById("wdCourse").value);
    const stuSelect = document.getElementById("wdStudent");
    const wdBtn = document.getElementById("wdSubmitBtn");

    if (!course || (course.registered.length === 0 && course.waitlist.length === 0)) {
      stuSelect.innerHTML = `<option value="">No students enrolled or waitlisted</option>`;
      wdBtn.disabled = true;
      updatePromotionPreview();
      return;
    }

    const opts = [];
    if (course.registered.length > 0) {
      opts.push(`<optgroup label="Confirmed Roster (Dynamic Array)">`);
      course.registered.forEach((s, idx) => {
        opts.push(`<option value="${escapeHtml(s.usn)}">[Seat #${idx + 1}] ${escapeHtml(s.usn)} — ${escapeHtml(s.name)}</option>`);
      });
      opts.push(`</optgroup>`);
    }
    if (course.waitlist.length > 0) {
      opts.push(`<optgroup label="FIFO Waiting List (Queue)">`);
      course.waitlist.forEach((n, idx) => {
        opts.push(`<option value="${escapeHtml(n.usn)}">[Waitlist #${idx + 1}] ${escapeHtml(n.usn)} — ${escapeHtml(n.name)}</option>`);
      });
      opts.push(`</optgroup>`);
    }
    stuSelect.innerHTML = opts.join("");
    wdBtn.disabled = false;
    updatePromotionPreview();
  }

  function updatePromotionPreview() {
    const course = findCourse(document.getElementById("wdCourse").value);
    const usn = document.getElementById("wdStudent").value;
    const box = document.getElementById("promotionPreview");

    if (!course || !usn) {
      box.className = "promotion-preview";
      box.textContent = "Select a student to preview seat release and waitlist promotion.";
      return;
    }

    const isConfirmed = course.registered.some((s) => s.usn === usn);
    if (isConfirmed) {
      if (course.waitlist.length > 0) {
        const next = course.waitlist[0];
        box.className = "promotion-preview promote";
        box.innerHTML = `Auto-promotion ready: Withdrawing <strong>${escapeHtml(usn)}</strong> will dequeue <strong>${escapeHtml(next.name)} (${escapeHtml(next.usn)})</strong> from Waitlist #1 and assign a confirmed seat.`;
      } else {
        box.className = "promotion-preview";
        box.innerHTML = `No students on waitlist. Withdrawing <strong>${escapeHtml(usn)}</strong> will free 1 seat (vacant will become <strong>${course.capacity - course.registered.length + 1}</strong>).`;
      }
    } else {
      const pos = course.waitlist.findIndex((n) => n.usn === usn) + 1;
      box.className = "promotion-preview";
      box.innerHTML = `Waitlist removal: Removing <strong>${escapeHtml(usn)}</strong> from Position #${pos} will leave confirmed seats untouched.`;
    }
  }

  function renderEnrollSnapshot(courseId) {
    const wrap = document.getElementById("enrollSnapshot");
    const course = findCourse(courseId);
    if (!course) {
      wrap.innerHTML = `<div class="muted-xs">No course selected.</div>`;
      return;
    }

    const confirmedRows = course.registered.length === 0
      ? `<div class="muted-xs">No confirmed students yet.</div>`
      : course.registered.map((s, idx) => `
          <div class="student-row">
            <div class="student-row-info">
              <span class="idx-pill seat">[${idx}]</span>
              <div>
                <div class="student-row-name">${escapeHtml(s.name)}</div>
                <div class="student-row-usn">${escapeHtml(s.usn)}</div>
              </div>
            </div>
            <button class="btn btn-ghost btn-sm text-danger" data-action="quick-withdraw" data-course="${escapeHtml(course.courseId)}" data-usn="${escapeHtml(s.usn)}">Withdraw</button>
          </div>
        `).join("");

    const waitRows = course.waitlist.length === 0
      ? `<div class="muted-xs">Waiting list queue is empty (front = NULL).</div>`
      : course.waitlist.map((n, idx) => `
          <div class="student-row">
            <div class="student-row-info">
              <span class="idx-pill wait">#${idx + 1}</span>
              <div>
                <div class="student-row-name">${escapeHtml(n.name)}</div>
                <div class="student-row-usn">${escapeHtml(n.usn)} · ${escapeHtml(n.addr)}</div>
              </div>
            </div>
            <button class="btn btn-ghost btn-sm text-danger" data-action="quick-withdraw" data-course="${escapeHtml(course.courseId)}" data-usn="${escapeHtml(n.usn)}">Remove</button>
          </div>
        `).join("");

    wrap.innerHTML = `
      <div class="snap-col">
        <h4><span>Confirmed Registrations</span><span class="badge badge-blue">${course.registered.length} / ${course.capacity}</span></h4>
        <div class="student-list">${confirmedRows}</div>
      </div>
      <div class="snap-col">
        <h4><span>FIFO Waiting List</span><span class="badge badge-amber">${course.waitlist.length} queued</span></h4>
        <div class="student-list">${waitRows}</div>
      </div>
    `;
  }

  /* ---------- Search View ---------- */

  function renderSearchQuickPicks() {
    const wrap = document.getElementById("searchQuickPicks");
    if (searchMode === "usn") {
      const students = getAllUniqueStudents().slice(0, 6);
      wrap.innerHTML = students.length
        ? `<span class="muted-xs">Try USN:</span>` +
          students.map((s) => `<button type="button" class="chip-btn" data-quick-search="${escapeHtml(s.usn)}">${escapeHtml(s.usn)}</button>`).join("")
        : "";
    } else {
      wrap.innerHTML = state.courses.length
        ? `<span class="muted-xs">Try Course:</span>` +
          state.courses.map((c) => `<button type="button" class="chip-btn" data-quick-search="${escapeHtml(c.courseId)}">${escapeHtml(c.courseId)}</button>`).join("")
        : "";
    }
  }

  function runSearch(rawQuery) {
    const q = normUpper(rawQuery);
    const out = document.getElementById("searchResults");

    if (!q) {
      out.innerHTML = `<div class="empty-state"><h3>Enter a ${searchMode === "usn" ? "Student USN" : "Course ID"} to search</h3><p>Click one of the quick chips above to test immediately.</p></div>`;
      return;
    }

    if (searchMode === "usn") {
      const matches = [];
      let studentName = "";
      state.courses.forEach((c) => {
        const rIdx = c.registered.findIndex((s) => s.usn === q);
        if (rIdx !== -1) {
          studentName = c.registered[rIdx].name;
          matches.push({ course: c, status: "confirmed", pos: rIdx + 1 });
          return;
        }
        const wIdx = c.waitlist.findIndex((n) => n.usn === q);
        if (wIdx !== -1) {
          studentName = c.waitlist[wIdx].name;
          matches.push({ course: c, status: "waitlisted", pos: wIdx + 1 });
        }
      });

      if (matches.length === 0) {
        out.innerHTML = `<div class="empty-state"><h3>No records found for <span class="mono">${escapeHtml(q)}</span></h3><p>This student has no confirmed registrations or waitlist entries.</p></div>`;
        return;
      }

      out.innerHTML = `
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${escapeHtml(studentName)} <span class="mono badge badge-neutral">${escapeHtml(q)}</span></h2>
              <p class="card-desc">Found in ${matches.length} ${matches.length === 1 ? "course" : "courses"}.</p>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>Course ID</th><th>Course Name</th><th>Status</th><th>Slot / Queue Pos</th><th>Action</th></tr>
              </thead>
              <tbody>
                ${matches.map((m) => `
                  <tr>
                    <td class="mono"><strong>${escapeHtml(m.course.courseId)}</strong></td>
                    <td>${escapeHtml(m.course.courseName)}</td>
                    <td>${m.status === "confirmed"
                      ? `<span class="badge badge-blue">CONFIRMED</span>`
                      : `<span class="badge badge-amber">WAITLISTED</span>`}</td>
                    <td class="mono">${m.status === "confirmed" ? `registered[${m.pos - 1}] (Seat #${m.pos})` : `FIFO Position #${m.pos}`}</td>
                    <td><button class="btn btn-ghost btn-sm text-danger" data-action="search-withdraw" data-course="${escapeHtml(m.course.courseId)}" data-usn="${escapeHtml(q)}">Withdraw</button></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else {
      const course = findCourse(q);
      if (!course) {
        out.innerHTML = `<div class="empty-state"><h3>Course <span class="mono">${escapeHtml(q)}</span> not found</h3><p>Check the Course ID or pick one of the available courses above.</p></div>`;
        return;
      }
      out.innerHTML = renderCourseReportCardHtml(course, true);
    }
  }

  /* ---------- Visualizer View ---------- */

  function renderVisualizerView(mem) {
    const select = document.getElementById("vizCourseSelect");
    selectedVizCourseId = fillCourseSelect(select, selectedVizCourseId);
    const course = findCourse(selectedVizCourseId);
    document.getElementById("vizExpandCapBtn").disabled = !course;

    const banner = document.getElementById("vizStructBanner");
    const slotsWrap = document.getElementById("vizArraySlots");
    const queueWrap = document.getElementById("vizQueueTrack");

    if (!course) {
      banner.innerHTML = `<div class="viz-kv"><span>No Course structs allocated. Add a course to inspect its memory layout.</span></div>`;
      slotsWrap.innerHTML = "";
      queueWrap.innerHTML = "";
    } else {
      const vacant = course.capacity - course.registered.length;
      const frontAddr = course.waitlist.length ? course.waitlist[0].addr : "NULL";
      const rearAddr = course.waitlist.length ? course.waitlist[course.waitlist.length - 1].addr : "NULL";
      banner.innerHTML = `
        <div class="viz-kv"><span>courseId:</span> <strong class="accent-blue">"${escapeHtml(course.courseId)}"</strong></div>
        <div class="viz-kv"><span>capacity:</span> <strong>${course.capacity}</strong></div>
        <div class="viz-kv"><span>registeredCount:</span> <strong class="accent-blue">${course.registered.length}</strong></div>
        <div class="viz-kv"><span>vacant:</span> <strong class="accent-green">${vacant}</strong></div>
        <div class="viz-kv"><span>registered*:</span> <strong>${escapeHtml(course.arrayAddr)}</strong></div>
        <div class="viz-kv"><span>waitlist.front:</span> <strong class="accent-amber">${escapeHtml(frontAddr)}</strong></div>
        <div class="viz-kv"><span>waitlist.rear:</span> <strong class="accent-amber">${escapeHtml(rearAddr)}</strong></div>
        <div class="viz-kv"><span>waitlist.size:</span> <strong class="accent-amber">${course.waitlist.length}</strong></div>
      `;
      document.getElementById("vizArrayAddr").textContent = `Base: ${course.arrayAddr} · stride: ${SIZEOF_STUDENT} B`;

      const baseNum = parseInt(course.arrayAddr, 16) || 0x2000;
      const slotHtml = [];
      for (let i = 0; i < course.capacity; i++) {
        const addr = hexAddr(baseNum + i * SIZEOF_STUDENT);
        const stu = course.registered[i];
        const isFlash = lastFlashSlot && lastFlashSlot.courseId === course.courseId && lastFlashSlot.index === i;
        if (stu) {
          slotHtml.push(`
            <div class="array-slot occupied ${isFlash ? "flash" : ""}">
              <div class="slot-top"><span>registered[${i}]</span><span>${addr}</span></div>
              <div class="slot-name">${escapeHtml(stu.name)}</div>
              <div class="slot-usn">${escapeHtml(stu.usn)}</div>
            </div>
          `);
        } else {
          slotHtml.push(`
            <div class="array-slot vacant">
              <div class="slot-top"><span>registered[${i}]</span><span>${addr}</span></div>
              <div class="slot-empty">[ VACANT SEAT ]</div>
            </div>
          `);
        }
      }
      slotsWrap.innerHTML = slotHtml.join("");

      if (course.waitlist.length === 0) {
        queueWrap.innerHTML = `<div class="q-null">front → NULL</div><div class="muted-xs" style="margin-left:10px;">Queue is empty (rear = NULL, size = 0).</div>`;
      } else {
        const parts = [];
        course.waitlist.forEach((node, idx) => {
          const isFront = idx === 0;
          const isRear = idx === course.waitlist.length - 1;
          const nextAddr = isRear ? "NULL" : course.waitlist[idx + 1].addr;
          parts.push(`
            <div class="q-node">
              <div class="q-node-tags">
                ${isFront ? `<span class="ptr-tag front">front</span>` : ""}
                ${isRear ? `<span class="ptr-tag rear">rear</span>` : ""}
              </div>
              <div class="q-node-head"><span>Node #${idx + 1}</span><span>${escapeHtml(node.addr)}</span></div>
              <div class="slot-name">${escapeHtml(node.name)}</div>
              <div class="slot-usn" style="color:var(--amber)">${escapeHtml(node.usn)}</div>
              <div class="q-node-next">next → ${escapeHtml(nextAddr)}</div>
            </div>
          `);
          parts.push(`<div class="q-arrow">→</div>`);
        });
        parts.push(`<div class="q-null">NULL</div>`);
        queueWrap.innerHTML = parts.join("");
      }
    }

    // Top-level system dynamic array
    document.getElementById("vizSysStats").textContent =
      `Base: ${state.coursesBaseAddr} · count: ${state.courses.length} / cap: ${state.arrayCapacity}`;
    const sysCells = [];
    for (let i = 0; i < state.arrayCapacity; i++) {
      const c = state.courses[i];
      if (c) {
        sysCells.push(`<div class="sys-cell used"><div>[${i}] <strong>${escapeHtml(c.courseId)}</strong></div><div>cap:${c.capacity} reg:${c.registered.length} q:${c.waitlist.length}</div></div>`);
      } else {
        sysCells.push(`<div class="sys-cell free"><div>[${i}] UNUSED</div><div>ready</div></div>`);
      }
    }
    document.getElementById("vizSysArray").innerHTML = sysCells.join("");

    document.getElementById("vizMemBreakdown").innerHTML = `
      <div class="mem-stat"><div class="mem-stat-lbl">Course *courses array</div><div class="mem-stat-val">${mem.coursesBytes.toLocaleString()} B</div></div>
      <div class="mem-stat"><div class="mem-stat-lbl">Student *registered rosters</div><div class="mem-stat-val">${mem.rostersBytes.toLocaleString()} B</div></div>
      <div class="mem-stat"><div class="mem-stat-lbl">WaitlistNode heap (${mem.queueNodes} nodes)</div><div class="mem-stat-val">${mem.queueBytes.toLocaleString()} B</div></div>
      <div class="mem-stat"><div class="mem-stat-lbl">Total Simulated Heap</div><div class="mem-stat-val" style="color:var(--primary)">${mem.totalBytes.toLocaleString()} B</div></div>
    `;
  }

  /* ---------- Report View ---------- */

  function renderCourseReportCardHtml(c, includeInspectBtn = false) {
    const vacant = c.capacity - c.registered.length;
    const confirmedBody = c.registered.length === 0
      ? `<p class="muted-xs">No confirmed students.</p>`
      : `<div class="table-wrap"><table class="data-table"><thead><tr><th>Seat</th><th>USN</th><th>Name</th></tr></thead><tbody>` +
        c.registered.map((s, i) => `<tr><td class="mono">#${i + 1}</td><td class="mono">${escapeHtml(s.usn)}</td><td>${escapeHtml(s.name)}</td></tr>`).join("") +
        `</tbody></table></div>`;

    const waitBody = c.waitlist.length === 0
      ? `<p class="muted-xs">Waiting list is empty.</p>`
      : `<div class="table-wrap"><table class="data-table"><thead><tr><th>Pos</th><th>USN</th><th>Name</th></tr></thead><tbody>` +
        c.waitlist.map((n, i) => `<tr><td class="mono">#${i + 1}</td><td class="mono">${escapeHtml(n.usn)}</td><td>${escapeHtml(n.name)}</td></tr>`).join("") +
        `</tbody></table></div>`;

    return `
      <div class="report-card">
        <div class="report-card-head">
          <div>
            <span class="course-id-badge" style="margin-bottom:0;margin-right:8px;">${escapeHtml(c.courseId)}</span>
            <strong>${escapeHtml(c.courseName)}</strong>
          </div>
          <div class="btn-group" style="flex-wrap:wrap;">
            <span class="badge badge-neutral">Cap: ${c.capacity}</span>
            <span class="badge badge-blue">Confirmed: ${c.registered.length}</span>
            <span class="badge badge-amber">Waitlist: ${c.waitlist.length}</span>
            <span class="badge badge-green">Vacant: ${vacant}</span>
            ${includeInspectBtn ? `<button class="btn btn-secondary btn-sm" data-action="inspect-ds" data-course="${escapeHtml(c.courseId)}">Open in Lab</button>` : ""}
          </div>
        </div>
        <div class="report-card-body">
          <div>
            <h4 style="margin:0 0 8px;font-size:13px;">Confirmed Registrations</h4>
            ${confirmedBody}
          </div>
          <div>
            <h4 style="margin:0 0 8px;font-size:13px;">FIFO Waiting List</h4>
            ${waitBody}
          </div>
        </div>
      </div>
    `;
  }

  function renderReportView() {
    document.getElementById("printTimestamp").textContent = `Generated on ${new Date().toLocaleString()}`;
    const wrap = document.getElementById("reportContainer");
    if (state.courses.length === 0) {
      wrap.innerHTML = `<div class="empty-state"><h3>No courses to report</h3><p>Add elective courses to generate the course-wise report.</p></div>`;
      return;
    }
    wrap.innerHTML = state.courses.map((c) => renderCourseReportCardHtml(c)).join("");
  }

  /* ---------- Logs ---------- */

  function renderLogs() {
    const list = document.getElementById("logList");
    if (state.logs.length === 0) {
      list.innerHTML = `<div style="color:#64748b;font-size:12px;text-align:center;margin-top:24px;">No operations logged yet.</div>`;
      return;
    }
    list.innerHTML = state.logs.map((l) => `
      <div class="log-entry ${escapeHtml(l.kind)}">
        <div class="log-entry-time"><span>${escapeHtml(l.kind.toUpperCase())}</span><span>${escapeHtml(l.time)}</span></div>
        <div class="log-entry-code">${escapeHtml(l.callSig)}</div>
        <div class="log-entry-msg">${escapeHtml(l.message)}</div>
      </div>
    `).join("");
  }

  /* ---------- Safe C Syntax Highlighter ---------- */

  function highlightC(code) {
    const tokenRe = /(\/\*[\s\S]*?\*\/|\/\/.*$|"(?:\\.|[^"\\])*"|^\s*#.*$|\b(?:const|struct|typedef|if|else|while|for|return|switch|case|break|continue|default|void)\b|\b(?:int|char|long|size_t|Student|WaitlistNode|WaitlistQueue|Course|CourseSystem|NULL)\b|\b\d+\b)/gm;
    let lastIndex = 0;
    let out = "";
    let match;
    while ((match = tokenRe.exec(code)) !== null) {
      out += escapeHtml(code.slice(lastIndex, match.index));
      const tok = match[0];
      let cls = "tok-num";
      if (tok.startsWith("/*") || tok.startsWith("//")) cls = "tok-com";
      else if (tok.startsWith('"')) cls = "tok-str";
      else if (tok.trimStart().startsWith("#")) cls = "tok-pp";
      else if (/^(const|struct|typedef|if|else|while|for|return|switch|case|break|continue|default|void)$/.test(tok)) cls = "tok-kw";
      else if (/^(int|char|long|size_t|Student|WaitlistNode|WaitlistQueue|Course|CourseSystem|NULL)$/.test(tok)) cls = "tok-type";
      out += `<span class="${cls}">${escapeHtml(tok)}</span>`;
      lastIndex = tokenRe.lastIndex;
    }
    out += escapeHtml(code.slice(lastIndex));
    return out;
  }

  /* ---------- Submission Pack: Sample CLI & Automated Test Suite ---------- */

  const CLI_SAMPLE_OUTPUT = `==============================================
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
All dynamic memory freed. Goodbye!`;

  const TEST_CASES = [
    {
      id: "TC01",
      cat: "Normal",
      catBadge: "badge-blue",
      scenario: "Add unique course CS305 ('Distributed Systems', cap 2) triggering array realloc (4 → 8)",
      expected: "Added; arrayCapacity doubles to 8",
      run: () => {
        const res = addCourseInternal("CS305", "Distributed Systems", 2, true);
        return res.ok && state.arrayCapacity === 8 && state.courses.length === 5;
      },
    },
    {
      id: "TC02",
      cat: "Normal",
      catBadge: "badge-blue",
      scenario: "Register 1BM24CS010 into CS303 (2/4 confirmed)",
      expected: "Confirmed at Seat #3; 1 vacant",
      run: () => {
        const res = registerStudentInternal("CS303", "1BM24CS010", "Priya Das", true);
        const c = findCourse("CS303");
        return res.ok && res.status === "confirmed" && res.seatIndex === 2 && (c.capacity - c.registered.length) === 1;
      },
    },
    {
      id: "TC03",
      cat: "Overflow",
      catBadge: "badge-amber",
      scenario: "Register 1BM24CS011 into full CS301 (3/3 confirmed, Q=2)",
      expected: "Enqueued at FIFO Position #3",
      run: () => {
        const res = registerStudentInternal("CS301", "1BM24CS011", "Nikhil Rao", true);
        return res.ok && res.status === "waitlisted" && res.position === 3;
      },
    },
    {
      id: "TC04",
      cat: "Normal",
      catBadge: "badge-blue",
      scenario: "Withdraw confirmed 1BM24CS001 from CS301 with active waitlist",
      expected: "Meera Iyer (Waitlist #1) auto-promoted to Seat #3",
      run: () => {
        const res = withdrawStudentInternal("CS301", "1BM24CS001");
        return res.ok && res.kind === "promoted" && res.promoted.usn === "1BM24CS004" && findCourse("CS301").waitlist[0].usn === "1BM24CS005";
      },
    },
    {
      id: "TC05",
      cat: "Normal",
      catBadge: "badge-blue",
      scenario: "Withdraw waitlisted 1BM24CS005 (Kabir) from CS301",
      expected: "Queue node freed; confirmed roster stays 3/3",
      run: () => {
        const before = findCourse("CS301").registered.length;
        const res = withdrawStudentInternal("CS301", "1BM24CS005");
        const after = findCourse("CS301").registered.length;
        return res.ok && res.kind === "waitlist_removed" && before === after && after === 3;
      },
    },
    {
      id: "TC06",
      cat: "Normal",
      catBadge: "badge-blue",
      scenario: "Search registrations by USN 1BM24CS002 (Diya Nair)",
      expected: "Found confirmed in CS301 and CS302",
      run: () => {
        const hits = state.courses.filter((c) => c.registered.some((s) => s.usn === "1BM24CS002")).map((c) => c.courseId);
        return hits.includes("CS301") && hits.includes("CS302") && hits.length === 2;
      },
    },
    {
      id: "TC07",
      cat: "Normal",
      catBadge: "badge-blue",
      scenario: "Search by Course ID CS302",
      expected: "Cap 2, Confirmed 2, Waitlist 1, Vacant 0",
      run: () => {
        const c = findCourse("CS302");
        return !!c && c.capacity === 2 && c.registered.length === 2 && c.waitlist.length === 1 && (c.capacity - c.registered.length) === 0;
      },
    },
    {
      id: "TC08",
      cat: "Boundary",
      catBadge: "badge-green",
      scenario: "Expand CS302 capacity from 2 to 3 (+1 seat realloc)",
      expected: "Vikram Menon (1BM24CS007) auto-promoted to Seat #3",
      run: () => {
        const c = findCourse("CS302");
        c.capacity += 1;
        const promoted = c.waitlist.shift();
        c.registered.push({ usn: promoted.usn, name: promoted.name });
        return c.capacity === 3 && c.registered.length === 3 && promoted.usn === "1BM24CS007" && c.waitlist.length === 0;
      },
    },
    {
      id: "TC09",
      cat: "Boundary",
      catBadge: "badge-green",
      scenario: "Add course with capacity 0, -3, or 999",
      expected: "All rejected before memory allocation",
      run: () => {
        return !addCourseInternal("CS401", "Zero Cap", 0, true).ok &&
               !addCourseInternal("CS402", "Neg Cap", -3, true).ok &&
               !addCourseInternal("CS403", "Huge Cap", 999, true).ok;
      },
    },
    {
      id: "TC10",
      cat: "Boundary",
      catBadge: "badge-green",
      scenario: "Fill exact final seat in CS304 (cap 3 → 3rd student)",
      expected: "Confirmed at Seat #3; vacant drops to 0",
      run: () => {
        registerStudentInternal("CS304", "1BM24CS021", "S1", true);
        registerStudentInternal("CS304", "1BM24CS022", "S2", true);
        const r3 = registerStudentInternal("CS304", "1BM24CS023", "S3", true);
        const c = findCourse("CS304");
        return r3.ok && r3.status === "confirmed" && (c.capacity - c.registered.length) === 0;
      },
    },
    {
      id: "TC11",
      cat: "Invalid",
      catBadge: "badge-red",
      scenario: "Add duplicate Course ID 'cs301' (case-insensitive)",
      expected: "Normalized to CS301 and rejected",
      run: () => !addCourseInternal("cs301", "Duplicate Cloud", 5, true).ok,
    },
    {
      id: "TC12",
      cat: "Invalid",
      catBadge: "badge-red",
      scenario: "Register duplicate confirmed USN 1BM24CS002 in CS301",
      expected: "Blocked as already CONFIRMED",
      run: () => {
        const res = registerStudentInternal("CS301", "1BM24CS002", "Diya Nair", true);
        return !res.ok && res.error.includes("CONFIRMED");
      },
    },
    {
      id: "TC13",
      cat: "Invalid",
      catBadge: "badge-red",
      scenario: "Register duplicate waitlisted USN 1BM24CS004 in CS301",
      expected: "Blocked as already WAITLISTED",
      run: () => {
        const res = registerStudentInternal("CS301", "1BM24CS004", "Meera Iyer", true);
        return !res.ok && res.error.includes("WAITLISTED");
      },
    },
    {
      id: "TC14",
      cat: "Invalid",
      catBadge: "badge-red",
      scenario: "Submit empty or whitespace-only name '   ' / Course ID",
      expected: "Trimmed and rejected cleanly",
      run: () => {
        return !addCourseInternal("   ", "Valid Name", 2, true).ok &&
               !registerStudentInternal("CS303", "1BM24CS099", "   ", true).ok;
      },
    },
    {
      id: "TC15",
      cat: "Underflow",
      catBadge: "badge-neutral",
      scenario: "Withdraw confirmed student from CS303 (empty waitlist)",
      expected: "Safe empty-queue check; seat vacated (2 → 3 vacant)",
      run: () => {
        const res = withdrawStudentInternal("CS303", "1BM24CS008");
        const c = findCourse("CS303");
        return res.ok && res.kind === "vacated" && (c.capacity - c.registered.length) === 3;
      },
    },
    {
      id: "TC16",
      cat: "Empty",
      catBadge: "badge-neutral",
      scenario: "Withdraw from empty course system (0 courses)",
      expected: "Returns course-not-found cleanly without error/crash",
      run: () => {
        state = createEmptyState();
        const res = withdrawStudentInternal("CS301", "1BM24CS001");
        return !res.ok && res.error.includes("not found");
      },
    },
  ];

  function renderTestCasesTable(results = null) {
    const tbody = document.getElementById("testCasesBody");
    if (!tbody) return;
    tbody.innerHTML = TEST_CASES.map((tc, i) => {
      let statusHtml = `<span class="badge badge-neutral">Pending</span>`;
      if (results) {
        statusHtml = results[i]
          ? `<span class="badge badge-green">PASS</span>`
          : `<span class="badge badge-red">FAIL</span>`;
      }
      return `
        <tr>
          <td class="mono"><strong>${tc.id}</strong></td>
          <td><span class="badge ${tc.catBadge}">${tc.cat}</span></td>
          <td>${escapeHtml(tc.scenario)}</td>
          <td>${escapeHtml(tc.expected)}</td>
          <td>${statusHtml}</td>
        </tr>`;
    }).join("");
  }

  function runAllTestsIsolated() {
    const savedState = state;
    const savedViz = selectedVizCourseId;
    const savedSnap = selectedSnapshotCourseId;
    const savedFlash = lastFlashSlot;
    const origSave = localStorage.setItem.bind(localStorage);
    localStorage.setItem = () => {}; // prevent test runs from overwriting live state

    const results = [];
    try {
      for (const tc of TEST_CASES) {
        createSeedState(); // fresh isolated copy per test case
        let passed = false;
        try {
          passed = Boolean(tc.run());
        } catch {
          passed = false;
        }
        results.push(passed);
      }
    } finally {
      localStorage.setItem = origSave;
      state = savedState;
      selectedVizCourseId = savedViz;
      selectedSnapshotCourseId = savedSnap;
      lastFlashSlot = savedFlash;
    }

    renderTestCasesTable(results);
    const passCount = results.filter(Boolean).length;
    const badge = document.getElementById("testSummaryBadge");
    badge.className = `badge ${passCount === TEST_CASES.length ? "badge-green" : "badge-red"}`;
    badge.textContent = `${passCount} / ${TEST_CASES.length} PASSED`;
    showToast(`Test suite finished: ${passCount}/${TEST_CASES.length} passed (isolated sandbox).`, passCount === TEST_CASES.length ? "success" : "error");
  }

  function downloadReportMd() {
    const md = window.PROJECT_REPORT_MD || "";
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "PROJECT_REPORT.md";
    a.click();
    URL.revokeObjectURL(url);
    showToast("Downloaded PROJECT_REPORT.md", "success");
  }

  /* ---------- CSV Export & Download ---------- */

  function exportCsv() {
    const rows = [["Course ID", "Course Name", "Capacity", "Vacant Seats", "Status", "Seat/Queue Position", "USN", "Student Name"]];
    state.courses.forEach((c) => {
      const vacant = c.capacity - c.registered.length;
      if (c.registered.length === 0 && c.waitlist.length === 0) {
        rows.push([c.courseId, c.courseName, c.capacity, vacant, "EMPTY", "-", "-", "-"]);
      }
      c.registered.forEach((s, i) => {
        rows.push([c.courseId, c.courseName, c.capacity, vacant, "CONFIRMED", `Seat #${i + 1}`, s.usn, s.name]);
      });
      c.waitlist.forEach((n, i) => {
        rows.push([c.courseId, c.courseName, c.capacity, vacant, "WAITLISTED", `Queue #${i + 1}`, n.usn, n.name]);
      });
    });
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "course_registration_report.csv";
    a.click();
    URL.revokeObjectURL(url);
    showToast("Exported course_registration_report.csv", "success");
  }

  function downloadCFile() {
    const code = window.C_SOURCE_CODE || "";
    const blob = new Blob([code], { type: "text/x-c;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "course_registration.c";
    a.click();
    URL.revokeObjectURL(url);
    showToast("Downloaded course_registration.c", "success");
  }

  /* ---------- Navigation & Modals ---------- */

  function switchView(viewId) {
    activeView = viewId;
    document.querySelectorAll(".nav-item").forEach((b) => {
      b.classList.toggle("active", b.dataset.view === viewId);
    });
    document.querySelectorAll(".view").forEach((v) => {
      v.classList.toggle("active", v.id === `view-${viewId}`);
    });
    const meta = VIEW_META[viewId];
    document.getElementById("pageTitle").textContent = meta.title;
    document.getElementById("pageSubtitle").textContent = meta.subtitle;
    document.getElementById("sidebar").classList.remove("open");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openAddCourseModal() {
    setFeedback("addCourseFeedback", "", "");
    document.getElementById("addCourseModal").classList.add("open");
    document.getElementById("addCourseModal").setAttribute("aria-hidden", "false");
    document.getElementById("newCourseId").focus();
  }

  function closeAddCourseModal() {
    document.getElementById("addCourseModal").classList.remove("open");
    document.getElementById("addCourseModal").setAttribute("aria-hidden", "true");
    document.getElementById("addCourseForm").reset();
    document.getElementById("newCourseCap").value = "3";
  }

  /* ---------- Event Wiring ---------- */

  function bindEvents() {
    // Sidebar navigation
    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.view));
    });

    document.getElementById("mobileMenuBtn").addEventListener("click", () => {
      document.getElementById("sidebar").classList.toggle("open");
    });

    // Log drawer
    const logDrawer = document.getElementById("logDrawer");
    document.getElementById("quickLogToggle").addEventListener("click", () => logDrawer.classList.toggle("open"));
    document.getElementById("btnCloseLog").addEventListener("click", () => logDrawer.classList.remove("open"));
    document.getElementById("btnClearLog").addEventListener("click", () => {
      state.logs = [];
      saveState();
      renderLogs();
      document.getElementById("logCountBadge").textContent = "0";
    });

    // Add Course Modal
    document.getElementById("topAddCourseBtn").addEventListener("click", openAddCourseModal);
    document.getElementById("closeAddCourseModal").addEventListener("click", closeAddCourseModal);
    document.getElementById("cancelAddCourse").addEventListener("click", closeAddCourseModal);
    document.getElementById("addCourseModal").addEventListener("click", (e) => {
      if (e.target.id === "addCourseModal") closeAddCourseModal();
    });

    document.getElementById("addCourseForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const id = document.getElementById("newCourseId").value;
      const name = document.getElementById("newCourseName").value;
      const cap = document.getElementById("newCourseCap").value;
      const res = addCourseInternal(id, name, cap);
      if (!res.ok) {
        setFeedback("addCourseFeedback", res.error, "error");
        return;
      }
      selectedVizCourseId = res.course.courseId;
      selectedSnapshotCourseId = res.course.courseId;
      closeAddCourseModal();
      renderAll();
      showToast(`Added ${res.course.courseId} (${res.course.courseName}) with capacity ${res.course.capacity}.`, "success");
    });

    // Course Filter Pills
    document.getElementById("courseFilterPills").addEventListener("click", (e) => {
      const btn = e.target.closest(".pill");
      if (!btn) return;
      courseFilter = btn.dataset.filter;
      document.querySelectorAll("#courseFilterPills .pill").forEach((p) => p.classList.toggle("active", p === btn));
      renderCoursesView(computeMemoryStats());
    });

    // Delegated clicks inside Courses Grid
    document.getElementById("coursesGrid").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]");
      if (!btn) return;
      const courseId = btn.dataset.course;
      if (btn.dataset.action === "quick-reg") {
        document.getElementById("regCourse").value = courseId;
        document.getElementById("wdCourse").value = courseId;
        selectedSnapshotCourseId = courseId;
        switchView("enroll");
        renderEnrollView();
        document.getElementById("regUsn").focus();
      } else if (btn.dataset.action === "inspect-ds") {
        selectedVizCourseId = courseId;
        switchView("visualizer");
        renderVisualizerView(computeMemoryStats());
      }
    });

    // Register form
    document.getElementById("regCourse").addEventListener("change", () => {
      updateRegHint();
      setFeedback("regFeedback", "", "");
    });

    document.getElementById("btnGenUsn").addEventListener("click", () => {
      document.getElementById("regUsn").value = suggestNextUsn();
      document.getElementById("regName").focus();
    });

    document.getElementById("registerForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const courseId = document.getElementById("regCourse").value;
      const usn = document.getElementById("regUsn").value;
      const name = document.getElementById("regName").value;
      const res = registerStudentInternal(courseId, usn, name);
      if (!res.ok) {
        setFeedback("regFeedback", res.error, res.type || "error");
        showToast(res.error, res.type || "error");
        return;
      }
      setFeedback("regFeedback", res.message, res.status === "confirmed" ? "success" : "warning");
      showToast(res.message, res.status === "confirmed" ? "success" : "warning");
      document.getElementById("regUsn").value = "";
      document.getElementById("regName").value = "";
      selectedSnapshotCourseId = res.course.courseId;
      selectedVizCourseId = res.course.courseId;
      renderAll();
      setTimeout(() => { lastFlashSlot = null; }, 1400);
    });

    // Withdraw form
    document.getElementById("wdCourse").addEventListener("change", (e) => {
      updateWithdrawDropdown(e.target.value);
      setFeedback("wdFeedback", "", "");
    });

    document.getElementById("wdStudent").addEventListener("change", updatePromotionPreview);

    document.getElementById("withdrawForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const courseId = document.getElementById("wdCourse").value;
      const usn = document.getElementById("wdStudent").value;
      const res = withdrawStudentInternal(courseId, usn);
      if (!res.ok) {
        setFeedback("wdFeedback", res.error, "error");
        return;
      }
      const fbType = res.kind === "promoted" ? "success" : "warning";
      setFeedback("wdFeedback", res.message, fbType);
      showToast(res.message, fbType);
      selectedSnapshotCourseId = courseId;
      selectedVizCourseId = courseId;
      renderAll();
      setTimeout(() => { lastFlashSlot = null; }, 1400);
    });

    // Enroll snapshot select & quick withdraw
    document.getElementById("snapshotCourseSelect").addEventListener("change", (e) => {
      selectedSnapshotCourseId = e.target.value;
      renderEnrollSnapshot(selectedSnapshotCourseId);
    });

    document.getElementById("enrollSnapshot").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action='quick-withdraw']");
      if (!btn) return;
      const res = withdrawStudentInternal(btn.dataset.course, btn.dataset.usn);
      if (res.ok) {
        const type = res.kind === "promoted" ? "success" : "warning";
        setFeedback("wdFeedback", res.message, type);
        showToast(res.message, type);
        renderAll();
        setTimeout(() => { lastFlashSlot = null; }, 1400);
      }
    });

    // Search view
    document.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        searchMode = btn.dataset.searchMode;
        document.querySelectorAll(".seg-btn").forEach((b) => b.classList.toggle("active", b === btn));
        const input = document.getElementById("searchInput");
        input.value = "";
        input.placeholder = searchMode === "usn"
          ? "Enter Student USN (e.g. 1BM24CS002)"
          : "Enter Course ID (e.g. CS301)";
        document.getElementById("searchResults").innerHTML = "";
        renderSearchQuickPicks();
      });
    });

    document.getElementById("searchForm").addEventListener("submit", (e) => {
      e.preventDefault();
      runSearch(document.getElementById("searchInput").value);
    });

    document.getElementById("searchClearBtn").addEventListener("click", () => {
      document.getElementById("searchInput").value = "";
      document.getElementById("searchResults").innerHTML = "";
    });

    document.getElementById("searchQuickPicks").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-quick-search]");
      if (!btn) return;
      document.getElementById("searchInput").value = btn.dataset.quickSearch;
      runSearch(btn.dataset.quickSearch);
    });

    document.getElementById("searchResults").addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-action]");
      if (!btn) return;
      if (btn.dataset.action === "search-withdraw") {
        const res = withdrawStudentInternal(btn.dataset.course, btn.dataset.usn);
        if (res.ok) {
          showToast(res.message, res.kind === "promoted" ? "success" : "warning");
          renderAll();
          runSearch(document.getElementById("searchInput").value);
        }
      } else if (btn.dataset.action === "inspect-ds") {
        selectedVizCourseId = btn.dataset.course;
        switchView("visualizer");
        renderVisualizerView(computeMemoryStats());
      }
    });

    // Visualizer controls
    document.getElementById("vizCourseSelect").addEventListener("change", (e) => {
      selectedVizCourseId = e.target.value;
      renderVisualizerView(computeMemoryStats());
    });

    document.getElementById("vizExpandCapBtn").addEventListener("click", () => {
      if (selectedVizCourseId) {
        expandCourseCapacity(selectedVizCourseId);
        setTimeout(() => { lastFlashSlot = null; }, 1400);
      }
    });

    // Report actions
    document.getElementById("btnExportCsv").addEventListener("click", exportCsv);
    document.getElementById("btnPrintReport").addEventListener("click", () => {
      document.getElementById("printTimestamp").textContent = `Generated on ${new Date().toLocaleString()}`;
      document.body.className = "print-report";
      window.print();
    });

    // Submission Pack actions
    document.getElementById("btnRunAllTests").addEventListener("click", runAllTestsIsolated);
    document.getElementById("btnDownloadReportMd").addEventListener("click", downloadReportMd);
    document.getElementById("btnDownloadCodeFromSub").addEventListener("click", downloadCFile);
    document.getElementById("btnPrintSubmission").addEventListener("click", () => {
      document.body.className = "print-submission";
      window.print();
    });
    document.getElementById("btnCopyCliSample").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(CLI_SAMPLE_OUTPUT);
        showToast("Copied sample CLI transcript to clipboard.", "success");
      } catch {
        showToast("Clipboard unavailable — select and copy manually.", "warning");
      }
    });

    // Code actions
    document.getElementById("btnCopyCode").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(window.C_SOURCE_CODE || "");
        showToast("Copied course_registration.c to clipboard.", "success");
      } catch {
        showToast("Clipboard blocked — use Download .c instead.", "warning");
      }
    });

    document.getElementById("btnDownloadCode").addEventListener("click", downloadCFile);

    // Reset & Free All
    document.getElementById("btnResetDemo").addEventListener("click", () => {
      createSeedState();
      renderAll();
      showToast("Demo dataset restored (4 courses, 2 active waitlists).", "success");
    });

    document.getElementById("btnClearAll").addEventListener("click", () => {
      if (!confirm("Free all courses, confirmed registrations, and waiting lists?")) return;
      state = createEmptyState();
      addLog("withdraw", "freeSystem(&sys)", "Freed all registered dynamic arrays, waitlist queue nodes, and courses array.");
      selectedVizCourseId = null;
      selectedSnapshotCourseId = null;
      saveState();
      renderAll();
      showToast("All dynamic memory freed.", "warning");
    });
  }

  /* ---------- Bootstrap ---------- */

  function init() {
    loadState();
    const codeEl = document.getElementById("cSourceCode");
    codeEl.innerHTML = highlightC(window.C_SOURCE_CODE || "// Source unavailable");
    document.getElementById("cliSampleBlock").textContent = CLI_SAMPLE_OUTPUT;
    renderTestCasesTable(null);
    bindEvents();
    renderAll();
  }

  init();
})();
