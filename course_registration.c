#include <ctype.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAX_ID_LEN 16
#define MAX_NAME_LEN 64
#define MAX_USN_LEN 20
#define MAX_COURSE_CAPACITY 500
#define INITIAL_COURSE_CAP 4

/* ---------- Data Structures (CO1, CO2, CO4) ---------- */

typedef struct {
    char usn[MAX_USN_LEN];
    char name[MAX_NAME_LEN];
} Student;

typedef struct WaitlistNode {
    Student student;
    struct WaitlistNode *next;
} WaitlistNode;

typedef struct {
    WaitlistNode *front;
    WaitlistNode *rear;
    int size;
} WaitlistQueue;

typedef struct {
    char courseId[MAX_ID_LEN];
    char courseName[MAX_NAME_LEN];
    int capacity;
    int registeredCount;
    Student *registered;      /* Dynamic array of confirmed students */
    WaitlistQueue waitlist;   /* Pointer-based FIFO queue for waitlist */
} Course;

typedef struct {
    Course *courses;          /* Dynamic array of elective courses */
    int count;
    int arrayCapacity;
} CourseSystem;

/* ---------- Utility Helpers ---------- */

static void trimWhitespace(char *str) {
    size_t len = strlen(str);
    while (len > 0 && isspace((unsigned char)str[len - 1])) {
        str[--len] = '\0';
    }
    size_t start = 0;
    while (str[start] != '\0' && isspace((unsigned char)str[start])) {
        start++;
    }
    if (start > 0) {
        memmove(str, str + start, strlen(str + start) + 1);
    }
}

static void toUpperStr(char *str) {
    for (size_t i = 0; str[i] != '\0'; i++) {
        str[i] = (char)toupper((unsigned char)str[i]);
    }
}

static void readLine(const char *prompt, char *buffer, size_t size) {
    printf("%s", prompt);
    if (fgets(buffer, (int)size, stdin) != NULL) {
        trimWhitespace(buffer);
    } else {
        buffer[0] = '\0';
    }
}

static int readInt(const char *prompt, int *outVal) {
    char buf[64];
    char *endPtr = NULL;
    readLine(prompt, buf, sizeof(buf));
    if (buf[0] == '\0') return 0;
    long val = strtol(buf, &endPtr, 10);
    if (endPtr == buf || *endPtr != '\0') return 0;
    *outVal = (int)val;
    return 1;
}

/* ---------- Queue Operations (FIFO Waiting List) ---------- */

static void initQueue(WaitlistQueue *q) {
    q->front = NULL;
    q->rear = NULL;
    q->size = 0;
}

static int isQueueEmpty(const WaitlistQueue *q) {
    return q->front == NULL;
}

static int enqueue(WaitlistQueue *q, Student s) {
    WaitlistNode *node = (WaitlistNode *)malloc(sizeof(WaitlistNode));
    if (!node) {
        fprintf(stderr, "Error: Memory allocation failed for waitlist node.\n");
        return 0;
    }
    node->student = s;
    node->next = NULL;

    if (q->rear == NULL) {
        q->front = node;
        q->rear = node;
    } else {
        q->rear->next = node;
        q->rear = node;
    }
    q->size++;
    return 1;
}

static int dequeue(WaitlistQueue *q, Student *outStudent) {
    if (isQueueEmpty(q)) return 0;
    WaitlistNode *temp = q->front;
    *outStudent = temp->student;
    q->front = temp->next;
    if (q->front == NULL) {
        q->rear = NULL;
    }
    free(temp);
    q->size--;
    return 1;
}

static int findInQueue(const WaitlistQueue *q, const char *usn) {
    WaitlistNode *curr = q->front;
    int pos = 1;
    while (curr != NULL) {
        if (strcmp(curr->student.usn, usn) == 0) {
            return pos;
        }
        curr = curr->next;
        pos++;
    }
    return -1;
}

static int removeFromQueue(WaitlistQueue *q, const char *usn, Student *outStudent) {
    WaitlistNode *curr = q->front;
    WaitlistNode *prev = NULL;

    while (curr != NULL) {
        if (strcmp(curr->student.usn, usn) == 0) {
            if (outStudent) *outStudent = curr->student;
            if (prev == NULL) {
                q->front = curr->next;
            } else {
                prev->next = curr->next;
            }
            if (curr == q->rear) {
                q->rear = prev;
            }
            free(curr);
            q->size--;
            return 1;
        }
        prev = curr;
        curr = curr->next;
    }
    return 0;
}

