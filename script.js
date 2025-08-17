import { db } from './firebase-config.js';
import { collection, getDocs, doc, getDoc, setDoc, deleteDoc, writeBatch } from "https://www.gstatic.com/firebasejs/9.6.1/firebase-firestore.js";

document.addEventListener('DOMContentLoaded', async () => {

    // Firestore collection references
    const customStagesCollection = collection(db, 'customStages');
    const settingsDoc = doc(db, 'settings', 'siteSettings');
    const pageBackgroundsDoc = doc(db, 'settings', 'pageBackgrounds');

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

    // Get all modal elements
    const primaryModal = document.getElementById('primaryModal');
    const prepModal = document.getElementById('prepModal');
    const secondaryModal = document.getElementById('secondaryModal');
    const customModal = document.getElementById('customModal');
    const customStagesList = document.querySelector('.custom-stages-list');

    // Get buttons
    const primaryStageBtn = document.querySelector('.primary-stage');
    const prepStageBtn = document.querySelector('.prep-stage');
    const secondaryStageBtn = document.querySelector('.secondary-stage');
    const customStageBtn = document.querySelector('.custom-stage');
    const arrowContainer = document.querySelector('.arrow-container');
    const arrowDown = document.querySelector('.arrow-down');

    // Get close buttons
    const closeButtons = document.querySelectorAll('.close-btn');

    // Custom stages array
    let customStages = await getCollection(customStagesCollection);

    // Generate random color
    function getRandomColor() {
        const colors = [
            '#1a237e', // Dark Blue
            '#1b5e20', // Dark Green
            '#311b92', // Dark Purple
            '#b71c1c', // Dark Red
            '#004d40', // Dark Teal
            '#263238', // Dark Blue Grey
            '#3e2723', // Dark Brown
            '#212121', // Almost Black
            '#0d47a1', // Navy Blue
            '#1a472a', // Forest Green
            '#2e1437', // Dark Purple
            '#641e16'  // Dark Burgundy
        ];
        return colors[Math.floor(Math.random() * colors.length)];
    }

    // Update custom stages list with edit/delete functionality
    function updateCustomStagesList() {
        if (!customStagesList) return;

        const list = document.querySelector('.custom-stages-list');
        if (!list) return;

        list.innerHTML = '';
        customStages.forEach((stage, index) => {
            const item = document.createElement('div');
            item.className = 'custom-stage-item';

            const linkWrapper = document.createElement('a');
            linkWrapper.href = `students.html?grade=custom${index}`;
            linkWrapper.style.textDecoration = 'none';
            linkWrapper.style.color = 'inherit';

            const stageNameSpan = document.createElement('span');
            stageNameSpan.textContent = stage.name;

            linkWrapper.appendChild(stageNameSpan);

            const optionsBtn = document.createElement('button');
            optionsBtn.className = 'options-btn';
            optionsBtn.innerHTML = '<i class="fas fa-ellipsis-v"></i>';

            const actionsDiv = document.createElement('div');
            actionsDiv.className = 'stage-actions';

            const editBtn = document.createElement('button');
            editBtn.className = 'action-btn';
            editBtn.innerHTML = '<i class="fas fa-pen"></i> تعديل';

            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'action-btn delete';
            deleteBtn.innerHTML = '<i class="fas fa-trash"></i> حذف';

            actionsDiv.appendChild(editBtn);
            actionsDiv.appendChild(deleteBtn);

            item.appendChild(linkWrapper);
            item.appendChild(optionsBtn);
            item.appendChild(actionsDiv);

            if (!stage.color) {
                stage.color = getRandomColor();
                saveDocument(doc(customStagesCollection, stage.id), stage);
            }

            item.style.backgroundColor = stage.color;
            list.appendChild(item);

            optionsBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                document.querySelectorAll('.stage-actions').forEach(menu => {
                    if (menu !== actionsDiv) {
                        menu.classList.remove('active');
                    }
                });
                actionsDiv.classList.add('active');
            });

            editBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const editModal = document.getElementById('editModal');
                const editInput = document.getElementById('editStageInput');
                if (!editModal || !editInput) return;

                editInput.value = stage.name;
                editModal.style.display = 'block';

                const editForm = document.getElementById('editStageForm');
                if (!editForm) return;

                editForm.onsubmit = async (e) => {
                    e.preventDefault();
                    const newName = editInput.value.trim();
                    if (newName) {
                        stage.name = newName;
                        await saveDocument(doc(customStagesCollection, stage.id), stage);
                        updateCustomStagesList();
                        editModal.style.display = 'none';

                        if (typeof Toastify === 'function') {
                            Toastify({
                                text: "تم تعديل المرحلة بنجاح",
                                duration: 3000,
                                gravity: "top",
                                position: 'right',
                                backgroundColor: "#28a745"
                            }).showToast();
                        }
                    }
                };
            });

            deleteBtn.addEventListener('click', async (e) => {
                e.stopPropagation();
                if (confirm('هل أنت متأكد من حذف هذه المرحلة؟')) {
                    await deleteDoc(doc(customStagesCollection, stage.id));
                    customStages.splice(index, 1);
                    updateCustomStagesList();

                    if (typeof Toastify === 'function') {
                        Toastify({
                            text: "تم حذف المرحلة بنجاح",
                            duration: 3000,
                            gravity: "top",
                            position: 'right',
                            backgroundColor: "#dc3545"
                        }).showToast();
                    }
                }
            });
        });
    }

    const addStageForm = document.getElementById('addStageForm');
    if (addStageForm) {
        addStageForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const input = document.getElementById('stageInput');
            if (!input) return;

            const stageName = input.value.trim();

            if (stageName) {
                const newStage = {
                    name: stageName,
                    color: getRandomColor()
                };

                const docRef = doc(customStagesCollection);
                await saveDocument(docRef, newStage);
                newStage.id = docRef.id;
                customStages.push(newStage);
                updateCustomStagesList();
                input.value = '';
                if (customModal) {
                    customModal.style.display = 'none';
                }
            }
        });
    }

    if (arrowDown) {
        arrowDown.style.display = 'block';
        arrowDown.style.cursor = 'pointer';
        arrowDown.style.transition = 'transform 0.3s ease';
    }

    if (customStagesList) {
        customStagesList.style.display = 'none';
    }

    if (arrowContainer) {
        arrowContainer.addEventListener('click', () => {
            if (customStagesList && arrowDown) {
                if (customStagesList.style.display === 'none') {
                    customStagesList.style.display = 'grid';
                    arrowDown.style.transform = 'rotate(180deg)';
                } else {
                    customStagesList.style.display = 'none';
                    arrowDown.style.transform = 'rotate(0deg)';
                }
            }
        });
    }

    document.addEventListener('click', (e) => {
        if (!e.target.closest('.options-btn')) {
            document.querySelectorAll('.stage-actions').forEach(menu => {
                menu.classList.remove('active');
            });
        }
    });

    if (primaryStageBtn && primaryModal) {
        primaryStageBtn.addEventListener('click', () => primaryModal.style.display = 'block');
    }
    if (prepStageBtn && prepModal) {
        prepStageBtn.addEventListener('click', () => prepModal.style.display = 'block');
    }
    if (secondaryStageBtn && secondaryModal) {
        secondaryStageBtn.addEventListener('click', () => secondaryModal.style.display = 'block');
    }
    if (customStageBtn && customModal) {
        customStageBtn.addEventListener('click', () => customModal.style.display = 'block');
    }

    closeButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            if (primaryModal) primaryModal.style.display = 'none';
            if (prepModal) prepModal.style.display = 'none';
            if (secondaryModal) secondaryModal.style.display = 'none';
            if (customModal) customModal.style.display = 'none';
        });
    });

    window.addEventListener('click', (event) => {
        if (event.target === primaryModal && primaryModal) primaryModal.style.display = 'none';
        if (event.target === prepModal && prepModal) prepModal.style.display = 'none';
        if (event.target === secondaryModal && secondaryModal) secondaryModal.style.display = 'none';
        if (event.target === customModal && customModal) customModal.style.display = 'none';
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            const editModal = document.getElementById('editModal');
            if (editModal) editModal.style.display = 'none';
            if (primaryModal) primaryModal.style.display = 'none';
            if (prepModal) prepModal.style.display = 'none';
            if (secondaryModal) secondaryModal.style.display = 'none';
            if (customModal) customModal.style.display = 'none';
        }
    });

    window.addEventListener('click', (event) => {
        const editModal = document.getElementById('editModal');
        if (event.target === editModal && editModal) {
            editModal.style.display = 'none';
        }
    });

    const addNoteBtn = document.querySelector('.add-note-btn');
    const viewNotesBtn = document.querySelector('.view-notes-btn');

    if (addNoteBtn) {
        addNoteBtn.addEventListener('click', () => {
            const newNoteModal = document.getElementById('newNoteModal');
            const addNotesModal = document.getElementById('addNotesModal');
            if (newNoteModal) newNoteModal.style.display = 'block';
            if (addNotesModal) addNotesModal.style.display = 'none';
        });
    }

    if (viewNotesBtn) {
        viewNotesBtn.addEventListener('click', () => {
            const urlParams = new URLSearchParams(window.location.search);
            const grade = urlParams.get('grade');
            if (grade) {
                window.location.href = `notes.html?grade=${grade}`;
            }
        });
    }

    updateCustomStagesList();

    const settingsBtn = document.querySelector('.settings-btn');
    const settingsModal = document.getElementById('settingsModal');
    const closeSettingsBtn = settingsModal?.querySelector('.close-btn');

    const settings = await getDocument(settingsDoc) || {
        theme: 'light',
        fontSize: 'medium',
        colorScheme: 'default',
        font: 'cairo',
        notifications: false,
        mobileView: false,
        customColors: { primary: '#ff0000', secondary: '#0066cc' }
    };

    function applySettings(settings) {
        if (settings.theme === 'dark') {
            document.body.classList.add('dark');
            document.body.classList.remove('light');
        } else {
            document.body.classList.add('light');
            document.body.classList.remove('dark');
        }

        if (settings.mobileView) {
            document.body.classList.add('mobile-view');
        } else {
            document.body.classList.remove('mobile-view');
        }

        const fontSizes = {
            small: '14px',
            medium: '16px',
            large: '18px'
        };
        document.documentElement.style.fontSize = fontSizes[settings.fontSize] || fontSizes.medium;

        if (settings.colorScheme === 'custom' && settings.customColors) {
            document.documentElement.style.setProperty('--primary-color', settings.customColors.primary);
            document.documentElement.style.setProperty('--secondary-color', settings.customColors.secondary);
        } else {
            const schemes = {
                default: { primaryColor: '#ff0000', secondaryColor: '#0066cc' },
                blue: { primaryColor: '#1a237e', secondaryColor: '#42a5f5' },
                green: { primaryColor: '#1b5e20', secondaryColor: '#66bb6a' }
            };
            const scheme = schemes[settings.colorScheme] || schemes.default;
            if (scheme) {
                document.documentElement.style.setProperty('--primary-color', scheme.primaryColor);
                document.documentElement.style.setProperty('--secondary-color', scheme.secondaryColor);
            }
        }

        applyFont(settings.font || 'cairo');

        document.querySelectorAll('.theme-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelector(`.theme-btn[data-theme="${settings.theme}"]`)?.classList.add('active');

        document.querySelectorAll('.font-size-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelector(`.font-size-btn[data-size="${settings.fontSize}"]`)?.classList.add('active');

        document.querySelectorAll('.color-scheme-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelector(`.color-scheme-btn[data-scheme="${settings.colorScheme}"]`)?.classList.add('active');

        document.querySelectorAll('.font-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelector(`.font-btn[data-font="${settings.font}"]`)?.classList.add('active');

        const mobileViewToggle = document.getElementById('mobileViewToggle');
        if (mobileViewToggle) {
            mobileViewToggle.checked = settings.mobileView || false;
        }
    }

    function applyFont(fontName) {
        const htmlElement = document.documentElement;
        htmlElement.classList.forEach(className => {
            if (className.startsWith('font-')) {
                htmlElement.classList.remove(className);
            }
        });
        htmlElement.classList.add(`font-${fontName}`);
    }

    applySettings(settings);

    if (settingsBtn) {
        settingsBtn.addEventListener('click', () => {
            if (settingsModal) settingsModal.style.display = 'block';
        });
    }

    if (closeSettingsBtn) {
        closeSettingsBtn.addEventListener('click', () => {
            if (settingsModal) settingsModal.style.display = 'none';
        });
    }

    window.addEventListener('click', (event) => {
        if (event.target === settingsModal) {
            settingsModal.style.display = 'none';
        }
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && settingsModal) {
            settingsModal.style.display = 'none';
        }
    });

    document.querySelectorAll('.theme-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.theme-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            settings.theme = btn.dataset.theme;
            if (settings.theme === 'dark') {
                document.body.classList.add('dark');
                document.body.classList.remove('light');
            } else {
                document.body.classList.add('light');
                document.body.classList.remove('dark');
            }
            saveSettings(settings);
        });
    });

    document.querySelectorAll('.font-size-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.font-size-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            settings.fontSize = btn.dataset.size;
            applySettings(settings);
            saveSettings(settings);
        });
    });

    document.querySelectorAll('.color-scheme-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.color-scheme-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            settings.colorScheme = btn.dataset.scheme;
            applySettings(settings);
            saveSettings(settings);
        });
    });

    document.querySelectorAll('.font-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.font-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            settings.font = btn.dataset.font;
            applySettings(settings);
            saveSettings(settings);
        });
    });

    const mobileViewToggle = document.getElementById('mobileViewToggle');
    if (mobileViewToggle) {
        mobileViewToggle.addEventListener('change', () => {
            settings.mobileView = mobileViewToggle.checked;
            if (settings.mobileView) {
                document.body.classList.add('mobile-view');
                showToast("تم تفعيل وضع عرض الهاتف", "#28a745");
            } else {
                document.body.classList.remove('mobile-view');
                showToast("تم إلغاء وضع عرض الهاتف", "#dc3545");
            }
            saveSettings(settings);
        });
    }

    const primaryColorPicker = document.getElementById('primaryColorPicker');
    const secondaryColorPicker = document.getElementById('secondaryColorPicker');
    const colorPreviewCustom = document.querySelector('.color-preview-custom');
    const applyCustomColorsBtn = document.querySelector('.apply-custom-colors');

    function updateColorPreview() {
        if (colorPreviewCustom) {
            colorPreviewCustom.style.background = `linear-gradient(45deg, ${primaryColorPicker.value}, ${secondaryColorPicker.value})`;
        }
    }

    if (primaryColorPicker && secondaryColorPicker) {
        primaryColorPicker.addEventListener('input', updateColorPreview);
        secondaryColorPicker.addEventListener('input', updateColorPreview);
        updateColorPreview();
    }

    if (applyCustomColorsBtn) {
        applyCustomColorsBtn.addEventListener('click', () => {
            document.querySelectorAll('.color-scheme-btn').forEach(btn => {
                btn.classList.remove('active');
            });
            document.documentElement.style.setProperty('--primary-color', primaryColorPicker.value);
            document.documentElement.style.setProperty('--secondary-color', secondaryColorPicker.value);
            settings.colorScheme = 'custom';
            settings.customColors = {
                primary: primaryColorPicker.value,
                secondary: secondaryColorPicker.value
            };
            saveSettings(settings);
            showToast("تم تطبيق الألوان المخصصة بنجاح", "#28a745");
        });
    }

    if (settings.colorScheme === 'custom' && settings.customColors) {
        if (primaryColorPicker) {
            primaryColorPicker.value = settings.customColors.primary;
        }
        if (secondaryColorPicker) {
            secondaryColorPicker.value = settings.customColors.secondary;
        }
        updateColorPreview();
    }

    const resetBtn = document.querySelector('.reset-settings-btn');
    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            const defaultSettings = {
                theme: 'light',
                fontSize: 'medium',
                colorScheme: 'default',
                font: 'cairo',
                notifications: false,
                mobileView: false
            };
            applySettings(defaultSettings);
            saveSettings(defaultSettings);
            showToast("تم إعادة ضبط الإعدادات", "#28a745");
        });
    }

    async function saveSettings(settings) {
        await saveDocument(settingsDoc, settings);
        showToast("تم حفظ الإعدادات", "#28a745");
    }

    const clockBtn = document.querySelector('.clock-btn');
    const clockModal = document.getElementById('clockModal');
    const timeDisplay = document.getElementById('timeDisplay');
    const gregorianDateDisplay = document.getElementById('gregorianDate');
    const hijriDateDisplay = document.getElementById('hijriDate');
    const copticDateDisplay = document.getElementById('copticDate');

    const copticMonths = [
        'توت', 'بابه', 'هاتور', 'كيهك', 'طوبة', 'أمشير',
        'برمهات', 'برمودة', 'بشنس', 'بؤونة', 'أبيب', 'مسرى', 'نسيء'
    ];

    function getCopticDate() {
        const today = new Date();
        const copticEpoch = new Date(284, 8, 11);
        const diff = today - copticEpoch;
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        let year = Math.floor(days / 365.25) + 1;
        let remainingDays = Math.floor(days - ((year - 1) * 365.25));
        let month = Math.floor(remainingDays / 30);
        let day = remainingDays % 30;
        if (month >= 13) {
            month = 12;
            day = remainingDays - (12 * 30);
        }
        return `${day + 1} ${copticMonths[month]} ${year}`;
    }

    function updateClock() {
        const now = new Date();
        const timeStr = now.toLocaleTimeString('ar-EG', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
        });
        if (timeDisplay) timeDisplay.textContent = timeStr;
        const gregorianStr = now.toLocaleDateString('ar-EG', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        if (gregorianDateDisplay) gregorianDateDisplay.textContent = gregorianStr;
        if (window.moment && hijriDateDisplay) {
            const hijriStr = moment().format('iD iMMMM iYYYY');
            hijriDateDisplay.textContent = hijriStr;
        }
        if (copticDateDisplay) {
            copticDateDisplay.textContent = getCopticDate();
        }
    }

    setInterval(updateClock, 1000);
    updateClock();

    if (clockBtn) {
        clockBtn.addEventListener('click', () => {
            if (clockModal) clockModal.style.display = 'block';
        });
    }

    window.addEventListener('click', (event) => {
        if (event.target === clockModal) {
            clockModal.style.display = 'none';
        }
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && clockModal) {
            clockModal.style.display = 'none';
        }
    });

    document.querySelectorAll('.close-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            if (clockModal) clockModal.style.display = 'none';
        });
    });

    async function handleAnnualTransfer() {
        async function clearGradeData(grade) {
            const gradeDocRef = doc(db, "grades", grade);
            // This is a bit tricky, as we can't delete a collection directly from the client.
            // We will delete all documents in the subcollections.
            const collectionsToDelete = [
                "students",
                "absences",
                "defaulters",
                "exams",
                "memos-1",
                "memos-2",
                "memo-notes-1",
                "memo-notes-2",
                "notes",
                "student-notes"
            ];
            for (const coll of collectionsToDelete) {
                const snapshot = await getDocs(collection(gradeDocRef, coll));
                const batch = writeBatch(db);
                snapshot.docs.forEach(doc => batch.delete(doc.ref));
                await batch.commit();
            }
        }

        try {
            const result = await Swal.fire({
                title: 'تأكيد النقل السنوي',
                text: 'هل أنت متأكد من إجراء النقل السنوي؟ سيتم نقل جميع الطلاب للصف التالي.',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: 'نقل',
                cancelButtonText: 'إلغاء',
                confirmButtonColor: '#0066cc',
                cancelButtonColor: '#dc3545',
                allowOutsideClick: false,
                allowEscapeKey: false,
                backdrop: true,
                preConfirm: () => {
                    return new Promise((resolve) => {
                        const confirmButton = Swal.getConfirmButton();
                        confirmButton.disabled = true;
                        let timeLeft = 10;
                        const timerText = document.createElement('div');
                        timerText.className = 'timer-text';
                        confirmButton.appendChild(timerText);
                        const timer = setInterval(() => {
                            timeLeft--;
                            timerText.textContent = `(${timeLeft})`;
                            if (timeLeft === 0) {
                                clearInterval(timer);
                                confirmButton.disabled = false;
                                timerText.remove();
                                resolve();
                            }
                        }, 1000);
                        Swal.getCancelButton().addEventListener('click', () => {
                            clearInterval(timer);
                        });
                    });
                }
            });

            if (result.isConfirmed) {
                const finalConfirm = await Swal.fire({
                    title: 'تأكيد نهائي',
                    text: 'هل أنت متأكد من إتمام عملية النقل؟ لا يمكن التراجع عن هذه العملية.',
                    icon: 'warning',
                    showCancelButton: true,
                    confirmButtonText: 'نعم، قم بالنقل',
                    cancelButtonText: 'لا، إلغاء',
                    confirmButtonColor: '#0066cc',
                    cancelButtonColor: '#dc3545'
                });

                if (finalConfirm.isConfirmed) {
                    const gradeOrder = ['prep1', 'prep2', 'prep3', 'sec1', 'sec2', 'sec3'];
                    for (let i = gradeOrder.length - 1; i >= 0; i--) {
                        const currentGrade = gradeOrder[i];
                        const nextGrade = i < gradeOrder.length - 1 ? gradeOrder[i + 1] : null;
                        const studentsToTransfer = await getCollection(collection(db, `students-${currentGrade}`));
                        await clearGradeData(currentGrade);
                        if (nextGrade && studentsToTransfer.length > 0) {
                            const batch = writeBatch(db);
                            studentsToTransfer.forEach(student => {
                                const newStudent = {
                                    name: student.name,
                                    payments: {
                                        'august': false, 'september': false, 'october': false,
                                        'november': false, 'december': false, 'january': false,
                                        'february': false, 'march': false, 'april': false,
                                        'may': false, 'june': false
                                    }
                                };
                                const docRef = doc(collection(db, `students-${nextGrade}`));
                                batch.set(docRef, newStudent);
                            });
                            await batch.commit();
                        }
                    }
                    await clearGradeData(gradeOrder[0]);
                    await Swal.fire({
                        title: 'تم النقل بنجاح',
                        text: 'تم نقل الطلاب ومسح جميع بيانات الصفوف القديمة بنجاح.',
                        icon: 'success',
                        confirmButtonText: 'حسناً',
                        confirmButtonColor: '#28a745'
                    });
                    if (window.location.href.includes('students.html') || !window.location.pathname.includes('/')) {
                        window.location.reload();
                    }
                }
            }
        } catch (error) {
            console.error("Annual transfer failed:", error);
            await Swal.fire({
                title: 'خطأ',
                text: 'حدث خطأ أثناء عملية النقل السنوي.',
                icon: 'error',
                confirmButtonText: 'حسناً',
                confirmButtonColor: '#dc3545'
            });
        }
    }

    const annualTransferBtn = document.querySelector('.annual-transfer-btn');
    if (annualTransferBtn) {
        annualTransferBtn.addEventListener('click', handleAnnualTransfer);
    }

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

    const sweetAlertScript = document.createElement('script');
    sweetAlertScript.src = 'https://cdn.jsdelivr.net/npm/sweetalert2@11';
    document.head.appendChild(sweetAlertScript);

    const createBackupBtn = document.querySelector('.create-backup-btn');
    const restoreBackupBtn = document.querySelector('.restore-backup-btn');
    const restoreBackupFile = document.getElementById('restoreBackupFile');

    if (createBackupBtn) {
        createBackupBtn.addEventListener('click', createBackup);
    }

    if (restoreBackupBtn) {
        restoreBackupBtn.addEventListener('click', () => {
            restoreBackupFile.click();
        });
    }

    if (restoreBackupFile) {
        restoreBackupFile.addEventListener('change', restoreBackup);
    }

    async function createBackup() {
        const backupData = {};
        const collectionsToBackup = [
            'customStages',
            'settings/siteSettings',
            'settings/pageBackgrounds',
            'students-prep1', 'students-prep2', 'students-prep3',
            'students-sec1', 'students-sec2', 'students-sec3',
            // Add other collections as needed
        ];

        for (const path of collectionsToBackup) {
            if (path.includes('/')) {
                const docRef = doc(db, path);
                backupData[path.replace('/', '_')] = await getDocument(docRef);
            } else {
                backupData[path] = await getCollection(collection(db, path));
            }
        }

        const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `backup-${new Date().toISOString()}.json`;
        a.click();
        URL.revokeObjectURL(a.href);
        showToast("تم إنشاء النسخة الاحتياطية بنجاح", "#28a745");
    }

    function restoreBackup(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                const backupData = JSON.parse(e.target.result);
                Swal.fire({
                    title: 'تأكيد الاستعادة',
                    text: 'هل أنت متأكد من استعادة النسخة الاحتياطية؟ سيتم استبدال جميع البيانات الحالية.',
                    icon: 'warning',
                    showCancelButton: true,
                    confirmButtonText: 'نعم، استعد',
                    cancelButtonText: 'إلغاء',
                    confirmButtonColor: '#0066cc',
                    cancelButtonColor: '#dc3545'
                }).then(async (result) => {
                    if (result.isConfirmed) {
                        for (const key in backupData) {
                            const path = key.replace('_', '/');
                            if (path.includes('/')) {
                                await saveDocument(doc(db, path), backupData[key]);
                            } else {
                                const collRef = collection(db, path);
                                const snapshot = await getDocs(collRef);
                                const batch = writeBatch(db);
                                snapshot.docs.forEach(doc => batch.delete(doc.ref));
                                await batch.commit();

                                const newBatch = writeBatch(db);
                                backupData[key].forEach(item => {
                                    const docRef = doc(collRef, item.id);
                                    newBatch.set(docRef, item);
                                });
                                await newBatch.commit();
                            }
                        }
                        Swal.fire({
                            title: 'تمت الاستعادة',
                            text: 'تمت استعادة النسخة الاحتياطية بنجاح.',
                            icon: 'success',
                            confirmButtonText: 'حسناً',
                            confirmButtonColor: '#28a745'
                        }).then(() => {
                            window.location.reload();
                        });
                    }
                });
            } catch (error) {
                showToast("فشل في استعادة النسخة الاحتياطية", "#dc3545");
                console.error('Backup restoration error:', error);
            }
        };
        reader.readAsText(file);
    }

    const backupStyles = document.createElement('style');
    backupStyles.textContent = `
        .backup-controls { display: flex; gap: 1rem; margin: 1rem 0; }
        .backup-btn { flex: 1; padding: 1rem; border: none; border-radius: 10px; font-size: 1rem; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 0.8rem; transition: all 0.3s ease; color: white; font-weight: bold; box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2); }
        .create-backup-btn { background: linear-gradient(145deg, #28a745, #218838); }
        .restore-backup-btn { background: linear-gradient(145deg, #0066cc, #004d99); }
        .backup-btn:hover { transform: translateY(-2px); box-shadow: 0 6px 12px rgba(0, 0, 0, 0.3); }
        body.dark .backup-btn { box-shadow: 0 4px 8px rgba(0, 0, 0, 0.4); }
        body.dark .create-backup-btn { background: linear-gradient(145deg, #218838, #1e7e34); }
        body.dark .restore-backup-btn { background: linear-gradient(145deg, #004d99, #003366); }
    `;
    document.head.appendChild(backupStyles);

    const backgroundTargetSelect = document.getElementById('backgroundTargetSelect');
    const backgroundImageInput = document.getElementById('backgroundImageInput');
    const backgroundPreview = document.getElementById('backgroundPreview');
    const applyBackgroundBtn = document.getElementById('applyBackgroundBtn');
    const removeBackgroundBtn = document.getElementById('removeBackgroundBtn');

    backgroundTargetSelect.addEventListener('change', () => {
        updateBackgroundPreview();
    });

    backgroundImageInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                showToast("حجم الصورة كبير جداً. الحد الأقصى 5 ميجابايت", "#dc3545");
                backgroundImageInput.value = '';
                return;
            }
            const reader = new FileReader();
            reader.onload = (e) => {
                backgroundPreview.src = e.target.result;
                backgroundPreview.style.display = 'block';
                backgroundPreview.parentElement.classList.add('has-image');
            };
            reader.readAsDataURL(file);
        } else {
            backgroundPreview.style.display = 'none';
            backgroundPreview.parentElement.classList.remove('has-image');
        }
    });

    applyBackgroundBtn.addEventListener('click', () => {
        const file = backgroundImageInput.files[0];
        if (!file) {
            showToast("الرجاء اختيار صورة أولاً", "#dc3545");
            return;
        }
        const reader = new FileReader();
        reader.onload = async (e) => {
            const imageData = e.target.result;
            const target = backgroundTargetSelect.value;
            const backgrounds = await getDocument(pageBackgroundsDoc) || {};
            if (target === 'all') {
                backgrounds.all = imageData;
                delete backgrounds.main;
                showToast("تم تطبيق الخلفية على جميع الصفحات", "#28a745");
            } else if (target === 'main') {
                backgrounds.main = imageData;
                showToast("تم تطبيق الخلفية على الصفحة الرئيسية", "#28a745");
            }
            await saveDocument(pageBackgroundsDoc, backgrounds);
            applyBackgroundToCurrentPage();
        };
        reader.readAsDataURL(file);
    });

    removeBackgroundBtn.addEventListener('click', async () => {
        const target = backgroundTargetSelect.value;
        const backgrounds = await getDocument(pageBackgroundsDoc) || {};
        let message = '';
        if (target === 'all') {
            await saveDocument(pageBackgroundsDoc, {});
            message = 'تم إزالة جميع الخلفيات';
        } else if (target === 'main') {
            delete backgrounds.main;
            await saveDocument(pageBackgroundsDoc, backgrounds);
            message = 'تم إزالة خلفية الصفحة الرئيسية';
        }
        backgroundPreview.style.display = 'none';
        backgroundPreview.parentElement.classList.remove('has-image');
        backgroundImageInput.value = '';
        applyBackgroundToCurrentPage();
        showToast(message, "#28a745");
    });

    async function updateBackgroundPreview() {
        const backgrounds = await getDocument(pageBackgroundsDoc) || {};
        const target = backgroundTargetSelect.value;
        let currentBackground = null;
        if (target === 'all' && backgrounds.all) {
            currentBackground = backgrounds.all;
        } else if (target === 'main' && backgrounds.main) {
            currentBackground = backgrounds.main;
        }
        if (currentBackground) {
            backgroundPreview.src = currentBackground;
            backgroundPreview.style.display = 'block';
            backgroundPreview.parentElement.classList.add('has-image');
        } else {
            backgroundPreview.style.display = 'none';
            backgroundPreview.parentElement.classList.remove('has-image');
        }
    }

    async function applyBackgroundToCurrentPage() {
        const backgrounds = await getDocument(pageBackgroundsDoc) || {};
        let backgroundImage = null;
        if (!window.location.search && backgrounds.main) {
            backgroundImage = backgrounds.main;
        } else if (backgrounds.all) {
            backgroundImage = backgrounds.all;
        }
        if (backgroundImage) {
            document.body.style.backgroundImage = `url(${backgroundImage})`;
            document.body.classList.add('custom-background');
        } else {
            document.body.style.backgroundImage = 'none';
            document.body.classList.remove('custom-background');
        }
    }

    window.addEventListener('load', () => {
        applyBackgroundToCurrentPage();
        updateBackgroundPreview();
    });

    const styleSheet = document.createElement('style');
    styleSheet.textContent = `
    .custom-background { background-size: cover !important; background-position: center !important; background-repeat: no-repeat !important; background-attachment: fixed !important; position: relative !important; }
    .custom-background::before { content: ''; position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(255, 255, 255, 0.85); z-index: -1; backdrop-filter: blur(2px); }
    body.dark .custom-background::before { background: rgba(0, 0, 0, 0.75); }
    `;
    document.head.appendChild(styleSheet);

    function createVirtualKeyboard() {
        const keyboard = document.querySelector('.virtual-keyboard');
        if (!keyboard) return;
        const keyboardLayout = [
            ['ض', 'ص', 'ث', 'ق', 'ف', 'غ', 'ع', 'ه', 'خ', 'ح', 'ج', 'د'],
            ['ش', 'س', 'ي', 'ب', 'ل', 'ا', 'ت', 'ن', 'م', 'ك', 'ط', 'ذ'],
            ['ئ', 'ء', 'ؤ', 'ر', 'لا', 'ى', 'ة', 'و', 'ز', 'ظ', 'آ'],
            ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']
        ];
        let currentInput = null;
        keyboard.innerHTML = '';
        keyboardLayout.forEach(row => {
            const keyboardRow = document.createElement('div');
            keyboardRow.className = 'keyboard-row';
            row.forEach(key => {
                const keyButton = document.createElement('button');
                keyButton.className = 'keyboard-key';
                keyButton.textContent = key;
                keyButton.type = 'button';
                keyButton.addEventListener('click', () => {
                    if (currentInput) {
                        const start = currentInput.selectionStart;
                        const end = currentInput.selectionEnd;
                        const value = currentInput.value;
                        currentInput.value = value.slice(0, start) + key + value.slice(end);
                        currentInput.focus();
                        currentInput.setSelectionRange(start + 1, start + 1);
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
            }
        });
        controlRow.appendChild(backspace);
        controlRow.appendChild(space);
        keyboard.appendChild(controlRow);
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
    }

    const needsKeyboard = document.querySelector('.virtual-keyboard');
    if (needsKeyboard) {
        createVirtualKeyboard();
    }
});
