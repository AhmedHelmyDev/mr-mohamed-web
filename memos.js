import { db } from './firebase-config.js';
import { collection, getDocs, doc, getDoc, setDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/9.6.1/firebase-firestore.js";

document.addEventListener('DOMContentLoaded', async () => {

    // Get parameters from URL
    const urlParams = new URLSearchParams(window.location.search);
    const grade = urlParams.get('grade');
    const term = urlParams.get('term');

    if (!grade || !term) {
        console.error('Grade or term parameter missing');
        return;
    }

    // Firestore collection references
    const studentsCollection = collection(db, "grades", grade, "students");
    const memosCollection = collection(db, "grades", grade, `memos-${term}`);
    const memoNotesCollection = collection(db, "grades", grade, `memo-notes-${term}`);

    // Helper functions for Firestore
    async function getCollection(collectionRef) {
        const snapshot = await getDocs(collectionRef);
        const data = [];
        snapshot.forEach(doc => {
            data.push({ id: doc.id, ...doc.data() });
        });
        return data;
    }

    async function getDocument(docRef) {
        const docSnap = await getDoc(docRef);
        return docSnap.exists() ? docSnap.data() : null;
    }

    async function saveDocument(docRef, data) {
        await setDoc(docRef, data);
    }

    // Update page title based on term
    const termTitle = document.getElementById('termTitle');
    if (termTitle) {
        termTitle.textContent = `مذكرات الترم ${term === '1' ? 'الأول' : 'الثاني'}`;
    }

    async function loadStudents() {
        const students = await getCollection(studentsCollection);
        const memosData = await getCollection(memosCollection);
        const memos = memosData.reduce((acc, item) => {
            acc[item.id] = item;
            return acc;
        }, {});
        const notesData = await getCollection(memoNotesCollection);
        const notes = notesData.reduce((acc, item) => {
            acc[item.id] = item;
            return acc;
        }, {});

        return students.map((student) => ({
            id: student.id,
            name: student.name,
            status: memos[student.id]?.status || 'none',
            hasNote: !!notes[student.id]
        })).filter(student => student.name);
    }

    async function getStudentNotes() {
        const notesData = await getCollection(memoNotesCollection);
        return notesData.reduce((acc, item) => {
            acc[item.id] = item;
            return acc;
        }, {});
    }

    async function saveStudentNotes(notes) {
        for (const id in notes) {
            await saveDocument(doc(memoNotesCollection, id), notes[id]);
        }
    }

    let originalUpdateTable;
    async function updateTable(students = await loadStudents()) {
        const tableBody = document.getElementById('memosTableBody');
        if (!tableBody) return;

        const notes = await getStudentNotes();

        tableBody.innerHTML = students
            .filter(student => student.name)
            .map(student => `
                <tr>
                    <td>
                        <span class="student-number">${student.id}</span>
                        <span class="note-dot ${notes[student.id]?.text ? 'has-note' : ''}"
                              data-id="${student.id}"
                              title="${notes[student.id]?.text ? 'آخر تحديث: ' + notes[student.id].date + ' - ' + notes[student.id].time : 'إضافة ملاحظة'}">
                            <i class="fas fa-circle"></i>
                        </span>
                    </td>
                    <td>${student.name}</td>
                    <td>
                        <span class="memo-status status-${student.status}">
                            ${getStatusText(student.status)}
                        </span>
                    </td>
                    <td>
                        <div class="action-buttons">
                            <button class="action-btn edit-btn" data-id="${student.id}">
                                <i class="fas fa-edit"></i>
                                تغيير الحالة
                            </button>
                            <button class="action-btn delete-btn" data-id="${student.id}">
                                <i class="fas fa-trash"></i>
                                حذف
                            </button>
                        </div>
                    </td>
                </tr>
            `).join('');

        addTableEventListeners();
        addNoteEventListeners();
    }

    function getStatusText(status) {
        const statusMap = {
            'none': 'لم يتم الدفع',
            'pending': 'قيد الانتظار',
            'received': 'تم الاستلام'
        };
        return statusMap[status] || 'لم يتم الدفع';
    }

    function addTableEventListeners() {
        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                const studentId = btn.dataset.id;
                const memoRef = doc(memosCollection, studentId);
                const memo = await getDocument(memoRef) || {};
                const currentStatus = memo.status || 'none';

                const statusOrder = ['none', 'pending', 'received'];
                const nextStatusIndex = (statusOrder.indexOf(currentStatus) + 1) % statusOrder.length;
                const newStatus = statusOrder[nextStatusIndex];

                const statusElement = btn.closest('tr').querySelector('.memo-status');
                statusElement.style.transform = 'scale(0.9)';

                setTimeout(async () => {
                    memo.status = newStatus;
                    await saveDocument(memoRef, memo);

                    const row = btn.closest('tr');
                    const statusCell = row.querySelector('.memo-status');
                    statusCell.className = `memo-status status-${newStatus}`;
                    statusCell.textContent = getStatusText(newStatus);
                    statusCell.style.transform = 'scale(1)';

                    let toastBg;
                    switch (newStatus) {
                        case 'none':
                            toastBg = "#dc3545";
                            break;
                        case 'pending':
                            toastBg = "#ffc107";
                            break;
                        case 'received':
                            toastBg = "#28a745";
                            break;
                    }

                    showToast(`تم تغيير الحالة إلى ${getStatusText(newStatus)}`, toastBg);
                }, 200);
            });
        });

        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const studentId = btn.dataset.id;
                handleDeleteStudent(studentId);
            });
        });
    }

    async function handleDeleteStudent(studentId) {
        if (confirm('هل أنت متأكد من حذف هذا الطالب؟')) {
            await deleteDoc(doc(studentsCollection, studentId));
            await deleteDoc(doc(memosCollection, studentId));
            await deleteDoc(doc(memoNotesCollection, studentId));

            updateTable();
            updatePendingDeliveryTable();
            updatePaymentRequiredTable();
            updateReceivedTable();

            showToast("تم حذف الطالب بنجاح", "#dc3545");
        }
    }

    function addNoteEventListeners() {
        document.querySelectorAll('.note-dot').forEach(dot => {
            dot.addEventListener('click', async () => {
                const studentId = dot.dataset.id;
                const notes = await getStudentNotes();
                handleStudentNote(studentId, notes[studentId] ? notes[studentId].text : '');
            });
        });
    }

    async function handleStudentNote(studentId, existingNote = '') {
        const noteModal = document.getElementById('studentNoteModal');
        const noteTextarea = document.getElementById('studentNoteText');
        const noteForm = document.getElementById('studentNoteForm');

        const noteDot = document.querySelector(`.note-dot[data-id="${studentId}"]`);
        if (noteDot) {
            noteDot.style.animation = 'none';
            noteDot.offsetHeight;
            noteDot.style.animation = 'ripple 0.6s ease-out';
        }

        noteTextarea.value = existingNote;
        noteModal.style.display = 'block';
        noteTextarea.focus();

        noteForm.onsubmit = async (e) => {
            e.preventDefault();
            const noteText = noteTextarea.value.trim();
            const noteRef = doc(memoNotesCollection, studentId);

            if (noteText) {
                await saveDocument(noteRef, {
                    text: noteText,
                    date: new Date().toLocaleDateString('ar-EG'),
                    time: new Date().toLocaleTimeString('ar-EG')
                });
            } else {
                await deleteDoc(noteRef);
            }

            noteModal.style.display = 'none';

            if (noteDot) {
                noteDot.classList.add('saving');
                setTimeout(() => noteDot.classList.remove('saving'), 500);
            }

            updateTable();

            showToast(noteText ? "تم حفظ الملاحظة بنجاح" : "تم حذف الملاحظة", "#28a745");
        };

        if (noteDot && noteDot.classList.contains('has-note')) {
            const notes = await getStudentNotes();
            const noteData = notes[studentId];
            if (noteData && noteData.date) {
                noteDot.title = `آخر تحديث: ${noteData.date} - ${noteData.time}`;
            }
        }
    }

    const searchInput = document.getElementById('memosStudentSearch');
    if (searchInput) {
        searchInput.addEventListener('input', async () => {
            const searchTerm = searchInput.value.trim();
            const allStudents = await loadStudents();

            document.querySelectorAll('#memosTableBody tr').forEach(row => {
                row.classList.remove('highlight');
            });

            if (!searchTerm) {
                updateTable(allStudents);
                return;
            }

            const filteredStudents = allStudents.filter(student =>
                student.name.includes(searchTerm) ||
                student.id.toString() === searchTerm
            );

            if (filteredStudents.length === 0) {
                showToast("لم يتم العثور على الطالب", "#dc3545");
                return;
            }

            const sortedStudents = [
                ...filteredStudents,
                ...allStudents.filter(student => !filteredStudents.includes(student))
            ];

            updateTable(sortedStudents);

            const rows = document.querySelectorAll('#memosTableBody tr');
            filteredStudents.forEach(student => {
                const row = Array.from(rows).find(row =>
                    row.querySelector('.student-number').textContent === student.id
                );
                if (row) {
                    row.classList.add('highlight');
                    row.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }
            });
        });
    }

    document.querySelector('#studentNoteModal .close-btn')?.addEventListener('click', () => {
        document.getElementById('studentNoteModal').style.display = 'none';
    });

    window.addEventListener('click', (event) => {
        const noteModal = document.getElementById('studentNoteModal');
        if (event.target === noteModal) {
            noteModal.style.display = 'none';
        }
    });

    document.querySelectorAll('.close-btn, .keyboard-close').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.modal').forEach(modal => {
                modal.style.display = 'none';
            });
        });
    });

    window.addEventListener('click', (event) => {
        document.querySelectorAll('.modal').forEach(modal => {
            if (event.target === modal) {
                modal.style.display = 'none';
            }
        });
    });

    function showToast(message, backgroundColor) {
        if (typeof Toastify === 'function') {
            Toastify({
                text: message,
                duration: 3000,
                gravity: "top",
                position: 'right',
                backgroundColor: backgroundColor
            }).showToast();
        }
    }

    function createVirtualKeyboard() {
        const keyboard = document.querySelector('.virtual-keyboard');
        if (!keyboard) return;

        const keyboardLayout = [
            ['١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩', '٠'],
            ['ق', 'و', 'ع', 'ر', 'ت', 'ي', 'و', 'ي', 'ه', 'خ'],
            ['ض', 'ص', 'ث', 'ف', 'غ', 'ع', 'ه', 'خ', 'ح', 'ج', 'د'],
            ['ط', 'ك', 'م', 'ن', 'ت', 'ا', 'ل', 'ب', 'ي', 'س', 'ش'],
            ['ظ', 'ز', 'و', 'ة', 'ى', 'لا', 'ر', 'ؤ', 'ء', 'ئ']
        ];

        let currentInput = null;
        keyboard.innerHTML = '';

        keyboardLayout.forEach(row => {
            const keyboardRow = document.createElement('div');
            keyboardRow.className = 'keyboard-row';

            row.forEach(key => {
                const keyButton = document.createElement('button');
                keyButton.className = 'keyboard-key';
                const displayKey = /[٠-٩]/.test(key) ? String.fromCharCode(key.charCodeAt(0) - 1632 + 48) : key;
                keyButton.textContent = displayKey;
                keyButton.type = 'button';
                keyButton.addEventListener('click', () => {
                    if (currentInput) {
                        const start = currentInput.selectionStart;
                        const end = currentInput.selectionEnd;
                        const value = currentInput.value;
                        currentInput.value = value.slice(0, start) + displayKey + value.slice(end);
                        currentInput.focus();
                        currentInput.setSelectionRange(start + 1, start + 1);

                        if (currentInput.id === 'memosStudentSearch') {
                            const event = new Event('input', {
                                bubbles: true,
                                cancelable: true,
                            });
                            currentInput.dispatchEvent(event);
                        }
                    }
                });
                keyboardRow.appendChild(keyButton);
            });
            keyboard.appendChild(keyboardRow);
        });

        const controlRow = document.createElement('div');
        controlRow.className = 'keyboard-row';

        const backspace = document.createElement('button');
        backspace.className = 'keyboard-key backspace';
        backspace.innerHTML = '<i class="fas fa-backspace"></i>';
        backspace.type = 'button';
        backspace.addEventListener('click', () => {
            if (currentInput) {
                const start = currentInput.selectionStart;
                const end = currentInput.selectionEnd;
                const value = currentInput.value;
                if (start === end && start > 0) {
                    currentInput.value = value.slice(0, start - 1) + value.slice(end);
                    currentInput.setSelectionRange(start - 1, start - 1);
                } else {
                    currentInput.value = value.slice(0, start) + value.slice(end);
                    currentInput.setSelectionRange(start, start);
                }
                currentInput.focus();

                if (currentInput.id === 'memosStudentSearch') {
                    const event = new Event('input', {
                        bubbles: true,
                        cancelable: true,
                    });
                    currentInput.dispatchEvent(event);
                }
            }
        });

        const space = document.createElement('button');
        space.className = 'keyboard-key space';
        space.textContent = 'مسافة';
        space.type = 'button';
        space.addEventListener('click', () => {
            if (currentInput) {
                const start = currentInput.selectionStart;
                const end = currentInput.selectionEnd;
                const value = currentInput.value;
                currentInput.value = value.slice(0, start) + ' ' + value.slice(end);
                currentInput.focus();
                currentInput.setSelectionRange(start + 1, start + 1);

                if (currentInput.id === 'memosStudentSearch') {
                    const event = new Event('input', {
                        bubbles: true,
                        cancelable: true,
                    });
                    currentInput.dispatchEvent(event);
                }
            }
        });

        controlRow.appendChild(backspace);
        controlRow.appendChild(space);
        keyboard.appendChild(controlRow);

        const keyboardContent = document.querySelector('.keyboard-modal .modal-content');
        let isDragging = false;
        let currentX, currentY, initialX, initialY;
        let xOffset = 0, yOffset = 0;

        if (keyboardContent) {
            keyboardContent.addEventListener('mousedown', dragStart);
            document.addEventListener('mousemove', drag);
            document.addEventListener('mouseup', dragEnd);
        }

        function dragStart(e) {
            if (e.target.classList.contains('keyboard-key')) return;
            initialX = e.clientX - xOffset;
            initialY = e.clientY - yOffset;
            if (e.target === keyboardContent || e.target.closest('.keyboard-header')) {
                isDragging = true;
            }
        }

        function drag(e) {
            if (isDragging) {
                e.preventDefault();
                currentX = e.clientX - initialX;
                currentY = e.clientY - initialY;
                xOffset = currentX;
                yOffset = currentY;
                setTranslate(currentX, currentY, keyboardContent);
            }
        }

        function setTranslate(xPos, yPos, el) {
            el.style.transform = `translate(${xPos}px, ${yPos}px)`;
        }

        function dragEnd() {
            initialX = currentX;
            initialY = currentY;
            isDragging = false;
        }

        document.querySelectorAll('.keyboard-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const targetId = btn.dataset.target;
                currentInput = document.getElementById(targetId);
                const keyboardModal = document.getElementById('virtualKeyboardModal');
                if (keyboardModal) {
                    keyboardModal.style.display = 'block';
                    if (currentInput) {
                        currentInput.focus();
                    }
                }
            });
        });

        document.addEventListener('click', (e) => {
            const keyboardModal = document.getElementById('virtualKeyboardModal');
            if (keyboardModal && !e.target.closest('.modal-content') && !e.target.closest('.keyboard-btn')) {
                keyboardModal.style.display = 'none';
            }
        });
    }

    createVirtualKeyboard();

    const receivedBtn = document.querySelector('.received-btn');
    const receivedModal = document.getElementById('receivedModal');

    if (receivedBtn) {
        receivedBtn.addEventListener('click', () => {
            updateReceivedTable();
            receivedModal.style.display = 'block';
        });
    }

    async function updateReceivedTable() {
        const students = await loadStudents();
        const receivedStudents = students.filter(student => student.status === 'received');
        const tableBody = document.getElementById('receivedTableBody');

        if (!tableBody) return;

        tableBody.innerHTML = receivedStudents.map((student, index) => `
            <tr>
                <td>
                    <span class="student-number">${index + 1}</span>
                    <span class="note-dot ${student.hasNote ? 'has-note' : ''}"
                          data-id="${student.id}"
                          title="${getNoteTitle(student.id)}">
                        <i class="fas fa-circle"></i>
                    </span>
                </td>
                <td>${student.id}</td>
                <td>${student.name}</td>
                <td>
                    <span class="memo-status status-${student.status}">
                        ${getStatusText(student.status)}
                    </span>
                </td>
                <td>
                    <div class="action-buttons">
                        <button class="action-btn edit-btn" data-id="${student.id}">
                            <i class="fas fa-edit"></i>
                            تغيير الحالة
                        </button>
                        <button class="action-btn delete-btn" data-id="${student.id}">
                            <i class="fas fa-trash"></i>
                            حذف
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');

        addTableEventListeners();
        addNoteEventListeners();
    }

    const pendingDeliveryBtn = document.querySelector('.pending-delivery-btn');
    const paymentRequiredBtn = document.querySelector('.payment-required-btn');
    const pendingDeliveryModal = document.getElementById('pendingDeliveryModal');
    const paymentRequiredModal = document.getElementById('paymentRequiredModal');

    if (pendingDeliveryBtn) {
        pendingDeliveryBtn.addEventListener('click', () => {
            updatePendingDeliveryTable();
            pendingDeliveryModal.style.display = 'block';
        });
    }

    if (paymentRequiredBtn) {
        paymentRequiredBtn.addEventListener('click', () => {
            updatePaymentRequiredTable();
            paymentRequiredModal.style.display = 'block';
        });
    }

    async function updatePendingDeliveryTable() {
        const students = await loadStudents();
        const pendingStudents = students.filter(student => student.status === 'pending');
        const tableBody = document.getElementById('pendingDeliveryTableBody');

        if (!tableBody) return;

        tableBody.innerHTML = pendingStudents.map((student, index) => `
            <tr>
                <td>
                    <span class="student-number">${index + 1}</span>
                    <span class="note-dot ${student.hasNote ? 'has-note' : ''}"
                          data-id="${student.id}"
                          title="${getNoteTitle(student.id)}">
                        <i class="fas fa-circle"></i>
                    </span>
                </td>
                <td>${student.id}</td>
                <td>${student.name}</td>
                <td>
                    <span class="memo-status status-${student.status}">
                        ${getStatusText(student.status)}
                    </span>
                </td>
                <td>
                    <div class="action-buttons">
                        <button class="action-btn edit-btn" data-id="${student.id}">
                            <i class="fas fa-edit"></i>
                            تغيير الحالة
                        </button>
                        <button class="action-btn delete-btn" data-id="${student.id}">
                            <i class="fas fa-trash"></i>
                            حذف
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');

        addTableEventListeners();
        addNoteEventListeners();
    }

    async function updatePaymentRequiredTable() {
        const students = await loadStudents();
        const unpaidStudents = students.filter(student => student.status === 'none');
        const tableBody = document.getElementById('paymentRequiredTableBody');

        if (!tableBody) return;

        tableBody.innerHTML = unpaidStudents.map((student, index) => `
            <tr>
                <td>
                    <span class="student-number">${index + 1}</span>
                    <span class="note-dot ${student.hasNote ? 'has-note' : ''}"
                          data-id="${student.id}"
                          title="${getNoteTitle(student.id)}">
                        <i class="fas fa-circle"></i>
                    </span>
                </td>
                <td>${student.id}</td>
                <td>${student.name}</td>
                <td>
                    <span class="memo-status status-${student.status}">
                        ${getStatusText(student.status)}
                    </span>
                </td>
                <td>
                    <div class="action-buttons">
                        <button class="action-btn edit-btn" data-id="${student.id}">
                            <i class="fas fa-edit"></i>
                            تغيير الحالة
                        </button>
                        <button class="action-btn delete-btn" data-id="${student.id}">
                            <i class="fas fa-trash"></i>
                            حذف
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');

        addTableEventListeners();
        addNoteEventListeners();
    }

    async function getNoteTitle(studentId) {
        const notes = await getStudentNotes();
        const note = notes[studentId];
        return note ? `آخر تحديث: ${note.date} - ${note.time}` : 'إضافة ملاحظة';
    }

    document.querySelectorAll('.close-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            if (pendingDeliveryModal) pendingDeliveryModal.style.display = 'none';
            if (paymentRequiredModal) paymentRequiredModal.style.display = 'none';
            if (receivedModal) receivedModal.style.display = 'none';
        });
    });

    window.addEventListener('click', (event) => {
        if (event.target === pendingDeliveryModal) {
            pendingDeliveryModal.style.display = 'none';
        }
        if (event.target === paymentRequiredModal) {
            paymentRequiredModal.style.display = 'none';
        }
        if (event.target === receivedModal) {
            receivedModal.style.display = 'none';
        }
    });

    updateTable();
});