static void freeQueue(WaitlistQueue *q) {
    WaitlistNode *curr = q->front;
    while (curr != NULL) {
        WaitlistNode *next = curr->next;
        free(curr);
        curr = next;
    }
    q->front = NULL;
    q->rear = NULL;
    q->size = 0;
}

/* ---------- System & Course Operations ---------- */

static int initSystem(CourseSystem *sys) {
    sys->courses = (Course *)malloc((size_t)INITIAL_COURSE_CAP * sizeof(Course));
    if (!sys->courses) return 0;
    sys->count = 0;
    sys->arrayCapacity = INITIAL_COURSE_CAP;
    return 1;
}

static void freeSystem(CourseSystem *sys) {
    for (int i = 0; i < sys->count; i++) {
        free(sys->courses[i].registered);
        freeQueue(&sys->courses[i].waitlist);
    }
    free(sys->courses);
    sys->courses = NULL;
    sys->count = 0;
    sys->arrayCapacity = 0;
}

static int findCourseIndex(const CourseSystem *sys, const char *courseId) {
    for (int i = 0; i < sys->count; i++) {
        if (strcmp(sys->courses[i].courseId, courseId) == 0) {
            return i;
        }
    }
    return -1;
}

static int findStudentInRegistered(const Course *course, const char *usn) {
    for (int i = 0; i < course->registeredCount; i++) {
        if (strcmp(course->registered[i].usn, usn) == 0) {
            return i;
        }
    }
    return -1;
}

static int addCourse(CourseSystem *sys, const char *id, const char *name, int capacity) {
    char normId[MAX_ID_LEN];
    strncpy(normId, id, MAX_ID_LEN - 1);
    normId[MAX_ID_LEN - 1] = '\0';
    toUpperStr(normId);

    if (normId[0] == '\0' || name[0] == '\0') {
        printf("Error: Course ID and Course Name cannot be empty.\n");
        return 0;
    }
    if (capacity <= 0 || capacity > MAX_COURSE_CAPACITY) {
        printf("Error: Capacity must be between 1 and %d.\n", MAX_COURSE_CAPACITY);
        return 0;
    }
    if (findCourseIndex(sys, normId) != -1) {
        printf("Error: Course ID '%s' already exists (must be unique).\n", normId);
        return 0;
    }

    /* Dynamically grow course array if needed using realloc */
    if (sys->count == sys->arrayCapacity) {
        int newCap = sys->arrayCapacity * 2;
        Course *resized = (Course *)realloc(sys->courses, (size_t)newCap * sizeof(Course));
        if (!resized) {
            printf("Error: Memory reallocation failed for courses array.\n");
            return 0;
        }
        sys->courses = resized;
        sys->arrayCapacity = newCap;
    }

    Course *c = &sys->courses[sys->count];
    strncpy(c->courseId, normId, MAX_ID_LEN - 1);
    c->courseId[MAX_ID_LEN - 1] = '\0';
    strncpy(c->courseName, name, MAX_NAME_LEN - 1);
    c->courseName[MAX_NAME_LEN - 1] = '\0';
    c->capacity = capacity;
    c->registeredCount = 0;
    c->registered = (Student *)calloc((size_t)capacity, sizeof(Student));
    if (!c->registered) {
        printf("Error: Memory allocation failed for student roster.\n");
        return 0;
    }
    initQueue(&c->waitlist);
    sys->count++;
    return 1;
}

