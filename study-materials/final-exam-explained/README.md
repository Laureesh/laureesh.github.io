# Final Exam explanations

Reviewed all 134 questions in the supplied Final Exam attachment: generated 125 missing explanations and improved 9 existing explanations. All question text, choice text and order, and marked answers are unchanged, including original spelling. Every explanation has bold Markdown and one to three sentences. Paragraphs are separated by one blank line.

## Import into the same set after removing its terms

1. Copy the complete contents of `paste-import-1-100.txt` into **Cards to import**, then click **Import pasted cards**.
2. In that same set, repeat with `paste-import-101-134.txt`.
3. Confirm the set contains 134 questions and save.

Use these two files once each. The existing paste parser caps each import at 100 questions, so a single paste would lose the last 34 questions. The second file deliberately retains question numbers 101–134; these numbers are import delimiters and do not become question text.

Alternatively, before deleting any terms, use **Import corrected set** with `final-exam-corrected.txt` if the existing set still has exactly these 134 questions in this order. This route preserves existing card IDs. Do not use the numbered corrected-set file in the ordinary paste importer.

Deleting and reimporting terms creates new card IDs and cannot preserve progress attached to the old IDs. No live records, IDs, confidence levels, or study progress were changed by this work. `original-backup.txt` is a byte-for-byte backup of the attachment; it is not a backup of account progress.

## Manual review

The following 32 questions have potentially incorrect answers, overlapping choices, or assumptions that should be checked against the course material. Marked answers were preserved. The explanations describe the caveats instead of presenting doubtful statements as facts.

| Question | Review needed |
| --- | --- |
| 13 | Registers are tiny CPU storage; “smallest storage device” is not precisely defined. |
| 18 | “Disk” overlaps with “Secondary Storage,” so more than one choice may fit. |
| 28 | cmd.exe interprets the built-in md command; neither md nor the folder argument is a parameter file to execute. |
| 30 | User mode = 1 is a simplified teaching convention, not a universal hardware encoding. |
| 31 | Distinguish kernel implementation languages, API wrappers, and the machine instruction that enters the kernel. |
| 33 | System programs provide convenient access, but application programs can also issue system calls. |
| 34 | Compilers, assemblers, interpreters, and debuggers do not all convert high-level code to low-level code in the same way. |
| 35 | Monolithic kernels can support independent loadable modules. |
| 37 | Layer 0 commonly represents hardware itself; the lowest software layer above it interacts with it. Check the course diagram. |
| 40 | Aqua is a graphical interface/design system, not one standalone framework. |
| 44 | Failure analysis and performance tuning are activities, not universally named debugging submodules. |
| 45 | Crash report and crash dump differ; names and availability vary by OS. |
| 46 | Java and QuickTime belong to a historical OS X architecture description. |
| 47 | Updating monolithic kernels does not always require upgrading all OS code. |
| 53 | 10–100 ms is a textbook round-robin range, not a universal time slice. |
| 58 | Multithreading and multiprocessing are distinct approaches to concurrency. |
| 59 | Seven children assumes three successful unconditional calls reached by every resulting process, with no early exits. |
| 60 | C abort() terminates its caller; a parent normally signals a child with kill() on Unix/Linux. |
| 65 | Shared memory is mapped into participating address spaces; it is not exclusively owned by the initiator's address space. |
| 67 | Some blocking sends complete when buffered rather than when received; wording assumes synchronous delivery. |
| 73 | Threads do not by themselves make an application multi-process. |
| 82 | User-level thread operations can be cheaper, but overall performance depends on blocking, mapping, and workload. |
| 83 | Both user and kernel threads need saved thread state, commonly called a TCB; False is doubtful without a narrower definition. |
| 87 | Fork behavior concerns multithreading, not hardware hyperthreading. Standard POSIX fork duplicates only the calling thread; some systems offer additional variants. |
| 101 | Timeouts may break deadlocks but do not by themselves provide strict deadlock prevention. |
| 103 | A multi-instance graph cycle need not mean deadlock; a correctly applied Banker's algorithm adds a stronger safety condition. |
| 110 | Banker's algorithm is for avoidance, not standard detection of existing deadlocks. |
| 113 | No universal best strategy follows from “real time”; streaming services are not sufficient examples to establish it. |
| 118 | Best fit can leave small gaps, but relative fragmentation depends on the request pattern. |
| 121 | Internal fragmentation can occur with fixed-size allocation; it does not occur when allocations fit exactly. |
| 126 | Increasing RAM capacity does not necessarily increase memory access latency. |
| 127 | Paging avoids external fragmentation; non-contiguous segmentation can still suffer it. |

Other imprecise wording is clarified in place: Q80 describes separate per-thread execution state rather than memory-access isolation; Q99 requires a deadlocked wait, not ordinary waiting; Q119 concerns memory placement rather than loading time; Q125 concerns allocation rather than data-transfer methods; Q131 uses the precise meaning of a virtual-memory page.

## Technical references

Review used these primary technical and teaching sources for the disputed concepts. Explanations also draw on standard operating-systems fundamentals; source citations are kept here rather than making the study explanations longer.

- [Linux fork documentation](https://man7.org/linux/man-pages/man2/fork.2.html): child creation and single-thread duplication.
- [Linux abort documentation](https://man7.org/linux/man-pages/man3/abort.3.html): termination of the calling process.
- [Oracle fork variants](https://docs.oracle.com/cd/E23823_01/html/816-5167/fork-2.html): system-specific threading behavior.
- [MIT processes and threads lecture](https://people.csail.mit.edu/rinard/teaching/osnotes/h2.html): process state and thread control structures.
- [UIC deadlocks lecture](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/7_Deadlocks.html): necessary conditions, prevention, and avoidance.
- [UIC main memory lecture](https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/8_MainMemory.html): allocation, paging, and fragmentation.
- [Microsoft md documentation](https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/md): directory creation and command arguments.
- [Apple kernel architecture](https://developer.apple.com/library/archive/documentation/Darwin/Conceptual/KernelProgramming/Architecture/Architecture.html): historical OS X architecture.

## Validation and scope

- Parsed both paste files with the actual `parseQuizResults` importer: 100 + 34 = 134 cards.
- Compared every imported question, answer, and ordered choice array with the attachment: exact match.
- Imported the corrected file with `importQuestionCorrections`: all 134 explanations match the paste version and existing IDs remain unchanged.
- Checked every explanation for bold markers, intact paragraphs, and absence of single newlines splitting sentences.
- Existing import-corrections, module-quiz, and explanation-links test files pass. These cover multiline import, Markdown rendering, escaping, and the editor's Bold control.
- Inspected the editor preview and Learn mode: both use `ExplanationLinks`, and their CSS preserves line breaks. No live-browser visual test was performed.
- No application code or database records were modified. Only this directory's five deliverable/backup files were added. The supplied attachment is the scope of this content update; unrelated account sets and chapters were not accessed.

The importer’s 100-card limit was the only validation failure encountered; splitting the paste payload resolved it without application changes.