static void registerStudent(CourseSystem *sys, const char *courseId, const char *usn, const char *name) {
    char normId[MAX_ID_LEN];
    char normUsn[MAX_USN_LEN];
    strncpy(normId, courseId, MAX_ID_LEN - 1);
    normId[MAX_ID_LEN - 1] = '\0';
    toUpperStr(normId);
    strncpy(normUsn, usn, MAX_USN_LEN - 1);
    normUsn[MAX_USN_LEN - 1] = '\0';
    toUpperStr(normUsn);

    int cIdx = findCourseIndex(sys, normId);
    if (cIdx == -1) {
        printf("Error: Course '%s' not found.\n", normId);
        return;
    }
    if (normUsn[0] == '\0' || name[0] == '\0') {
        printf("Error: Student USN and Name cannot be empty.\n");
        return;
    }

    Course *c = &sys->courses[cIdx];

    /* Prevent duplicate registration or duplicate waitlist entry */
    if (findStudentInRegistered(c, normUsn) != -1) {
        printf("Notice: Student %s is already CONFIRMED in %s.\n", normUsn, c->courseId);
        return;
    }
    int qPos = findInQueue(&c->waitlist, normUsn);
    if (qPos != -1) {
        printf("Notice: Student %s is already on the WAITLIST for %s (Position #%d).\n",
               normUsn, c->courseId, qPos);
        return;
    }

    Student s;
    strncpy(s.usn, normUsn, MAX_USN_LEN - 1);
    s.usn[MAX_USN_LEN - 1] = '\0';
    strncpy(s.name, name, MAX_NAME_LEN - 1);
    s.name[MAX_NAME_LEN - 1] = '\0';

    if (c->registeredCount < c->capacity) {
        c->registered[c->registeredCount++] = s;
        printf("SUCCESS [CONFIRMED]: %s (%s) registered in %s (Seat #%d/%d).\n",
               s.name, s.usn, c->courseId, c->registeredCount, c->capacity);
    } else {
        if (enqueue(&c->waitlist, s)) {
            printf("FULL [WAITLISTED]: %s (%s) added to %s waitlist at position #%d.\n",
                   s.name, s.usn, c->courseId, c->waitlist.size);
        }
    }
}

static void withdrawStudent(CourseSystem *sys, const char *courseId, const char *usn) {
    char normId[MAX_ID_LEN];
    char normUsn[MAX_USN_LEN];
    strncpy(normId, courseId, MAX_ID_LEN - 1);
    normId[MAX_ID_LEN - 1] = '\0';
    toUpperStr(normId);
    strncpy(normUsn, usn, MAX_USN_LEN - 1);
    normUsn[MAX_USN_LEN - 1] = '\0';
    toUpperStr(normUsn);

    int cIdx = findCourseIndex(sys, normId);
    if (cIdx == -1) {
        printf("Error: Course '%s' not found.\n", normId);
        return;
    }

    Course *c = &sys->courses[cIdx];
    int rIdx = findStudentInRegistered(c, normUsn);

    if (rIdx != -1) {
        Student removed = c->registered[rIdx];
        /* Shift remaining confirmed students left in the dynamic array */
        for (int i = rIdx; i < c->registeredCount - 1; i++) {
            c->registered[i] = c->registered[i + 1];
        }
        c->registeredCount--;
        printf("WITHDRAWN: %s (%s) removed from %s.\n", removed.name, removed.usn, c->courseId);

        /* Automatically promote the next eligible student from FIFO waitlist */
        Student promoted;
        while (dequeue(&c->waitlist, &promoted)) {
            if (findStudentInRegistered(c, promoted.usn) == -1) {
                c->registered[c->registeredCount++] = promoted;
                printf("AUTO-PROMOTED: %s (%s) moved from Waitlist -> Confirmed Seat #%d in %s.\n",
                       promoted.name, promoted.usn, c->registeredCount, c->courseId);
                return;
            }
        }
        printf("Seat released. Vacant seats in %s: %d.\n",
               c->courseId, c->capacity - c->registeredCount);
        return;
    }

    Student removedWait;
    if (removeFromQueue(&c->waitlist, normUsn, &removedWait)) {
        printf("WITHDRAWN FROM WAITLIST: %s (%s) removed from %s waitlist.\n",
               removedWait.name, removedWait.usn, c->courseId);
        return;
    }

    printf("Error: Student %s is not registered or waitlisted in %s.\n", normUsn, c->courseId);
}

static void expandCourseCapacity(CourseSystem *sys, const char *courseId, int extraSeats) {
    char normId[MAX_ID_LEN];
    strncpy(normId, courseId, MAX_ID_LEN - 1);
    normId[MAX_ID_LEN - 1] = '\0';
    toUpperStr(normId);

    int cIdx = findCourseIndex(sys, normId);
    if (cIdx == -1) {
        printf("Error: Course '%s' not found.\n", normId);
        return;
    }
    if (extraSeats <= 0) {
        printf("Error: Additional seats must be a positive integer.\n");
        return;
    }

    Course *c = &sys->courses[cIdx];
    if (c->capacity + extraSeats > MAX_COURSE_CAPACITY) {
        printf("Error: Capacity cannot exceed %d seats.\n", MAX_COURSE_CAPACITY);
        return;
    }

    int newCap = c->capacity + extraSeats;
    Student *resized = (Student *)realloc(c->registered, (size_t)newCap * sizeof(Student));
    if (!resized) {
        printf("Error: Memory reallocation failed while expanding %s.\n", c->courseId);
        return;
    }
    c->registered = resized;
    c->capacity = newCap;
    printf("EXPANDED: %s capacity increased to %d seats via realloc().\n", c->courseId, c->capacity);

    /* Automatically promote eligible students from FIFO waitlist into new seats */
    int promotedCount = 0;
    while (c->registeredCount < c->capacity && !isQueueEmpty(&c->waitlist)) {
        Student promoted;
        if (dequeue(&c->waitlist, &promoted) && findStudentInRegistered(c, promoted.usn) == -1) {
            c->registered[c->registeredCount++] = promoted;
            promotedCount++;
            printf("  AUTO-PROMOTED: %s (%s) -> Seat #%d.\n",
                   promoted.name, promoted.usn, c->registeredCount);
        }
    }
    if (promotedCount == 0) {
        printf("  Vacant seats now: %d.\n", c->capacity - c->registeredCount);
    }
}

static void displayCourses(const CourseSystem *sys) {
    if (sys->count == 0) {
        printf("No elective courses available.\n");
        return;
    }
    printf("\n%-10s | %-28s | %8s | %9s | %8s | %6s\n",
           "Course ID", "Course Name", "Capacity", "Confirmed", "Waitlist", "Vacant");
    printf("------------------------------------------------------------------------------------\n");
    for (int i = 0; i < sys->count; i++) {
        const Course *c = &sys->courses[i];
        printf("%-10s | %-28s | %8d | %9d | %8d | %6d\n",
               c->courseId, c->courseName, c->capacity,
               c->registeredCount, c->waitlist.size, c->capacity - c->registeredCount);
    }
}

static void displayCourseDetails(const Course *c) {
    printf("\n=== %s : %s ===\n", c->courseId, c->courseName);
    printf("Capacity: %d | Confirmed: %d | Waitlisted: %d | Vacant Seats: %d\n",
           c->capacity, c->registeredCount, c->waitlist.size, c->capacity - c->registeredCount);

    printf("  Confirmed Registrations (Dynamic Array):\n");
    if (c->registeredCount == 0) {
        printf("    (None)\n");
    } else {
        for (int i = 0; i < c->registeredCount; i++) {
            printf("    [%d] %-14s - %s\n", i, c->registered[i].usn, c->registered[i].name);
        }
    }

    printf("  Waiting List (FIFO Linked Queue):\n");
    if (isQueueEmpty(&c->waitlist)) {
        printf("    (Empty)\n");
    } else {
        WaitlistNode *curr = c->waitlist.front;
        int pos = 1;
        while (curr != NULL) {
            printf("    #%d  %-14s - %s\n", pos++, curr->student.usn, curr->student.name);
            curr = curr->next;
        }
    }
}

static void displayCourseWiseReport(const CourseSystem *sys) {
    if (sys->count == 0) {
        printf("No courses to display.\n");
        return;
    }
    for (int i = 0; i < sys->count; i++) {
        displayCourseDetails(&sys->courses[i]);
    }
}

static void searchByUSN(const CourseSystem *sys, const char *usn) {
    char normUsn[MAX_USN_LEN];
    strncpy(normUsn, usn, MAX_USN_LEN - 1);
    normUsn[MAX_USN_LEN - 1] = '\0';
    toUpperStr(normUsn);

    int found = 0;
    printf("\nSearch results for USN: %s\n", normUsn);
    for (int i = 0; i < sys->count; i++) {
        const Course *c = &sys->courses[i];
        int rIdx = findStudentInRegistered(c, normUsn);
        if (rIdx != -1) {
            printf("  - %s (%s): CONFIRMED [Seat #%d]\n", c->courseId, c->courseName, rIdx + 1);
            found = 1;
            continue;
        }
        int qPos = findInQueue(&c->waitlist, normUsn);
        if (qPos != -1) {
            printf("  - %s (%s): WAITLISTED [Position #%d]\n", c->courseId, c->courseName, qPos);
            found = 1;
        }
    }
    if (!found) {
        printf("  No registrations or waitlist entries found for %s.\n", normUsn);
    }
}

static void searchByCourseId(const CourseSystem *sys, const char *courseId) {
    char normId[MAX_ID_LEN];
    strncpy(normId, courseId, MAX_ID_LEN - 1);
    normId[MAX_ID_LEN - 1] = '\0';
    toUpperStr(normId);

    int cIdx = findCourseIndex(sys, normId);
    if (cIdx == -1) {
        printf("Course '%s' not found.\n", normId);
        return;
    }
    displayCourseDetails(&sys->courses[cIdx]);
}

static void seedSampleData(CourseSystem *sys) {
    addCourse(sys, "CS301", "Cloud Computing", 3);
    addCourse(sys, "CS302", "Machine Learning Foundations", 2);
    addCourse(sys, "CS303", "Cybersecurity Essentials", 4);
    addCourse(sys, "CS304", "Embedded Systems & IoT", 3);

    registerStudent(sys, "CS301", "1BM24CS001", "Aarav Sharma");
    registerStudent(sys, "CS301", "1BM24CS002", "Diya Nair");
    registerStudent(sys, "CS301", "1BM24CS003", "Rohan Kulkarni");
    registerStudent(sys, "CS301", "1BM24CS004", "Meera Iyer");     /* Waitlist #1 */
    registerStudent(sys, "CS301", "1BM24CS005", "Kabir Verma");    /* Waitlist #2 */

    registerStudent(sys, "CS302", "1BM24CS002", "Diya Nair");
    registerStudent(sys, "CS302", "1BM24CS006", "Sneha Rao");
    registerStudent(sys, "CS302", "1BM24CS007", "Vikram Menon");   /* Waitlist #1 */

    registerStudent(sys, "CS303", "1BM24CS008", "Ananya Hegde");
    registerStudent(sys, "CS303", "1BM24CS009", "Karthik Gowda");
}

/* ---------- Main Menu Loop ---------- */

int main(void) {
    CourseSystem sys;
    if (!initSystem(&sys)) {
        fprintf(stderr, "Fatal: Could not initialize course system.\n");
        return 1;
    }

    seedSampleData(&sys);

    int running = 1;
    while (running) {
        printf("\n==============================================\n");
        printf(" Student Course Registration & Waitlist System\n");
        printf("==============================================\n");
        printf("1. Add Elective Course\n");
        printf("2. Display All Courses & Capacities\n");
        printf("3. Register Student\n");
        printf("4. Withdraw Student (Auto-Promote Waitlist)\n");
        printf("5. Search by Student USN\n");
        printf("6. Search by Course ID\n");
        printf("7. Course-wise Confirmed / Waitlist / Vacant Report\n");
        printf("8. Expand Course Capacity (realloc + Auto-Promote)\n");
        printf("0. Exit (Free All Dynamic Memory)\n");

        int choice = -1;
        if (!readInt("Enter choice: ", &choice)) {
            printf("Invalid input. Please enter a number.\n");
            continue;
        }

        char id[MAX_ID_LEN], name[MAX_NAME_LEN], usn[MAX_USN_LEN];
        int cap = 0;

        switch (choice) {
            case 1:
                readLine("Course ID (e.g. CS305): ", id, sizeof(id));
                readLine("Course Name: ", name, sizeof(name));
                if (!readInt("Enrolment Capacity: ", &cap)) {
                    printf("Invalid capacity.\n");
                    break;
                }
                if (addCourse(&sys, id, name, cap)) {
                    toUpperStr(id);
                    printf("Added course %s successfully.\n", id);
                }
                break;
            case 2:
                displayCourses(&sys);
                break;
            case 3:
                readLine("Course ID: ", id, sizeof(id));
                readLine("Student USN: ", usn, sizeof(usn));
                readLine("Student Name: ", name, sizeof(name));
                registerStudent(&sys, id, usn, name);
                break;
            case 4:
                readLine("Course ID: ", id, sizeof(id));
                readLine("Student USN to withdraw: ", usn, sizeof(usn));
                withdrawStudent(&sys, id, usn);
                break;
            case 5:
                readLine("Enter Student USN: ", usn, sizeof(usn));
                searchByUSN(&sys, usn);
                break;
            case 6:
                readLine("Enter Course ID: ", id, sizeof(id));
                searchByCourseId(&sys, id);
                break;
            case 7:
                displayCourseWiseReport(&sys);
                break;
            case 8:
                readLine("Course ID: ", id, sizeof(id));
                if (!readInt("Additional seats to add: ", &cap)) {
                    printf("Invalid seat count.\n");
                    break;
                }
                expandCourseCapacity(&sys, id, cap);
                break;
            case 0:
                running = 0;
                break;
            default:
                printf("Please select a valid menu option (0-8).\n");
        }
    }

    freeSystem(&sys);
    printf("All dynamic memory freed. Goodbye!\n");
    return 0;
}
